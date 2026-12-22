"""Runtime of one station: readings, the four cooks, alerts, and storage."""

from __future__ import annotations

from dataclasses import dataclass
from datetime import timedelta
import logging
import time
from typing import Any
import uuid

from homeassistant.config_entries import ConfigEntry
from homeassistant.const import CONF_HOST
from homeassistant.core import HomeAssistant, callback
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers.dispatcher import async_dispatcher_send
from homeassistant.helpers.event import async_track_time_interval
from homeassistant.helpers.storage import Store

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
from .cook import SAMPLE_SECONDS, Alert, CookSettings, ProbeCook
from .station import Station
from .tuya import TuyaError

_LOGGER = logging.getLogger(__name__)

# Checks rest timers and lost probes when no readings arrive.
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

    async def async_start(self) -> None:
        """Restore the cooks and connect to the station."""
        stored = await self._store.async_load() or {}
        for key, data in stored.get("probes", {}).items():
            probe = int(key)
            if probe in self.cooks:
                self.cooks[probe] = ProbeCook.from_dict(probe, data)
        self.station.restore(stored.get("station_dps", {}))
        self.entry.async_create_background_task(
            self.hass, self.station.run(), "inkbird_cook station link"
        )
        self.entry.async_on_unload(async_track_time_interval(self.hass, self._tick, TICK))
        self.entry.async_on_unload(self._save_now)

    # -- user actions --------------------------------------------------------------

    async def start_cook(self, probe: int, settings: CookSettings) -> None:
        """Start a cook, or change the running one."""
        cook = self.cooks[probe]
        food_c, _, _ = self.station.probe_reading(probe)
        self._raise(cook.start(settings, time.time(), food_c))
        await self._write_station_target(probe, Target(high_c=settings.target_c, low_c=None))
        self._changed()

    async def stop_cook(self, probe: int) -> None:
        """End the cook on a probe."""
        self.cooks[probe].stop()
        self.alerts = [item for item in self.alerts if item.alert.probe != probe]
        await self._write_station_target(probe, Target(high_c=None, low_c=None))
        self._changed()

    def start_rest(self, probe: int) -> None:
        """The meat is off the heat."""
        self.cooks[probe].start_rest(time.time())
        self._changed()

    def dismiss_alert(self, alert_id: str | None) -> bool:
        """Dismiss one alert, or all of them. False when the id is unknown."""
        if alert_id is None:
            self.alerts = []
        else:
            kept = [item for item in self.alerts if item.id != alert_id]
            if len(kept) == len(self.alerts):
                return False
            self.alerts = kept
        self._changed(save=False)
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
    def _update(self) -> None:
        now = time.time()
        for probe, cook in self.cooks.items():
            food_c, ambient_c, in_use = self.station.probe_reading(probe)
            self._raise(cook.update(now, food_c, ambient_c, in_use))
            self._watch_dock(probe, cook, now)
        if now - self._log_saved_at >= LOG_SAVE_SECONDS:
            self._log_saved_at = now
            self._store.async_delay_save(self._data_to_save, 0)
        async_dispatcher_send(self.hass, SIGNAL_UPDATED)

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

    async def _write_station_target(self, probe: int, target: Target) -> None:
        if not self._station_alarm:
            return
        try:
            await self.station.set_target(probe, target)
        except (TuyaError, OSError, TimeoutError) as err:
            raise HomeAssistantError(
                f"The cook is set, but the station alarm is not: {err}"
            ) from err

    @callback
    def _changed(self, save: bool = True) -> None:
        """After a user action."""
        if save:
            self._store.async_delay_save(self._data_to_save, ACTION_SAVE_DELAY_SECONDS)
        async_dispatcher_send(self.hass, SIGNAL_UPDATED)

    def _data_to_save(self) -> dict[str, Any]:
        return {
            "probes": {str(probe): cook.to_dict() for probe, cook in self.cooks.items()},
            "station_dps": self.station.last_state_dps,
        }

    async def _save_now(self) -> None:
        await self._store.async_save(self._data_to_save())
