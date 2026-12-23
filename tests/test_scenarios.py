"""Cook scenarios, driven the way users drive them and checked the way users see them.

Input goes only through the card's websocket commands, the station's state, and time.
Output is what people observe: the card's snapshots, the sensors, the phone
notifications, the alarms written to the station, and what is left after a restart.
"""

from __future__ import annotations

from typing import Any
from unittest.mock import AsyncMock

from freezegun.api import FrozenDateTimeFactory
from homeassistant.config_entries import ConfigEntryState
from homeassistant.core import HomeAssistant
import pytest
from pytest_homeassistant_custom_component.common import (
    MockConfigEntry,
    async_fire_time_changed,
    async_mock_service,
)

from custom_components.inkbird_cook.codec import ProbeStatus, ProbeTemps, Target
from custom_components.inkbird_cook.const import STORAGE_KEY, STORAGE_VERSION
from custom_components.inkbird_cook.hub import CookHub
from custom_components.inkbird_cook.tuya import TuyaError

OUT = ProbeStatus(connected=True, charging=False)
IN_DOCK = ProbeStatus(connected=True, charging=True)
# Out of the dock with no signal, or (for a second after waking) not reported yet.
NO_SIGNAL = ProbeStatus(connected=False, charging=False)
NO_ALARM = Target(high_c=None, low_c=None)
PHASE_SENSOR = "sensor.inkbird_int_14_bw_probe_{}_cook"
FOOD_SENSOR = "sensor.inkbird_int_14_bw_probe_{}_food"


class Rig:
    """One Home Assistant with Inkbird Cook, a subscribed card, a phone and a station."""

    def __init__(
        self,
        hass: HomeAssistant,
        entry: MockConfigEntry,
        client: Any,
        writes: AsyncMock,
        freezer: FrozenDateTimeFactory,
        storage: dict[str, Any],
    ) -> None:
        self.hass = hass
        self.entry = entry
        self.freezer = freezer
        self.storage = storage
        self.phone = async_mock_service(hass, "notify", "mobile_app_phone")
        self.alarms: list[tuple[int, Target]] = []
        self.snapshot: dict[str, Any] = {}
        self.snapshots = 0
        self._client = client
        self._status = [IN_DOCK] * 4
        self._temps = [ProbeTemps(None, None)] * 4
        self.awake = True
        writes.side_effect = self._write

    async def _write(self, probe: int, target: Target) -> None:
        if not self.awake:
            raise TuyaError("The station is not connected")
        self.alarms.append((probe, target))

    @property
    def hub(self) -> CookHub:
        return self.entry.runtime_data

    # -- input ---------------------------------------------------------------------

    async def call(self, command: str, **fields: Any) -> dict[str, Any]:
        """Send a card command; return its result message."""
        await self._client.send_json_auto_id({"type": f"inkbird_cook/{command}", **fields})
        while True:
            reply = await self._client.receive_json()
            if reply["type"] == "result":
                await self.settle()
                return reply
            self._take(reply)

    async def ok(self, command: str, **fields: Any) -> dict[str, Any]:
        reply = await self.call(command, **fields)
        assert reply["success"], reply
        return reply["result"]

    async def start(self, probe: int = 1, **fields: Any) -> dict[str, Any]:
        fields.setdefault("target_c", 57.0)
        return await self.call("start_cook", probe=probe, **fields)

    async def reading(
        self,
        food_c: float | None,
        ambient_c: float | None = 110.0,
        *,
        probe: int = 1,
        status: ProbeStatus = OUT,
    ) -> None:
        """The station reports one probe; the station is awake."""
        self._status[probe - 1] = status
        self._temps[probe - 1] = ProbeTemps(food_c, ambient_c)
        station = self.hub.station
        station.status = list(self._status)
        station.temps = list(self._temps)
        self.awake = True
        if station.connected:
            station._on_update()
        else:
            station._set_connected(True)
        await self.settle()

    async def station_sleeps(self) -> None:
        self.awake = False
        self.hub.station._set_connected(False)
        await self.settle()

    async def wait(self, seconds: float, *, reading: float | None = None, every: float = 5) -> None:
        """Let time pass. With `reading`, probe 1 reports it every `every` seconds."""
        left = seconds
        while left > 0:
            step = min(every, left) if reading is not None else min(10, left)
            self.freezer.tick(step)
            async_fire_time_changed(self.hass)
            left -= step
            if reading is not None:
                await self.reading(reading)
            # Read the socket, so the client answers the server's heartbeat after a jump.
            await self.view()

    async def settle(self) -> None:
        await self.hass.async_block_till_done(wait_background_tasks=True)

    # -- output --------------------------------------------------------------------

    def _take(self, message: dict[str, Any]) -> None:
        self.snapshot = message["event"]
        self.snapshots += 1

    async def view(self, probe: int = 1) -> dict[str, Any]:
        """The card's newest snapshot of a probe."""
        await self.settle()
        # Home Assistant answers in order, so every snapshot sent so far comes before the pong.
        await self._client.send_json_auto_id({"type": "ping"})
        while (message := await self._client.receive_json())["type"] != "pong":
            if message["type"] == "event":
                self._take(message)
        return self.snapshot["probes"][probe - 1]

    async def phase(self, probe: int = 1) -> str:
        shown = (await self.view(probe))["phase"]
        assert self.hass.states.get(PHASE_SENSOR.format(probe)).state == shown
        return shown

    async def alert_kinds(self) -> list[str]:
        await self.view()
        return [alert["kind"] for alert in self.snapshot["alerts"]]

    def notified(self) -> list[str]:
        """Phone messages so far, oldest first."""
        return [call.data["message"] for call in self.phone]

    def saved(self) -> dict[str, Any]:
        return self.storage[STORAGE_KEY]["data"]

    async def restart(self) -> None:
        assert await self.hass.config_entries.async_reload(self.entry.entry_id)
        await self.settle()


