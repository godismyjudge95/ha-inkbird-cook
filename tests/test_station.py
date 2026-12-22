"""Reconnect timing of the station link."""

from __future__ import annotations

import asyncio
from typing import ClassVar
from unittest.mock import patch

import pytest

from custom_components.inkbird_cook import station as station_module
from custom_components.inkbird_cook.station import (
    RETRY_MIN_SECONDS,
    WAKE_RETRY_SECONDS,
    Station,
)
from custom_components.inkbird_cook.tuya import TuyaAuthError, TuyaUnreachable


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
