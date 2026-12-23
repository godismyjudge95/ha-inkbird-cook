"""Reconnect timing of the station link."""

from __future__ import annotations

import asyncio
import logging
from typing import ClassVar
from unittest.mock import patch

import pytest

from custom_components.inkbird_cook import station as station_module
from custom_components.inkbird_cook.station import (
    RETRY_MIN_SECONDS,
    WAKE_RETRY_SECONDS,
    Station,
)
from custom_components.inkbird_cook.tuya import TuyaAuthError, TuyaError, TuyaUnreachable


class FailingClient:
    """A client whose connect fails with the next error in `errors`."""

    errors: ClassVar[list[Exception]] = []

    def __init__(self, *_args: object) -> None:
        pass

    async def connect(self) -> None:
        raise self.errors.pop(0)

    async def close(self) -> None:
        pass


async def _waits(errors: list[Exception]) -> list[float]:
    """The pauses `Station.run` takes after each failed connect."""
    FailingClient.errors = list(errors)
    waits: list[float] = []

    async def sleep(seconds: float) -> None:
        waits.append(seconds)
        if len(waits) == len(errors):
            raise asyncio.CancelledError

    station = Station("10.0.0.2", "dev", "0123456789abcdef", lambda: None)
    with (
        patch.object(station_module, "TuyaClient", FailingClient),
        patch.object(station_module.asyncio, "sleep", sleep),
        pytest.raises(asyncio.CancelledError),
    ):
        await station.run()
    return waits


async def test_a_sleeping_station_is_retried_quickly_without_backoff() -> None:
    assert await _waits([TuyaUnreachable("asleep")] * 4) == [WAKE_RETRY_SECONDS] * 4


async def test_other_failures_back_off() -> None:
    waits = await _waits([TuyaAuthError("wrong key")] * 3)
    assert waits == [RETRY_MIN_SECONDS, RETRY_MIN_SECONDS * 2, RETRY_MIN_SECONDS * 4]


class FramingClient:
    """Connects, hands the station each frame in `frames`, then fails with `error`."""

    frames: ClassVar[list[dict[str, str]]] = []
    error: ClassVar[Exception] = TuyaError("link dropped")
    connects = 0

    def __init__(self, *_args: object) -> None:
        pass

    async def connect(self) -> None:
        FramingClient.connects += 1

    async def read_forever(self, on_dps) -> None:
        for frame in self.frames:
            on_dps(frame)
        raise self.error

    async def query(self) -> None:
        """The poll waits here, so only the read loop drives the test."""
        await asyncio.Event().wait()

    async def close(self) -> None:
        pass


DOCK_FRAME = {"131": "AxADEAMQAxASBAA="}


async def _run_links(links: int, on_update) -> list[float]:
    """Run `Station.run` for `links` sessions; return the pauses between them."""
    FramingClient.connects = 0
    waits: list[float] = []

    async def sleep(seconds: float) -> None:
        waits.append(seconds)
        if len(waits) == links:
            raise asyncio.CancelledError

    station = Station("10.0.0.2", "dev", "0123456789abcdef", on_update)
    with (
        patch.object(station_module, "TuyaClient", FramingClient),
        patch.object(station_module.asyncio, "sleep", sleep),
        pytest.raises(asyncio.CancelledError),
    ):
        await station.run()
    assert FramingClient.connects == links
    return waits


async def test_an_unexpected_error_in_the_link_is_logged_and_the_link_reconnects(
    caplog: pytest.LogCaptureFixture,
) -> None:
    FramingClient.frames = []
    FramingClient.error = ValueError("a value the codec did not expect")
    waits = await _run_links(2, lambda: None)
    assert waits == [RETRY_MIN_SECONDS, RETRY_MIN_SECONDS]
    bugs = [record for record in caplog.records if record.levelno >= logging.ERROR]
    assert bugs and all(record.exc_info for record in bugs)


async def test_an_error_in_the_hub_keeps_the_link(caplog: pytest.LogCaptureFixture) -> None:
    FramingClient.frames = [DOCK_FRAME, {"131": "ARADEAMQAxASBAA="}]
    FramingClient.error = TuyaError("link dropped")
    calls = 0

    def broken_hub() -> None:
        nonlocal calls
        calls += 1
        raise RuntimeError("bug in the hub")

    await _run_links(1, broken_hub)
    # Connect, both frames, and the disconnect all reach the hub on one link.
    assert calls == 4
    assert any(record.exc_info for record in caplog.records if record.levelno >= logging.ERROR)