@pytest.fixture
async def rig(hass, hass_ws_client, entry, station_writes: AsyncMock, freezer, hass_storage) -> Rig:
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    client = await hass_ws_client(hass)
    rig = Rig(hass, entry, client, station_writes, freezer, hass_storage)
    assert (await rig.call("subscribe"))["success"]
    await rig.view()
    return rig


# -- phases ----------------------------------------------------------------------------

PHASE_PATHS = [
    # (cook settings, food readings, phase after each, alerts after the last)
    pytest.param(
        {"pre_alarm_c": 3},
        [40, 53.9, 54, 56.9, 57],
        ["cooking", "cooking", "almost", "almost", "ready"],
        ["target", "pre_alarm"],
        id="cooking-almost-ready",
    ),
    pytest.param(
        {"pre_alarm_c": 0},
        [40, 56.9, 57],
        ["cooking", "cooking", "ready"],
        ["target"],
        id="no-pre-alarm",
    ),
    pytest.param(
        {"pre_alarm_c": 3},
        [40, 60],
        ["cooking", "ready"],
        ["target"],
        id="straight-to-ready",
    ),
    pytest.param(
        {"pre_alarm_c": 3},
        [40, 57, 50],
        ["cooking", "ready", "ready"],
        ["target"],
        id="ready-stays-when-it-cools",
    ),
]


@pytest.mark.parametrize(("settings", "foods", "phases", "alerts"), PHASE_PATHS)
async def test_phase_path(rig: Rig, settings, foods, phases, alerts) -> None:
    await rig.reading(30.0)
    assert (await rig.start(**settings))["success"]
    seen = []
    for food in foods:
        await rig.reading(food)
        seen.append(await rig.phase())
    assert seen == phases
    assert await rig.alert_kinds() == alerts
    assert len(rig.notified()) == len(alerts)


