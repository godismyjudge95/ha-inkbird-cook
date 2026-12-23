"""Saved cooks with hours of readings, for screenshots and the restore path.

A cook takes hours, so the simulator cannot wait for one. A scene writes the cooks
as Home Assistant saves them (`ProbeCook.to_dict`, through the integration's own
code) while Home Assistant is stopped, and gives the station settings that continue
each cook. Home Assistant then restores the cooks as after a restart.
"""

from __future__ import annotations

from collections.abc import Callable
import math
from pathlib import Path
import sys
from typing import Any

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from custom_components.inkbird_cook.cook import (
    SAMPLE_SECONDS,
    AlertKind,
    CookSettings,
    Phase,
    ProbeCook,
)
from custom_components.inkbird_cook.presets import preset_target_c


def f(fahrenheit: float) -> float:
    return (fahrenheit - 32) * 5 / 9


def _history(
    now: float, minutes: float, food: Callable[[float], float], grill: Callable[[float], float]
) -> list[tuple[float, float, float]]:
    """Readings every 15 s for the last `minutes`. The callables take 0..1 of the span."""
    n = int(minutes * 60 / SAMPLE_SECONDS)
    out = []
    for i in range(n + 1):
        k = i / n
        t = now - (n - i) * SAMPLE_SECONDS
        noise = math.sin(i / 3) * 0.04
        wobble = 1.5 * math.sin(i / 9) + 0.6 * math.sin(i / 2.3)
        out.append((t, round(food(k) + noise, 2), round(grill(k) + wobble, 2)))
    return out


def _cook(
    probe: int, settings: CookSettings, history: list[tuple[float, float, float]]
) -> ProbeCook:
    cook = ProbeCook(probe, settings=settings, phase=Phase.COOKING, started_at=history[0][0])
    cook.history.extend(history)
    cook.ambient_reached_min = True
    return cook


def showcase(now: float) -> tuple[dict[str, Any], dict[int, dict[str, Any]]]:
    """A Saturday cook: a steak close to medium rare, a long brisket, a resting tenderloin.

    Returns the saved data and the station settings for each probe.
    """
    # Probe 1: a steak in a 250 °F grill, 38 minutes in, rising about 0.5 °C a minute.
    steak_now = f(124)
    steak = _cook(
        1,
        CookSettings(
            target_c=preset_target_c("beef_steak", "medium_rare") or f(135),
            food="beef_steak",
            doneness="medium_rare",
            label="Ribeye",
            pre_alarm_c=f(37) - f(32),
            ambient_min_c=f(225),
            ambient_max_c=f(275),
            rest_minutes=10,
        ),
        _history(
            now,
            38,
            lambda k: f(40) + (steak_now - f(40)) * (1 - math.exp(-1.6 * k)) / (1 - math.exp(-1.6)),
            lambda k: f(250) - (f(250) - f(90)) * math.exp(-12 * k),
        ),
    )

    # Probe 2: a brisket, 8 h in, through the stall, in a 225 °F smoker.
    def brisket(k: float) -> float:
        if k < 0.45:
            return f(38) + (f(160) - f(38)) * (1 - math.exp(-4 * k / 0.45)) / (1 - math.exp(-4))
        if k < 0.7:
            return f(160) + (f(166) - f(160)) * (k - 0.45) / 0.25
        return f(166) + (f(196) - f(166)) * (k - 0.7) / 0.3

    brisket_cook = _cook(
        2,
        CookSettings(
            target_c=preset_target_c("beef_brisket", "tender") or f(203),
            food="beef_brisket",
            doneness="tender",
            label="Brisket",
            pre_alarm_c=f(37) - f(32),
            ambient_min_c=f(215),
            ambient_max_c=f(250),
            rest_minutes=60,
        ),
        _history(now, 8 * 60, brisket, lambda k: f(225) - (f(225) - f(80)) * math.exp(-20 * k)),
    )

    # Probe 3: a pork tenderloin that came off at 145 °F six minutes ago and rests.
    def tenderloin(k: float) -> float:
        cook_k = 0.8
        if k < cook_k:
            return f(42) + (f(146) - f(42)) * (1 - math.exp(-2 * k / cook_k)) / (1 - math.exp(-2))
        return f(146) + 3 * math.sin((k - cook_k) / (1 - cook_k) * 1.4)

    def tenderloin_grill(k: float) -> float:
        return f(350) - (f(350) - f(85)) * math.exp(-15 * k) if k < 0.8 else f(85)

    pork = _cook(
        3,
        CookSettings(
            target_c=preset_target_c("pork_tenderloin", "done") or f(145),
            food="pork_tenderloin",
            doneness="done",
            pre_alarm_c=f(37) - f(32),
            rest_minutes=10,
        ),
        _history(now, 30, tenderloin, tenderloin_grill),
    )
    pork.phase = Phase.RESTING
    pork.ready_at = now - 7 * 60
    pork.rest_started_at = now - 6 * 60
    pork.peak_c = f(148.6)
    pork.fired = {AlertKind.PRE_ALARM, AlertKind.TARGET}

    data = {
        "probes": {
            "1": steak.to_dict(),
            "2": brisket_cook.to_dict(),
            "3": pork.to_dict(),
            "4": ProbeCook(4).to_dict(),
        },
        "station_dps": {},
    }
    station = {
        1: {
            "docked": False,
            "food_c": steak_now,
            "food_to_c": f(150),
            "food_rate_c_per_min": 0.5,
            "grill_c": f(250),
            "battery": 86,
        },
        2: {
            "docked": False,
            "food_c": f(196),
            "food_to_c": f(205),
            "food_rate_c_per_min": 0.06,
            "grill_c": f(225),
            "battery": 54,
        },
        3: {
            "docked": False,
            "food_c": f(148.4),
            "food_to_c": f(147),
            "food_rate_c_per_min": 0.1,
            "grill_c": f(85),
            "battery": 71,
        },
        4: {"docked": True, "battery": 100},
    }
    return data, station


SCENES = {"showcase": showcase}
