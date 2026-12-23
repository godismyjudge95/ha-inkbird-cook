"""Runtime of one station: readings, the four cooks, alerts, and storage."""

from __future__ import annotations

import asyncio
from dataclasses import dataclass
from datetime import timedelta
import logging
import time
from typing import Any
import uuid

from homeassistant.config_entries import ConfigEntry
from homeassistant.const import CONF_HOST
from homeassistant.core import CALLBACK_TYPE, HomeAssistant, callback
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers.dispatcher import async_dispatcher_send
from homeassistant.helpers.event import (
    async_track_point_in_utc_time,
    async_track_time_interval,
)
from homeassistant.helpers.storage import Store
from homeassistant.util import dt as dt_util

from .alerting import AlertSender, alert_message
from .codec import PROBE_COUNT, Target
from .const import (
    CONF_DEVICE_ID,
    CONF_LOCAL_KEY,
    CONF_NOTIFY_SERVICES,
    CONF_SPEAKERS,
    CONF_STATION_ALARM,
    CONF_TTS_ENTITY,
    SIGNAL_UPDATED,
    STORAGE_KEY,
    STORAGE_VERSION,
)
from .cook import ACTIVE_PHASES, SAMPLE_SECONDS, Alert, AlertKind, CookSettings, ProbeCook
from .station import Station
from .tuya import TuyaError

_LOGGER = logging.getLogger(__name__)

# Logs a sample when no readings arrive. Rest ends and lost probes have their own timer.
TICK = timedelta(seconds=10)
# The store restarts its delay on each call, so readings save at most this often.
LOG_SAVE_SECONDS = 60
ACTION_SAVE_DELAY_SECONDS = 1
MAX_ACTIVE_ALERTS = 20
IDLE_HISTORY_SECONDS = 30 * 60
# A probe that left the dock during its cook and sits back in it this long ends the cook.
DOCK_END_SECONDS = 10

type CookConfigEntry = ConfigEntry[CookHub]


@dataclass(frozen=True, slots=True)
class ActiveAlert:
    """An alert that shows on the card until someone dismisses it."""

    id: str
    alert: Alert
    message: str


