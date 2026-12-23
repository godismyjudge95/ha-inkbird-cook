"""The card's websocket API, alerts and station alarm writes, end to end in the hub."""

from __future__ import annotations

from unittest.mock import AsyncMock

from homeassistant.util.unit_system import US_CUSTOMARY_SYSTEM
import pytest
from pytest_homeassistant_custom_component.common import async_mock_service

from custom_components.inkbird_cook import hub as hub_module
from custom_components.inkbird_cook.codec import ProbeStatus, ProbeTemps, Target
from custom_components.inkbird_cook.cook import CookSettings
from custom_components.inkbird_cook.hub import CookHub
from custom_components.inkbird_cook.tuya import TuyaError

FOUR_IDLE = [ProbeStatus(connected=False, charging=True)] * 4


def readings(hub: CookHub, food_c: float, ambient_c: float = 120.0) -> None:
    """Probe 1 out of the dock at these temperatures."""
    station = hub.station
    station.connected = True
    station.status = [ProbeStatus(connected=True, charging=False), *FOUR_IDLE[1:]]
    station.temps = [ProbeTemps(food_c, ambient_c), *[ProbeTemps(None, None)] * 3]
    station._on_update()


class Card:
    """A websocket client that keeps snapshot events apart from command results."""

    def __init__(self, client) -> None:
        self._client = client
        self._events: list[dict] = []

    async def call(self, **msg) -> dict:
        await self._client.send_json_auto_id(msg)
        while True:
            reply = await self._client.receive_json()
            if reply["type"] == "result":
                return reply
            self._events.append(reply["event"])

    async def event(self) -> dict:
        if self._events:
            return self._events.pop(0)
        return (await self._client.receive_json())["event"]

    async def last_event(self, hass) -> dict:
        """The newest snapshot, after the hub has settled."""
        await hass.async_block_till_done()
        event = await self.event()
        while self._events:
            event = self._events.pop(0)
        return event


@pytest.fixture
async def ws(hass, hass_ws_client, setup_entry) -> Card:
    hass.config.units = US_CUSTOMARY_SYSTEM
    return Card(await hass_ws_client(hass))


async def test_cook_flow(hass, ws, setup_entry, station_writes: AsyncMock) -> None:
    phone = async_mock_service(hass, "notify", "mobile_app_phone")
    hub: CookHub = setup_entry.runtime_data
    readings(hub, 40.0)

    sub = await ws.call(type="inkbird_cook/subscribe")
    assert sub["success"]
    first = await ws.last_event(hass)
    assert first["connected"] is True
    assert first["probes"][0]["food_c"] == 40.0
    assert first["probes"][0]["phase"] == "idle"
    assert first["probes"][1]["charging"] is True

    started = await ws.call(
        type="inkbird_cook/start_cook",
        probe=1,
        target_c=57.0,
        food="beef_steak",
        doneness="medium_rare",
        pre_alarm_c=3,
        rest_minutes=10,
    )
    assert started["success"], started
    station_writes.assert_awaited_with(1, Target(high_c=57.0, low_c=None))
    event = await ws.last_event(hass)
    probe = event["probes"][0]
    assert probe["phase"] == "cooking"
    assert probe["settings"]["food"] == "beef_steak"

    readings(hub, 57.5)
    await hass.async_block_till_done()
    event = await ws.last_event(hass)
    assert event["probes"][0]["phase"] == "ready"
    [alert] = event["alerts"]
    assert alert["kind"] == "target"
    assert alert["message"] == "Steak is ready: 136°F. Take it off the heat."
    assert len(phone) == 1
    assert phone[0].data["message"] == alert["message"]

    assert (await ws.call(type="inkbird_cook/start_rest", probe=1))["success"]
    event = await ws.last_event(hass)
    assert event["probes"][0]["phase"] == "resting"
    assert event["probes"][0]["rest_ends_at"] is not None

    assert (await ws.call(type="inkbird_cook/dismiss_alert", alert_id=alert["id"]))["success"]
    assert (await ws.last_event(hass))["alerts"] == []
    missing = await ws.call(type="inkbird_cook/dismiss_alert", alert_id="nope")
    assert missing["error"]["code"] == "not_found"

    history = await ws.call(type="inkbird_cook/history", probe=1)
    assert [sample[1] for sample in history["result"]["samples"]] == [40.0]

    assert (await ws.call(type="inkbird_cook/stop_cook", probe=1))["success"]
    station_writes.assert_awaited_with(1, Target(high_c=None, low_c=None))
    assert (await ws.last_event(hass))["probes"][0]["phase"] == "idle"


async def test_presets(ws) -> None:
    result = await ws.call(type="inkbird_cook/presets")
    steak = next(food for food in result["result"]["foods"] if food["id"] == "beef_steak")
    assert [level["id"] for level in steak["doneness"]][:2] == ["rare", "medium_rare"]


async def test_start_cook_validates(ws) -> None:
    bad_range = await ws.call(
        type="inkbird_cook/start_cook",
        probe=1,
        target_c=57,
        ambient_min_c=120,
        ambient_max_c=110,
    )
    assert bad_range["error"]["code"] == "invalid"
    bad_probe = await ws.call(type="inkbird_cook/start_cook", probe=5, target_c=57)
    assert not bad_probe["success"]


async def test_station_alarm_failure_keeps_the_cook(
    ws, setup_entry, station_writes: AsyncMock
) -> None:
    station_writes.side_effect = TuyaError("The station is not connected")
    result = await ws.call(type="inkbird_cook/start_cook", probe=2, target_c=70)
    assert result["error"]["code"] == "station_alarm"
    assert setup_entry.runtime_data.cooks[2].phase == "cooking"