async def test_rest_runs_out_into_done_on_time(rig: Rig) -> None:
    await rig.reading(57.0)
    await rig.start(rest_minutes=1)
    # Start the rest 3 s after setup, so its end falls between the hub's 10 s checks.
    await rig.wait(3)
    await rig.ok("start_rest", probe=1)
    assert await rig.phase() == "resting"
    # No readings arrive (the station is asleep), so only time can end the rest.
    await rig.station_sleeps()
    for _ in range(59):
        await rig.wait(1)
        assert rig.notified()[-1:] != ["Probe 1 has rested. Time to eat."]
    assert rig.hub.station.connected is False
    await rig.wait(1)
    # The alert comes within a second of the rest end, not at the next 10 s check.
    assert rig.notified()[-1] == "Probe 1 has rested. Time to eat."
    assert await rig.phase() == "done"


async def test_a_small_dip_after_ready_keeps_ready_and_its_time(rig: Rig) -> None:
    await rig.reading(40.0)
    await rig.start(target_c=57.0, pre_alarm_c=3)
    await rig.reading(57.1)
    ready_at = (await rig.view())["ready_at"]
    await rig.wait(15)
    await rig.reading(56.9)
    assert await rig.phase() == "ready"
    await rig.wait(15)
    await rig.reading(57.2)
    assert (await rig.view())["ready_at"] == ready_at
    assert rig.notified() == ["Probe 1 is ready: 57°C. Take it off the heat."]


async def test_resting_meat_has_no_station_alarm(rig: Rig) -> None:
    await _into(rig, "ready")
    assert rig.alarms[-1] == (1, Target(high_c=57.0, low_c=None))
    await rig.ok("start_rest", probe=1)
    assert rig.alarms[-1] == (1, NO_ALARM)
    await rig.wait(600)
    assert await rig.phase() == "done"
    assert rig.alarms[-1] == (1, NO_ALARM)


# -- every command in every phase --------------------------------------------------------


async def _into(rig: Rig, phase: str) -> None:
    """Take probe 1 to `phase` with a 57 °C target, a 3 °C pre-alarm and a 10 minute rest."""
    await rig.reading(40.0)
    if phase == "idle":
        return
    await rig.start(pre_alarm_c=3, rest_minutes=10)
    steps = {"almost": [55.0], "ready": [55.0, 57.5], "resting": [55.0, 57.5]}
    steps["done"] = steps["resting"]
    for food in steps.get(phase, []):
        await rig.reading(food)
    if phase in ("resting", "done"):
        await rig.ok("start_rest", probe=1)
    if phase == "done":
        await rig.wait(600)
    assert await rig.phase() == phase


ALL_PHASES = ["idle", "cooking", "almost", "ready", "resting", "done"]
COMMANDS = {
    # The phase each command leaves, per starting phase.
    # A 60 °C target with a 3 °C pre-alarm: food at 57.5 °C is "almost" there.
    "start_cook": ["cooking", "cooking", "cooking", "almost", "resting", "almost"],
    "stop_cook": ["idle"] * 6,
    "start_rest": ["idle", "resting", "resting", "resting", "resting", "done"],
    "dismiss_alert": ALL_PHASES,
}


@pytest.mark.parametrize("command", list(COMMANDS))
@pytest.mark.parametrize("phase", ALL_PHASES)
async def test_command_in_phase(rig: Rig, phase: str, command: str) -> None:
    await _into(rig, phase)
    fields: dict[str, Any] = {} if command == "dismiss_alert" else {"probe": 1}
    if command == "start_cook":
        # A higher target: 60 °C, with the food at 57.5 °C in "ready".
        fields |= {"target_c": 60.0, "pre_alarm_c": 3, "rest_minutes": 10}
    await rig.ok(command, **fields)
    assert await rig.phase() == COMMANDS[command][ALL_PHASES.index(phase)]
    if command in ("stop_cook", "dismiss_alert"):
        assert rig.snapshot["alerts"] == []
    # The other commands answer in every phase.
    await rig.ok("history", probe=1)
    await rig.ok("presets")


