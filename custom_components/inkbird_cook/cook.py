"""Cook logic for one probe: phases, alerts, time-to-done and the temperature log.

No Home Assistant imports. All temperatures are °C, all times are Unix seconds.
"""

from __future__ import annotations

from collections import deque
from dataclasses import asdict, dataclass, field
from enum import StrEnum
from typing import Any

SAMPLE_SECONDS = 15
HISTORY_SECONDS = 12 * 3600
ETA_WINDOW_SECONDS = 10 * 60
ETA_MIN_SPAN_SECONDS = 3 * 60
ETA_MIN_SLOPE_C_PER_S = 0.05 / 60
ETA_MAX_SECONDS = 24 * 3600
PROBE_LOST_SECONDS = 60
# How far the ambient temperature must come back inside its range before the same
# alert can fire again.
AMBIENT_REARM_C = 3.0


class Phase(StrEnum):
    """Where a cook is."""

    IDLE = "idle"
    COOKING = "cooking"
    ALMOST = "almost"
    READY = "ready"
    RESTING = "resting"
    DONE = "done"


ACTIVE_PHASES = {Phase.COOKING, Phase.ALMOST, Phase.READY}


class AlertKind(StrEnum):
    """What an alert is about."""

    PRE_ALARM = "pre_alarm"
    TARGET = "target"
    AMBIENT_HIGH = "ambient_high"
    AMBIENT_LOW = "ambient_low"
    PROBE_LOST = "probe_lost"
    REST_DONE = "rest_done"


@dataclass(frozen=True, slots=True)
class CookSettings:
    """What the user asked for on one probe."""

    target_c: float
    label: str = ""
    food: str = ""
    doneness: str = ""
    pre_alarm_c: float = 0.0
    ambient_min_c: float | None = None
    ambient_max_c: float | None = None
    rest_minutes: int = 0

    @classmethod
    def from_dict(cls, data: dict[str, Any]) -> CookSettings:
        """Parse saved settings. Raises KeyError, TypeError or ValueError when damaged."""
        return cls(
            target_c=float(data["target_c"]),
            label=str(data.get("label", "")),
            food=str(data.get("food", "")),
            doneness=str(data.get("doneness", "")),
            pre_alarm_c=float(data.get("pre_alarm_c", 0.0)),
            ambient_min_c=_optional_float(data.get("ambient_min_c")),
            ambient_max_c=_optional_float(data.get("ambient_max_c")),
            rest_minutes=int(data.get("rest_minutes", 0)),
        )


def _optional_float(value: Any) -> float | None:
    return None if value is None else float(value)


@dataclass(frozen=True, slots=True)
class Alert:
    """Something to tell the cook."""

    probe: int
    kind: AlertKind
    at: float
    temp_c: float | None


