"""Benchmark of the hub's update path, run with pytest so it gets a real Home Assistant.

    .venv/bin/python -m pytest scripts/bench_hub.py -q -s -p no:cacheprovider

Measures, with four full 12 h histories, 3 card subscribers and the 21 sensors:

- update: one station frame through the hub, the 3 snapshots and the 21 state writes
  (synchronous work only, which is the work that blocks the event loop).
- snapshot: one `snapshot(hub)` build.
- frame_to_event: a station frame until a subscribed card receives its snapshot.
- command_to_result: a `start_cook` command until the card has its result and snapshot.

Each line prints the median, min and max over RUNS runs of the per-iteration mean.
"""

from __future__ import annotations

import asyncio
from collections.abc import Generator
import cProfile
import os
import pstats
import statistics
import time
from unittest.mock import AsyncMock, patch

import pytest
from pytest_homeassistant_custom_component.common import MockConfigEntry

from custom_components.inkbird_cook.codec import ProbeStatus, ProbeTemps
from custom_components.inkbird_cook.const import (
    CONF_DEVICE_ID,
    CONF_LOCAL_KEY,
    CONF_STATION_ALARM,
    DOMAIN,
)
from custom_components.inkbird_cook.cook import HISTORY_SECONDS, SAMPLE_SECONDS, CookSettings
from custom_components.inkbird_cook.hub import CookHub
from custom_components.inkbird_cook.websocket import snapshot

RUNS = 7
ITERATIONS = 200
LATENCY_ITERATIONS = 50
SUBSCRIBERS = 3


@pytest.fixture(autouse=True)
def auto_enable_custom_integrations(enable_custom_integrations: None) -> None:
    """Let Home Assistant load the integration from custom_components."""


@pytest.fixture
async def hub(hass) -> Generator[CookHub]:
    entry = MockConfigEntry(
        domain=DOMAIN,
        unique_id="station-id",
        data={"host": "10.0.0.2", CONF_DEVICE_ID: "dev", CONF_LOCAL_KEY: "0123456789abcdef"},
        options={CONF_STATION_ALARM: True},
    )
    entry.add_to_hass(hass)
    with (
        patch("custom_components.inkbird_cook.async_register_frontend", new=AsyncMock()),
        patch("custom_components.inkbird_cook.station.Station.run", new=AsyncMock()),
        patch("custom_components.inkbird_cook.station.Station.set_target", new=AsyncMock()),
    ):
        assert await hass.config_entries.async_setup(entry.entry_id)
        await hass.async_block_till_done()
        hub: CookHub = entry.runtime_data
        now = time.time()
        samples = HISTORY_SECONDS // SAMPLE_SECONDS
        for probe, cook in hub.cooks.items():
            await hub.start_cook(probe, CookSettings(target_c=90.0, pre_alarm_c=5))
            cook.started_at = now - HISTORY_SECONDS
            cook.history.clear()
            for i in range(samples):
                t = now - (samples - i) * SAMPLE_SECONDS
                cook.history.append((t, 20.0 + 60.0 * i / samples, 110.0))
        station = hub.station
        station.connected = True
        station.status = [ProbeStatus(connected=True, charging=False)] * 4
        yield hub


def _frame(hub: CookHub, i: int) -> None:
    hub.station.temps = [ProbeTemps(70.0 + (i % 7) * 0.1, 110.0)] * 4
    hub.station._on_update()


def _report(name: str, per_run_ms: list[float]) -> None:
    print(
        f"{name:18} median {statistics.median(per_run_ms):8.3f} ms  "
        f"min {min(per_run_ms):8.3f}  max {max(per_run_ms):8.3f}  (runs {len(per_run_ms)})"
    )


async def test_bench(hass, hass_ws_client, hub: CookHub) -> None:
    clients = []
    for _ in range(SUBSCRIBERS):
        client = await hass_ws_client(hass)
        await client.send_json_auto_id({"type": f"{DOMAIN}/subscribe"})
        assert (await client.receive_json())["success"]
        await client.receive_json()
        clients.append(client)
    assert len(hass.states.async_entity_ids("sensor")) == 21
    assert all(cook.eta(time.time()) is not None for cook in hub.cooks.values())

    async def drain() -> None:
        await hass.async_block_till_done()
        for client in clients:
            while True:
                try:
                    await asyncio.wait_for(client.receive_json(), 0.02)
                except TimeoutError:
                    break

    print()
    update, snap = [], []
    for _ in range(RUNS):
        start = time.perf_counter()
        for i in range(ITERATIONS):
            _frame(hub, i)
        update.append((time.perf_counter() - start) * 1000 / ITERATIONS)
        await drain()
        start = time.perf_counter()
        for _ in range(ITERATIONS):
            snapshot(hub)
        snap.append((time.perf_counter() - start) * 1000 / ITERATIONS)
    _report("update", update)
    _report("snapshot", snap)

    first = clients[0]
    frame, command = [], []
    for _ in range(RUNS):
        start = time.perf_counter()
        for i in range(LATENCY_ITERATIONS):
            _frame(hub, i)
            await first.receive_json()
        frame.append((time.perf_counter() - start) * 1000 / LATENCY_ITERATIONS)
        await drain()
        start = time.perf_counter()
        for i in range(LATENCY_ITERATIONS):
            await first.send_json_auto_id(
                {"type": f"{DOMAIN}/start_cook", "probe": 1, "target_c": 90.0 + i % 2}
            )
            got_result = got_event = False
            while not (got_result and got_event):
                reply = await first.receive_json()
                got_result |= reply["type"] == "result"
                got_event |= reply["type"] == "event"
        command.append((time.perf_counter() - start) * 1000 / LATENCY_ITERATIONS)
        await drain()
    _report("frame_to_event", frame)
    _report("command_to_result", command)

    if os.environ.get("BENCH_PROFILE"):
        profile = cProfile.Profile()
        profile.enable()
        for i in range(ITERATIONS):
            _frame(hub, i)
        profile.disable()
        pstats.Stats(profile).sort_stats("cumulative").print_stats(25)
    await drain()