async def test_stop_while_resting_cancels_the_rest_alert(rig: Rig) -> None:
    await _into(rig, "resting")
    before = rig.notified()
    await rig.ok("stop_cook", probe=1)
    await rig.wait(700)
    assert rig.notified() == before
    assert await rig.phase() == "idle"


# -- changing a running cook -------------------------------------------------------------


async def test_raising_the_target_after_ready_alerts_again(rig: Rig) -> None:
    await rig.reading(40.0)
    await rig.start(target_c=57.0, pre_alarm_c=3)
    await rig.reading(57.5)
    assert await rig.alert_kinds() == ["target"]
    assert (await rig.start(target_c=63.0, pre_alarm_c=3))["success"]
    assert rig.alarms[-1] == (1, Target(high_c=63.0, low_c=None))
    assert await rig.phase() == "cooking"
    await rig.reading(60.0)
    assert await rig.phase() == "almost"
    await rig.reading(63.0)
    assert await rig.phase() == "ready"
    assert await rig.alert_kinds() == ["target", "pre_alarm"]
    assert len(rig.notified()) == 3  # ready at 57, almost at 60, ready at 63


async def test_lowering_the_target_below_the_food_is_ready_at_once(rig: Rig) -> None:
    await rig.reading(50.0)
    await rig.start(target_c=57.0)
    assert await rig.phase() == "cooking"
    await rig.start(target_c=49.0)
    assert await rig.phase() == "ready"
    assert rig.alarms[-1] == (1, Target(high_c=49.0, low_c=None))
    assert rig.notified() == ["Probe 1 is ready: 50°C. Take it off the heat."]


async def test_lowering_the_target_brings_the_pre_alarm_closer(rig: Rig) -> None:
    await rig.reading(45.0)
    await rig.start(target_c=57.0, pre_alarm_c=3)
    await rig.start(target_c=50.0, pre_alarm_c=3)
    assert await rig.phase() == "cooking"
    await rig.reading(47.0)
    assert await rig.phase() == "almost"
    assert await rig.alert_kinds() == ["pre_alarm"]


async def test_changing_only_the_label_writes_no_alarm(rig: Rig) -> None:
    await rig.reading(40.0)
    await rig.start(target_c=57.0)
    writes = len(rig.alarms)
    await rig.start(target_c=57.0, label="Brisket")
    assert len(rig.alarms) == writes
    assert (await rig.view())["settings"]["label"] == "Brisket"


async def test_raising_the_target_while_the_station_sleeps_alerts_at_the_new_target(
    rig: Rig,
) -> None:
    await rig.reading(40.0)
    await rig.start(target_c=57.0, pre_alarm_c=3)
    await rig.reading(57.5)
    await rig.station_sleeps()
    assert (await rig.start(target_c=63.0, pre_alarm_c=3))["error"]["code"] == "station_alarm"
    assert await rig.phase() == "cooking"
    await rig.reading(61.0)
    assert await rig.phase() == "almost"
    await rig.reading(63.0)
    assert await rig.phase() == "ready"
    assert rig.notified() == [
        "Probe 1 is ready: 58°C. Take it off the heat.",
        "Probe 1 is almost ready: 61°C, target 63°C.",
        "Probe 1 is ready: 63°C. Take it off the heat.",
    ]


# -- ambient -------------------------------------------------------------------------------


async def test_ambient_too_hot_rearms_only_3_degrees_inside_the_limit(rig: Rig) -> None:
    await rig.reading(40.0, 100.0)
    await rig.start(ambient_max_c=120.0)
    fired = []
    for ambient in [121, 119, 121, 117.1, 121, 116.9, 121]:
        await rig.reading(40.0, ambient)
        fired.append(len(rig.notified()))
    assert fired == [1, 1, 1, 1, 1, 1, 2]
    assert rig.notified()[-1] == "Ambient too hot at probe 1: 121°C, maximum 120°C."