class CookHub:
    """Everything the entities, the card and the alerts need."""

    def __init__(self, hass: HomeAssistant, entry: CookConfigEntry) -> None:
        self.hass = hass
        self.entry = entry
        self.station = Station(
            entry.data[CONF_HOST],
            entry.data[CONF_DEVICE_ID],
            entry.data[CONF_LOCAL_KEY],
            self._on_readings,
        )
        self.cooks = {probe: ProbeCook(probe) for probe in range(1, PROBE_COUNT + 1)}
        self.alerts: list[ActiveAlert] = []
        options = entry.options
        self._sender = AlertSender(
            hass,
            options.get(CONF_NOTIFY_SERVICES, []),
            options.get(CONF_SPEAKERS, []),
            options.get(CONF_TTS_ENTITY),
        )
        self._station_alarm: bool = options.get(CONF_STATION_ALARM, True)
        self._store: Store[dict[str, Any]] = Store(hass, STORAGE_VERSION, STORAGE_KEY)
        self._log_saved_at = 0.0
        # Probes seen out of the dock during their cook, and when they went back in.
        self._left_dock: set[int] = set()
        self._docked_at: dict[int, float] = {}
        # The alarms this integration has written to the station, saved with the cooks.
        # A probe not in here has no alarm of ours, so a target set on the station is kept.
        self._alarms_written: dict[int, Target] = {}
        self._alarm_lock = asyncio.Lock()
        # The timer for the next change that needs no reading: a rest end or a lost probe.
        self._due_at: float | None = None
        self._cancel_due: CALLBACK_TYPE | None = None
        # Set when the entry unloads. The station link ends after that, and its last
        # report must not raise alerts, start timers or save over the next hub's data.
        self._closed = False

    async def async_start(self) -> None:
        """Restore the cooks and connect to the station."""
        self._restore(await self._store.async_load() or {})
        self.entry.async_create_background_task(
            self.hass, self.station.run(), "inkbird_cook station link"
        )
        self._cancel_tick = async_track_time_interval(self.hass, self._tick, TICK)
        self.entry.async_on_unload(self._async_stop)
        self._schedule_due()

    async def _async_stop(self) -> None:
        """On unload: stop every timer and save, before the station link is cancelled."""
        self._closed = True
        self._cancel_tick()
        self._cancel_due_timer()
        await self._store.async_save(self._data_to_save())

    def _restore(self, stored: dict[str, Any]) -> None:
        """Load the saved cooks. A damaged part is logged and starts empty."""
        now = time.time()
        for key, data in dict(stored.get("probes") or {}).items():
            try:
                probe = int(key)
                if probe in self.cooks:
                    self.cooks[probe] = ProbeCook.from_dict(probe, data, now)
            except (KeyError, TypeError, ValueError) as err:
                _LOGGER.warning("Saved cook of probe %s is damaged, so it is reset: %r", key, err)
        try:
            for key, (high_c, low_c) in dict(stored.get("station_alarms") or {}).items():
                self._alarms_written[int(key)] = Target(
                    high_c=None if high_c is None else float(high_c),
                    low_c=None if low_c is None else float(low_c),
                )
        except (TypeError, ValueError) as err:
            _LOGGER.warning("The saved station alarms are damaged: %r", err)
            self._alarms_written.clear()
        station_dps = stored.get("station_dps")
        if isinstance(station_dps, dict):
            self.station.restore(station_dps)
        for data in list(stored.get("alerts") or [])[:MAX_ACTIVE_ALERTS]:
            try:
                alert = Alert(
                    probe=int(data["probe"]),
                    kind=AlertKind(data["kind"]),
                    at=float(data["at"]),
                    temp_c=None if data.get("temp_c") is None else float(data["temp_c"]),
                )
                if alert.probe in self.cooks:
                    self.alerts.append(ActiveAlert(str(data["id"]), alert, str(data["message"])))
            except (KeyError, TypeError, ValueError) as err:
                _LOGGER.warning("A saved alert is damaged, so it is dropped: %r", err)

    # -- user actions --------------------------------------------------------------

    async def start_cook(self, probe: int, settings: CookSettings) -> None:
        """Start a cook, or change the running one."""
        cook = self.cooks[probe]
        food_c, _, _ = self.station.probe_reading(probe)
        now = time.time()
        self._raise(cook.start(settings, now, food_c))
        # A probe already out of the dock has left it for this cook.
        self._watch_dock(probe, cook, now)
        self._changed()
        await self._write_station_alarms()

    async def stop_cook(self, probe: int) -> None:
        """End the cook on a probe."""
        self.cooks[probe].stop()
        self.alerts = [item for item in self.alerts if item.alert.probe != probe]
        self._changed()
        await self._write_station_alarms()

    def start_rest(self, probe: int) -> None:
        """The meat is off the heat. The station alarm is cleared in the background."""
        self.cooks[probe].start_rest(time.time())
        self._changed()
        self._catch_up_if_due()

    def dismiss_alert(self, alert_id: str | None) -> bool:
        """Dismiss one alert, or all of them. False when the id is unknown."""
        if alert_id is None:
            self.alerts = []
        else:
            kept = [item for item in self.alerts if item.id != alert_id]
            if len(kept) == len(self.alerts):
                return False
            self.alerts = kept
        self._changed()
        return True

    def history(self, probe: int) -> list[tuple[float, float | None, float | None]]:
        """Logged readings of the running cook, or of the last half hour when idle."""
        cook = self.cooks[probe]
        if cook.started_at is None:
            return cook.samples_since(time.time() - IDLE_HISTORY_SECONDS)
        # Include the sample logged just before the start, so the graph starts at once.
        return cook.samples_since(cook.started_at - SAMPLE_SECONDS)

    # -- readings ------------------------------------------------------------------

    @callback
    def _on_readings(self) -> None:
        self._update()

    @callback
    def _tick(self, _now: Any) -> None:
        self._update()

    @callback
    def _due(self, _now: Any) -> None:
        self._due_at = self._cancel_due = None
        self._update()

    @callback
    def _update(self) -> None:
        if self._closed:
            return
        now = time.time()
        for probe, cook in self.cooks.items():
            food_c, ambient_c, in_use = self.station.probe_reading(probe)
            self._raise(cook.update(now, food_c, ambient_c, in_use))
            self._watch_dock(probe, cook, now)
        if now - self._log_saved_at >= LOG_SAVE_SECONDS:
            self._log_saved_at = now
            self._save_later(0)
        self._catch_up_if_due()
        self._schedule_due()
        async_dispatcher_send(self.hass, SIGNAL_UPDATED)

    @callback
    def _schedule_due(self) -> None:
        """Wake at the next rest end or lost probe, so its alert is on time."""
        if self._closed:
            return
        due_at = min(
            (at for cook in self.cooks.values() if (at := cook.next_check_at()) is not None),
            default=None,
        )
        if due_at == self._due_at:
            return
        self._cancel_due_timer()
        self._due_at = due_at
        if due_at is not None:
            self._cancel_due = async_track_point_in_utc_time(
                self.hass, self._due, dt_util.utc_from_timestamp(due_at)
            )

    @callback
    def _cancel_due_timer(self) -> None:
        if self._cancel_due is not None:
            self._cancel_due()
        self._due_at = self._cancel_due = None

    def _watch_dock(self, probe: int, cook: ProbeCook, now: float) -> None:
        """Putting a probe back in the dock ends its cook."""
        if cook.started_at is None:
            self._left_dock.discard(probe)
            self._docked_at.pop(probe, None)
            return
        docked = self.station.docked(probe)
        if docked is False:
            self._left_dock.add(probe)
            self._docked_at.pop(probe, None)
        elif docked and probe in self._left_dock:
            if now - self._docked_at.setdefault(probe, now) >= DOCK_END_SECONDS:
                self._left_dock.discard(probe)
                del self._docked_at[probe]
                self.entry.async_create_background_task(
                    self.hass, self._end_docked_cook(probe), "inkbird_cook docked probe"
                )

    async def _end_docked_cook(self, probe: int) -> None:
        _LOGGER.info("Probe %s is back in the dock, so its cook ends", probe)
        try:
            await self.stop_cook(probe)
        except HomeAssistantError as err:
            _LOGGER.warning("Probe %s: %s", probe, err)

    def _raise(self, alerts: list[Alert]) -> None:
        for alert in alerts:
            message = alert_message(self.hass, alert, self.cooks[alert.probe].settings)
            # One alert per probe and kind: a repeat replaces the older one.
            self.alerts = [
                item
                for item in self.alerts
                if (item.alert.probe, item.alert.kind) != (alert.probe, alert.kind)
            ]
            self.alerts.insert(0, ActiveAlert(uuid.uuid4().hex, alert, message))
            del self.alerts[MAX_ACTIVE_ALERTS:]
            _LOGGER.info("Cook alert: %s", message)
            self.entry.async_create_background_task(
                self.hass, self._sender.send(alert, message), "inkbird_cook alert"
            )

    # -- station alarms ------------------------------------------------------------

    def _alarm_wanted(self, probe: int) -> Target | None:
        """The alarm the station should sound for a probe, or None for no alarm of ours."""
        cook = self.cooks[probe]
        settings = cook.settings
        # Resting or done meat is off the heat, so the station must not beep at it.
        if not self._station_alarm or settings is None or cook.phase not in ACTIVE_PHASES:
            return None
        return Target(high_c=settings.target_c, low_c=None)

    def _alarms_due(self) -> bool:
        return any(
            self._alarm_wanted(probe) != self._alarms_written.get(probe) for probe in self.cooks
        )

    async def _sync_station_alarms(self) -> None:
        """Bring the station's alarms to what the cooks want. Safe to run any number of times.

        A probe whose alarm we never wrote is left alone, so a target the user set on the
        station's own buttons for an idle probe stays.
        """
        async with self._alarm_lock:
            for probe in self.cooks:
                wanted = self._alarm_wanted(probe)
                if wanted == self._alarms_written.get(probe):
                    continue
                await self.station.set_target(probe, wanted or Target(high_c=None, low_c=None))
                if wanted is None:
                    del self._alarms_written[probe]
                else:
                    self._alarms_written[probe] = wanted
                self._save_later(ACTION_SAVE_DELAY_SECONDS)

    async def _write_station_alarms(self) -> None:
        """After a cook change. If a write fails, it is done when the station next connects."""
        try:
            await self._sync_station_alarms()
        except (TuyaError, OSError, TimeoutError) as err:
            raise HomeAssistantError(
                f"The change is saved. The station gets it when it wakes up ({err})."
            ) from err

    @callback
    def _catch_up_if_due(self) -> None:
        if self.station.connected and self._alarms_due() and not self._alarm_lock.locked():
            self.entry.async_create_background_task(
                self.hass, self._catch_up_station_alarms(), "inkbird_cook station alarms"
            )

    async def _catch_up_station_alarms(self) -> None:
        """After the station connects, write the alarms it missed while it slept."""
        try:
            await self._sync_station_alarms()
        except (TuyaError, OSError, TimeoutError) as err:
            _LOGGER.debug("Station alarms not written yet: %s", err)

    @callback
    def _changed(self) -> None:
        """After a user action."""
        self._save_later(ACTION_SAVE_DELAY_SECONDS)
        self._schedule_due()
        async_dispatcher_send(self.hass, SIGNAL_UPDATED)

    def _data_to_save(self) -> dict[str, Any]:
        return {
            "probes": {str(probe): cook.to_dict() for probe, cook in self.cooks.items()},
            "station_dps": self.station.last_state_dps,
            "station_alarms": {
                str(probe): [target.high_c, target.low_c]
                for probe, target in self._alarms_written.items()
            },
            "alerts": [
                {
                    "id": item.id,
                    "probe": item.alert.probe,
                    "kind": item.alert.kind.value,
                    "at": item.alert.at,
                    "temp_c": item.alert.temp_c,
                    "message": item.message,
                }
                for item in self.alerts
            ],
        }

    @callback
    def _save_later(self, delay: float) -> None:
        """Save soon. After unload the next hub owns the store, so this hub saves no more."""
        if not self._closed:
            self._store.async_delay_save(self._data_to_save, delay)