@dataclass
class ProbeCook:
    """The cook on one probe."""

    probe: int
    settings: CookSettings | None = None
    phase: Phase = Phase.IDLE
    started_at: float | None = None
    ready_at: float | None = None
    rest_started_at: float | None = None
    peak_c: float | None = None
    fired: set[AlertKind] = field(default_factory=set)
    ambient_reached_min: bool = False
    last_food_at: float | None = None
    history: deque[tuple[float, float | None, float | None]] = field(
        default_factory=lambda: deque(maxlen=HISTORY_SECONDS // SAMPLE_SECONDS)
    )

    # -- user actions --------------------------------------------------------------

    def start(self, settings: CookSettings, now: float, food_c: float | None) -> list[Alert]:
        """Start a cook, or change the settings of the running one."""
        running = self.phase not in (Phase.IDLE, Phase.DONE)
        previous = self.settings
        self.settings = settings
        if not running:
            self.phase = Phase.COOKING
            self.started_at = now
            self.ready_at = None
            self.rest_started_at = None
            self.peak_c = None
            self.fired.clear()
            self.ambient_reached_min = False
            self.last_food_at = now
        elif self.phase in ACTIVE_PHASES and previous is not None:
            self._rearm_for_new_target(previous, food_c)
        if self.phase == Phase.RESTING:
            return []
        return self._check_food(now, food_c)

    def start_rest(self, now: float) -> None:
        """The meat is off the heat: start the rest timer."""
        if self.phase in ACTIVE_PHASES:
            self.phase = Phase.RESTING
            self.rest_started_at = now
            self.peak_c = None

    def stop(self) -> None:
        """End the cook."""
        self.settings = None
        self.phase = Phase.IDLE
        self.started_at = self.ready_at = self.rest_started_at = self.peak_c = None
        self.fired.clear()

    # -- readings ------------------------------------------------------------------

    def update(
        self, now: float, food_c: float | None, ambient_c: float | None, connected: bool
    ) -> list[Alert]:
        """Take one reading; return the alerts it causes."""
        if not connected:
            food_c = ambient_c = None
        self._record(now, food_c, ambient_c)
        if food_c is not None:
            self.last_food_at = now
            self.fired.discard(AlertKind.PROBE_LOST)
        if self.phase == Phase.RESTING:
            return self._check_rest(now, food_c)
        if self.phase not in ACTIVE_PHASES:
            return []
        return [
            *self._check_food(now, food_c),
            *self._check_ambient(now, ambient_c),
            *self._check_lost(now),
        ]

    def _record(self, now: float, food_c: float | None, ambient_c: float | None) -> None:
        if self.history and now - self.history[-1][0] < SAMPLE_SECONDS:
            return
        self.history.append((now, food_c, ambient_c))

    def _fire(self, kind: AlertKind, now: float, temp_c: float | None) -> list[Alert]:
        if kind in self.fired:
            return []
        self.fired.add(kind)
        return [Alert(self.probe, kind, now, temp_c)]

    def _check_food(self, now: float, food_c: float | None) -> list[Alert]:
        settings = self.settings
        if settings is None or food_c is None or self.phase not in ACTIVE_PHASES:
            return []
        if food_c >= settings.target_c:
            if self.phase != Phase.READY:
                self.phase = Phase.READY
                self.ready_at = now
            return self._fire(AlertKind.TARGET, now, food_c)
        # Ready stays ready when the food cools a little; only a higher target re-arms it.
        if self.phase == Phase.READY:
            return []
        if settings.pre_alarm_c > 0 and food_c >= settings.target_c - settings.pre_alarm_c:
            self.phase = Phase.ALMOST
            return self._fire(AlertKind.PRE_ALARM, now, food_c)
        return []

    def _rearm_for_new_target(self, previous: CookSettings, food_c: float | None) -> None:
        """Let the food alerts fire again where the new settings put them above the food."""
        settings = self.settings
        if settings is None:
            return
        almost_c = settings.target_c - settings.pre_alarm_c
        if food_c is None:
            # No reading (the station sleeps): re-arm what moved up. The next reading
            # sets the phase.
            rearm_target = settings.target_c > previous.target_c
            rearm_pre_alarm = almost_c > previous.target_c - previous.pre_alarm_c
        else:
            rearm_target = food_c < settings.target_c
            rearm_pre_alarm = food_c < almost_c
        if rearm_target:
            self.fired.discard(AlertKind.TARGET)
            self.ready_at = None
            self.phase = Phase.COOKING
        if rearm_pre_alarm:
            self.fired.discard(AlertKind.PRE_ALARM)
            if self.phase == Phase.ALMOST:
                self.phase = Phase.COOKING

    def _check_ambient(self, now: float, ambient_c: float | None) -> list[Alert]:
        settings = self.settings
        if settings is None or ambient_c is None:
            return []
        alerts: list[Alert] = []
        high = settings.ambient_max_c
        if high is not None:
            if ambient_c > high:
                alerts += self._fire(AlertKind.AMBIENT_HIGH, now, ambient_c)
            elif ambient_c < high - AMBIENT_REARM_C:
                self.fired.discard(AlertKind.AMBIENT_HIGH)
        low = settings.ambient_min_c
        if low is not None:
            # The oven or grill is still heating up until it first reaches the low limit.
            if ambient_c >= low:
                self.ambient_reached_min = True
            if self.ambient_reached_min and ambient_c < low:
                alerts += self._fire(AlertKind.AMBIENT_LOW, now, ambient_c)
            elif ambient_c > low + AMBIENT_REARM_C:
                self.fired.discard(AlertKind.AMBIENT_LOW)
        return alerts

    def _check_lost(self, now: float) -> list[Alert]:
        if self.last_food_at is not None and now - self.last_food_at >= PROBE_LOST_SECONDS:
            return self._fire(AlertKind.PROBE_LOST, now, None)
        return []

    def _check_rest(self, now: float, food_c: float | None) -> list[Alert]:
        if food_c is not None and (self.peak_c is None or food_c > self.peak_c):
            self.peak_c = food_c
        ends = self.rest_ends_at
        if ends is not None and now >= ends:
            self.phase = Phase.DONE
            return self._fire(AlertKind.REST_DONE, now, food_c)
        return []

    # -- derived values ------------------------------------------------------------

    def next_check_at(self) -> float | None:
        """When the cook changes with no new reading: the rest ends, or the probe is lost."""
        if self.phase == Phase.RESTING:
            return self.rest_ends_at
        if (
            self.phase in ACTIVE_PHASES
            and self.last_food_at is not None
            and AlertKind.PROBE_LOST not in self.fired
        ):
            return self.last_food_at + PROBE_LOST_SECONDS
        return None

    @property
    def rest_ends_at(self) -> float | None:
        """When the rest ends."""
        if self.rest_started_at is None or self.settings is None:
            return None
        return self.rest_started_at + self.settings.rest_minutes * 60

    def eta(self, now: float) -> float | None:
        """Estimated time the target is reached, from the recent rate of rise."""
        settings = self.settings
        if settings is None or self.phase not in (Phase.COOKING, Phase.ALMOST):
            return None
        # The log is in time order, so read back from the newest sample to the window start.
        points: list[tuple[float, float]] = []
        for t, c, _ in reversed(self.history):
            if now - t > ETA_WINDOW_SECONDS:
                break
            if c is not None:
                points.append((t, c))
        points.reverse()
        if len(points) < 4 or points[-1][0] - points[0][0] < ETA_MIN_SPAN_SECONDS:
            return None
        mean_t = sum(t for t, _ in points) / len(points)
        mean_c = sum(c for _, c in points) / len(points)
        spread = sum((t - mean_t) ** 2 for t, _ in points)
        slope = sum((t - mean_t) * (c - mean_c) for t, c in points) / spread
        if slope < ETA_MIN_SLOPE_C_PER_S:
            return None
        seconds = (settings.target_c - points[-1][1]) / slope
        if seconds > ETA_MAX_SECONDS:
            return None
        return points[-1][0] + max(seconds, 0)

    def samples_since(self, since: float) -> list[tuple[float, float | None, float | None]]:
        """Logged readings from `since` on."""
        return [sample for sample in self.history if sample[0] >= since]

    # -- persistence ---------------------------------------------------------------

    def to_dict(self) -> dict[str, Any]:
        """Everything needed to resume after a restart."""
        return {
            "settings": asdict(self.settings) if self.settings else None,
            "phase": self.phase.value,
            "started_at": self.started_at,
            "ready_at": self.ready_at,
            "rest_started_at": self.rest_started_at,
            "peak_c": self.peak_c,
            "fired": sorted(self.fired),
            "ambient_reached_min": self.ambient_reached_min,
            "history": list(self.history),
        }

    @classmethod
    def from_dict(cls, probe: int, data: dict[str, Any], now: float) -> ProbeCook:
        """Restore a cook saved by `to_dict`. Raises KeyError, TypeError or ValueError
        when the saved data is damaged. Keys missing from older files take their defaults.
        """
        cook = cls(probe)
        settings = data.get("settings")
        cook.settings = CookSettings.from_dict(settings) if settings else None
        cook.phase = Phase(data.get("phase", Phase.IDLE))
        cook.started_at = _optional_float(data.get("started_at"))
        cook.ready_at = _optional_float(data.get("ready_at"))
        cook.rest_started_at = _optional_float(data.get("rest_started_at"))
        cook.peak_c = _optional_float(data.get("peak_c"))
        cook.fired = {AlertKind(kind) for kind in data.get("fired", [])}
        cook.ambient_reached_min = bool(data.get("ambient_reached_min"))
        cook.history.extend(
            (float(t), _optional_float(food_c), _optional_float(ambient_c))
            for t, food_c, ambient_c in data.get("history", [])
        )
        if cook.settings is None:
            cook.phase = Phase.IDLE
        if cook.phase != Phase.IDLE and cook.started_at is None:
            cook.started_at = now
        if cook.phase == Phase.RESTING and cook.rest_started_at is None:
            cook.rest_started_at = now
        # Time while Home Assistant was down does not count as a lost probe: the clock
        # for a lost probe starts again now.
        cook.last_food_at = now if cook.phase in ACTIVE_PHASES else None
        return cook