async def test_ambient_too_cool_waits_for_the_minimum_first(rig: Rig) -> None:
    await rig.reading(40.0, 20.0)
    await rig.start(ambient_min_c=100.0)
    fired = []
    # Heating up from cold does not alert; falling below after reaching it does.
    for ambient in [50, 99, 100, 99, 101, 102.9, 99, 103.1, 99]:
        await rig.reading(40.0, ambient)
        fired.append(len(rig.notified()))
    assert fired == [0, 0, 0, 1, 1, 1, 1, 1, 2]
    assert await rig.alert_kinds() == ["ambient_low"]


# -- the probe and the station -------------------------------------------------------------


async def test_probe_lost_then_back(rig: Rig) -> None:
    await rig.reading(40.0)
    await rig.start()
    # The probe loses its signal; the station still reports every 5 s.
    for _ in range(11):
        await rig.wait(5)
        await rig.reading(None, None, status=NO_SIGNAL)
    assert rig.notified() == []
    assert (await rig.view())["connected"] is False
    await rig.wait(5)
    await rig.reading(None, None, status=NO_SIGNAL)
    assert rig.notified() == ["No reading from probe 1 (Probe 1) for a minute."]
    await rig.reading(41.0)
    assert (await rig.view())["food_c"] == 41.0
    assert await rig.phase() == "cooking"
    # Back, then lost again (the station falls asleep this time): a new alert.
    await rig.station_sleeps()
    await rig.wait(60)
    assert len(rig.notified()) == 2


async def test_station_asleep_during_a_cook(rig: Rig) -> None:
    await rig.reading(50.0, 110.0)
    await rig.start(target_c=57.0, ambient_max_c=150.0)
    await rig.station_sleeps()
    shown = await rig.view()
    assert rig.snapshot["connected"] is False
    assert shown["food_c"] is None
    assert shown["phase"] == "cooking"
    assert rig.hass.states.get(FOOD_SENSOR.format(1)).state == "unavailable"
    assert rig.hass.states.get(PHASE_SENSOR.format(1)).state == "cooking"
    await rig.wait(59)
    assert rig.notified() == []
    await rig.wait(1)
    # Only the lost probe alerts: nothing is known about the food or the ambient.
    assert await rig.alert_kinds() == ["probe_lost"]
    await rig.wait(600)
    assert len(rig.notified()) == 1
    await rig.reading(52.0)
    assert (await rig.view())["food_c"] == 52.0


# -- the dock --------------------------------------------------------------------------------


async def test_cook_set_in_the_dock_does_not_end_there(rig: Rig) -> None:
    await rig.reading(25.0, 25.0, status=IN_DOCK)
    await rig.start()
    for _ in range(12):
        await rig.wait(5)
        await rig.reading(25.0, 25.0, status=IN_DOCK)
    assert await rig.phase() == "cooking"


async def test_a_short_visit_to_the_dock_keeps_the_cook(rig: Rig) -> None:
    await rig.reading(25.0)
    await rig.start()
    await rig.wait(5)
    await rig.reading(25.0, status=IN_DOCK)
    await rig.wait(9)
    await rig.reading(25.0, status=IN_DOCK)
    await rig.wait(1)
    await rig.reading(25.0)
    await rig.wait(30)
    await rig.reading(25.0)
    assert await rig.phase() == "cooking"


async def test_back_in_the_dock_for_10_seconds_ends_the_cook(rig: Rig) -> None:
    await rig.reading(25.0)
    await rig.start()
    assert rig.alarms == [(1, Target(high_c=57.0, low_c=None))]
    await rig.reading(25.0, status=IN_DOCK)
    await rig.wait(10)
    await rig.reading(25.0, status=IN_DOCK)
    assert await rig.phase() == "idle"
    assert rig.alarms[-1] == (1, NO_ALARM)