async def test_cooks_survive_a_reload(hass, setup_entry) -> None:
    hub: CookHub = setup_entry.runtime_data
    readings(hub, 30.0)
    await hub.start_cook(1, CookSettings(target_c=57.0, food="beef_steak"))
    assert await hass.config_entries.async_reload(setup_entry.entry_id)
    await hass.async_block_till_done()
    restored: CookHub = setup_entry.runtime_data
    assert restored is not hub
    assert restored.cooks[1].phase == "cooking"
    assert restored.cooks[1].settings == hub.cooks[1].settings


async def test_sensors(hass, setup_entry) -> None:
    hub: CookHub = setup_entry.runtime_data
    readings(hub, 40.0, 110.0)
    await hass.async_block_till_done()
    assert hass.states.get("sensor.inkbird_int_14_bw_probe_1_food").state == "40.0"
    assert hass.states.get("sensor.inkbird_int_14_bw_probe_1_ambient").state == "110.0"
    assert hass.states.get("sensor.inkbird_int_14_bw_probe_1_cook").state == "idle"
    # A probe in the dock has no reading.
    assert hass.states.get("sensor.inkbird_int_14_bw_probe_2_food").state == "unknown"
    hub.station.connected = False
    hub.station._on_update()
    await hass.async_block_till_done()
    assert hass.states.get("sensor.inkbird_int_14_bw_probe_1_food").state == "unavailable"
    assert hass.states.get("sensor.inkbird_int_14_bw_probe_1_cook").state == "idle"


async def test_dock_state_survives_a_reload(hass, setup_entry) -> None:
    hub: CookHub = setup_entry.runtime_data
    hub.station._handle_dps({"131": "AxADEAMQAxASBAA=", "103": "ZGRkZGQ="})
    assert await hass.config_entries.async_reload(setup_entry.entry_id)
    await hass.async_block_till_done()
    station = setup_entry.runtime_data.station
    assert station.status is not None and station.status[0].charging
    assert station.batteries is not None and station.batteries.station == 100


async def test_unknown_dock_state_counts_as_connected(hass, ws, setup_entry) -> None:
    hub: CookHub = setup_entry.runtime_data
    hub.station.connected = True
    hub.station.status = None
    hub.station.temps = [ProbeTemps(21.0, 21.0)] * 4
    assert (await ws.call(type="inkbird_cook/subscribe"))["success"]
    probe = (await ws.event())["probes"][0]
    assert probe["connected"] is True
    assert probe["charging"] is False
    assert probe["food_c"] == 21.0


IN_DOCK = ProbeStatus(connected=True, charging=True)  # 0x03, read from the station
OUT = ProbeStatus(connected=True, charging=False)  # 0x01
WAKING = ProbeStatus(connected=False, charging=False)  # 0x00, for a second after waking


class Clock:
    """Stands in for the hub's `time` module."""

    def __init__(self) -> None:
        self.now = 1_000.0

    def time(self) -> float:
        return self.now


async def _probe_1(hass, hub: CookHub, clock: Clock, status: ProbeStatus, seconds: float) -> None:
    clock.now += seconds
    hub.station.connected = True
    hub.station.status = [status, *FOUR_IDLE[1:]]
    hub.station.temps = [ProbeTemps(30.0, 30.0), *[ProbeTemps(None, None)] * 3]
    hub.station._on_update()
    await hass.async_block_till_done()


@pytest.fixture
def clock(monkeypatch: pytest.MonkeyPatch) -> Clock:
    clock = Clock()
    monkeypatch.setattr(hub_module, "time", clock)
    return clock


async def test_docking_the_probe_ends_its_cook(
    hass, setup_entry, station_writes: AsyncMock, clock: Clock
) -> None:
    hub: CookHub = setup_entry.runtime_data
    await _probe_1(hass, hub, clock, IN_DOCK, 0)
    await hub.start_cook(1, CookSettings(target_c=57.0))
    # Set up while in the dock: the cook waits for the probe to come out.
    await _probe_1(hass, hub, clock, IN_DOCK, 60)
    assert hub.cooks[1].phase == "cooking"

    await _probe_1(hass, hub, clock, OUT, 5)
    await _probe_1(hass, hub, clock, IN_DOCK, 60)
    await _probe_1(hass, hub, clock, IN_DOCK, 5)
    assert hub.cooks[1].phase == "cooking"
    await _probe_1(hass, hub, clock, IN_DOCK, 6)
    assert hub.cooks[1].phase == "idle"
    station_writes.assert_awaited_with(1, Target(high_c=None, low_c=None))


async def test_a_short_touch_on_the_dock_keeps_the_cook(hass, setup_entry, clock: Clock) -> None:
    hub: CookHub = setup_entry.runtime_data
    await _probe_1(hass, hub, clock, OUT, 0)
    await hub.start_cook(1, CookSettings(target_c=57.0))
    await _probe_1(hass, hub, clock, IN_DOCK, 5)
    await _probe_1(hass, hub, clock, OUT, 5)
    await _probe_1(hass, hub, clock, IN_DOCK, 5)
    assert hub.cooks[1].phase == "cooking"


async def test_waking_station_does_not_count_as_leaving_the_dock(
    hass, setup_entry, clock: Clock
) -> None:
    hub: CookHub = setup_entry.runtime_data
    await _probe_1(hass, hub, clock, IN_DOCK, 0)
    await hub.start_cook(1, CookSettings(target_c=57.0))
    await _probe_1(hass, hub, clock, WAKING, 60)
    await _probe_1(hass, hub, clock, IN_DOCK, 1)
    await _probe_1(hass, hub, clock, IN_DOCK, 30)
    assert hub.cooks[1].phase == "cooking"