# -- alerts ------------------------------------------------------------------------------------


async def _two_alerts(rig: Rig) -> list[dict[str, Any]]:
    await rig.reading(40.0, 130.0)
    await rig.start(ambient_max_c=120.0)
    await rig.reading(60.0, 130.0)
    await rig.view()
    alerts = rig.snapshot["alerts"]
    assert sorted(alert["kind"] for alert in alerts) == ["ambient_high", "target"]
    return alerts


async def test_dismiss_one_alert(rig: Rig) -> None:
    alerts = await _two_alerts(rig)
    grill = next(alert for alert in alerts if alert["kind"] == "ambient_high")
    await rig.ok("dismiss_alert", alert_id=grill["id"])
    assert await rig.alert_kinds() == ["target"]


async def test_dismiss_all_alerts(rig: Rig) -> None:
    await _two_alerts(rig)
    await rig.ok("dismiss_alert")
    assert await rig.alert_kinds() == []
    assert await rig.phase() == "ready"


async def test_dismiss_an_unknown_alert(rig: Rig) -> None:
    await _two_alerts(rig)
    reply = await rig.call("dismiss_alert", alert_id="gone")
    assert reply["error"]["code"] == "not_found"
    assert len(await rig.alert_kinds()) == 2


# -- bad input -------------------------------------------------------------------------------


@pytest.mark.parametrize(
    ("fields", "code"),
    [
        pytest.param({"probe": 0}, "invalid_format", id="probe-0"),
        pytest.param({"probe": 5}, "invalid_format", id="probe-5"),
        pytest.param({"target_c": -20.1}, "invalid_format", id="target-too-low"),
        pytest.param({"target_c": 400.1}, "invalid_format", id="target-too-high"),
        pytest.param({"pre_alarm_c": 31}, "invalid_format", id="pre-alarm-too-big"),
        pytest.param({"rest_minutes": 241}, "invalid_format", id="rest-too-long"),
        pytest.param({"label": "x" * 41}, "invalid_format", id="label-41-chars"),
        pytest.param({"ambient_min_c": 120, "ambient_max_c": 120}, "invalid", id="min-is-max"),
        pytest.param({"ambient_min_c": 130, "ambient_max_c": 120}, "invalid", id="min-above-max"),
    ],
)
async def test_bad_start_cook_changes_nothing(rig: Rig, fields: dict, code: str) -> None:
    await rig.reading(40.0)
    reply = await rig.call("start_cook", **({"probe": 1, "target_c": 57.0} | fields))
    assert reply["error"]["code"] == code
    assert await rig.phase() == "idle"
    assert rig.alarms == []


async def test_a_40_character_label_is_fine(rig: Rig) -> None:
    assert (await rig.start(label="x" * 40))["success"]


@pytest.mark.parametrize(
    ("command", "fields"),
    [
        ("subscribe", {}),
        ("history", {"probe": 1}),
        ("start_cook", {"probe": 1, "target_c": 57.0}),
        ("stop_cook", {"probe": 1}),
        ("start_rest", {"probe": 1}),
        ("dismiss_alert", {}),
    ],
)
async def test_not_set_up(rig: Rig, command: str, fields: dict) -> None:
    assert await rig.hass.config_entries.async_unload(rig.entry.entry_id)
    assert rig.entry.state is ConfigEntryState.NOT_LOADED
    reply = await rig.call(command, **fields)
    assert reply["error"]["code"] == "not_found"


# -- the station alarm while the station sleeps --------------------------------------------


async def test_a_cook_set_while_the_station_sleeps_shows_at_once(rig: Rig) -> None:
    await rig.reading(40.0)
    await rig.station_sleeps()
    shown_before = rig.snapshots
    reply = await rig.start(target_c=57.0)
    assert reply["error"]["code"] == "station_alarm"
    # The card gets the new cook now, not at the next 10 s check.
    assert rig.snapshots > shown_before
    assert (await rig.view())["phase"] == "cooking"
    assert rig.hass.states.get(PHASE_SENSOR.format(1)).state == "cooking"
    rig.freezer.tick(2)
    async_fire_time_changed(rig.hass)
    await rig.settle()
    assert rig.saved()["probes"]["1"]["phase"] == "cooking"


async def test_the_station_gets_its_alarm_when_it_wakes(rig: Rig) -> None:
    await rig.station_sleeps()
    assert (await rig.start(target_c=57.0))["error"]["code"] == "station_alarm"
    assert rig.alarms == []
    await rig.reading(40.0)
    assert rig.alarms == [(1, Target(high_c=57.0, low_c=None))]
    # Further frames write nothing more.
    await rig.wait(30, reading=41.0)
    assert len(rig.alarms) == 1


async def test_a_stop_while_asleep_clears_the_alarm_on_wake_even_after_a_restart(
    rig: Rig,
) -> None:
    await rig.reading(40.0)
    await rig.start(probe=1, target_c=57.0)
    await rig.station_sleeps()
    error = (await rig.call("stop_cook", probe=1))["error"]
    assert error["code"] == "station_alarm"
    assert error["message"].startswith("The change is saved. The station gets it when it wakes up")
    assert await rig.phase() == "idle"
    await rig.restart()
    await rig.reading(40.0)
    assert rig.alarms[-1] == (1, NO_ALARM)
    # Idle probes whose alarm this integration never set are left alone.
    assert {probe for probe, _ in rig.alarms} == {1}


async def test_a_change_while_asleep_writes_only_the_latest_target(rig: Rig) -> None:
    await rig.station_sleeps()
    await rig.start(target_c=57.0)
    await rig.start(target_c=60.0)
    await rig.reading(40.0)
    assert rig.alarms == [(1, Target(high_c=60.0, low_c=None))]


# -- restarts ----------------------------------------------------------------------------------


@pytest.mark.parametrize("phase", ALL_PHASES)
async def test_restart_keeps_the_cook(rig: Rig, phase: str) -> None:
    await _into(rig, phase)
    before = await rig.view()
    await rig.restart()
    after = await rig.view()
    assert after["phase"] == phase
    for key in ("settings", "started_at", "ready_at", "rest_started_at", "rest_ends_at"):
        assert after[key] == before[key], key
    assert rig.hass.states.get(PHASE_SENSOR.format(1)).state == phase


async def test_a_rest_that_ended_during_a_restart_alerts_at_once(rig: Rig) -> None:
    await _into(rig, "resting")
    assert await rig.hass.config_entries.async_unload(rig.entry.entry_id)
    rig.freezer.tick(15 * 60)
    assert await rig.hass.config_entries.async_setup(rig.entry.entry_id)
    await rig.settle()
    assert await rig.phase() == "done"
    assert rig.notified()[-1] == "Probe 1 has rested. Time to eat."


async def test_a_station_asleep_after_a_restart_still_raises_probe_lost(rig: Rig) -> None:
    await _into(rig, "cooking")
    await rig.station_sleeps()
    await rig.restart()
    await rig.wait(59)
    assert rig.notified() == []
    await rig.wait(1)
    assert await rig.alert_kinds() == ["probe_lost"]


async def test_restart_keeps_the_open_alerts(rig: Rig) -> None:
    alerts = await _two_alerts(rig)
    await rig.restart()
    await rig.view()
    assert rig.snapshot["alerts"] == alerts
    await rig.ok("dismiss_alert", alert_id=alerts[0]["id"])
    await rig.restart()
    await rig.view()
    assert rig.snapshot["alerts"] == alerts[1:]


async def test_an_options_reload_leaves_the_old_hub_silent(rig: Rig) -> None:
    await rig.reading(40.0)
    await rig.start(target_c=57.0)
    old = rig.hub
    await rig.restart()
    # Home Assistant cancels the old station link after the unload; it reports the drop.
    old.station._set_connected(False)
    await rig.settle()
    await rig.wait(80, reading=40.0)
    assert rig.notified() == []
    assert await rig.alert_kinds() == []


async def test_restart_alarm_is_not_written_again(rig: Rig) -> None:
    await _into(rig, "cooking")
    writes = len(rig.alarms)
    await rig.restart()
    await rig.reading(41.0)
    assert len(rig.alarms) == writes


# -- saved data from older versions, or damaged --------------------------------------------


def _cook(**changes: Any) -> dict[str, Any]:
    return {
        "settings": {"target_c": 57.0, "label": "Ribs"},
        "phase": "cooking",
        "started_at": 1_000.0,
    } | changes


STORED = [
    pytest.param(
        {"probes": {"1": _cook()}},
        {1: "cooking", 2: "idle"},
        id="older-file-missing-keys",
    ),
    pytest.param(
        {"probes": {"1": _cook(phase="simmering"), "2": _cook()}},
        {1: "idle", 2: "cooking"},
        id="unknown-phase",
    ),
    pytest.param(
        {"probes": {"1": _cook(settings={"target_c": "hot"}), "2": _cook()}},
        {1: "idle", 2: "cooking"},
        id="bad-setting",
    ),
    pytest.param(
        {"probes": {"1": _cook(settings={"label": "no target"}), "2": _cook()}},
        {1: "idle", 2: "cooking"},
        id="missing-setting",
    ),
    pytest.param(
        {"probes": {"1": _cook(settings={"target_c": 57.0, "new_option": 1})}},
        {1: "cooking"},
        id="unknown-setting-from-a-newer-version",
    ),
    pytest.param(
        {"probes": {"1": _cook(history=[[1.0, 2.0]]), "2": _cook(fired=["boom"])}},
        {1: "idle", 2: "idle"},
        id="bad-history-and-alert",
    ),
    pytest.param(
        {"probes": {"1": _cook()}, "station_alarms": {"1": "x"}, "station_dps": []},
        {1: "cooking"},
        id="bad-station-parts",
    ),
]


@pytest.mark.parametrize(("data", "phases"), STORED)
async def test_saved_data(
    hass, hass_ws_client, entry, station_writes, freezer, hass_storage, data, phases
) -> None:
    hass_storage[STORAGE_KEY] = {"version": STORAGE_VERSION, "key": STORAGE_KEY, "data": data}
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    assert entry.state is ConfigEntryState.LOADED
    rig = Rig(hass, entry, await hass_ws_client(hass), station_writes, freezer, hass_storage)
    await rig.ok("subscribe")
    for probe, phase in phases.items():
        assert await rig.phase(probe) == phase
    # The station gets the alarm of every restored cook once it connects.
    await rig.reading(30.0, probe=4, status=IN_DOCK)
    cooking = {probe for probe, phase in phases.items() if phase == "cooking"}
    assert {probe for probe, _ in rig.alarms} == cooking


async def test_damaged_saved_alerts_are_dropped(
    hass, hass_ws_client, entry, station_writes, freezer, hass_storage
) -> None:
    good = {"id": "a", "probe": 1, "kind": "target", "at": 1.0, "temp_c": 57.0, "message": "Ok"}
    data = {
        "probes": {"1": _cook()},
        "alerts": [good, "x", None, good | {"kind": "boom"}, good | {"at": "late"}],
    }
    hass_storage[STORAGE_KEY] = {"version": STORAGE_VERSION, "key": STORAGE_KEY, "data": data}
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    rig = Rig(hass, entry, await hass_ws_client(hass), station_writes, freezer, hass_storage)
    await rig.ok("subscribe")
    await rig.view()
    assert rig.snapshot["alerts"] == [good]
