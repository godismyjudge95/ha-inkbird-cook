"""Cook phases, alerts and time-to-done for one probe."""

from __future__ import annotations

import pytest

from custom_components.inkbird_cook.cook import (
    AlertKind,
    CookSettings,
    Phase,
    ProbeCook,
)
from custom_components.inkbird_cook.presets import FOODS, preset_target_c

T0 = 1_800_000_000.0
STEAK = CookSettings(target_c=57.0, pre_alarm_c=3.0, rest_minutes=10)


def kinds(alerts) -> list[AlertKind]:
    return [alert.kind for alert in alerts]


def started(settings: CookSettings = STEAK, food_c: float = 20.0) -> ProbeCook:
    cook = ProbeCook(1)
    assert cook.start(settings, T0, food_c) == []
    return cook


def test_pre_alarm_then_target_fire_once() -> None:
    cook = started()
    assert kinds(cook.update(T0 + 60, 50.0, 150.0, True)) == []
    assert kinds(cook.update(T0 + 120, 54.5, 150.0, True)) == [AlertKind.PRE_ALARM]
    assert cook.phase == Phase.ALMOST
    assert kinds(cook.update(T0 + 180, 55.0, 150.0, True)) == []
    assert kinds(cook.update(T0 + 240, 57.0, 150.0, True)) == [AlertKind.TARGET]
    assert cook.phase == Phase.READY
    assert cook.ready_at == T0 + 240
    assert kinds(cook.update(T0 + 300, 58.0, 150.0, True)) == []


def test_jump_past_target_gives_only_the_target_alert() -> None:
    cook = started()
    assert kinds(cook.update(T0 + 60, 60.0, None, True)) == [AlertKind.TARGET]


def test_raising_the_target_rearms_the_alerts() -> None:
    cook = started()
    cook.update(T0 + 60, 57.5, None, True)
    assert cook.phase == Phase.READY
    cook.start(CookSettings(target_c=63.0, pre_alarm_c=3.0), T0 + 70, 57.5)
    assert cook.phase == Phase.COOKING
    assert cook.started_at == T0
    assert kinds(cook.update(T0 + 120, 60.5, None, True)) == [AlertKind.PRE_ALARM]
    assert kinds(cook.update(T0 + 180, 63.0, None, True)) == [AlertKind.TARGET]


def test_lowering_the_target_below_the_food_fires_now() -> None:
    cook = started()
    cook.update(T0 + 60, 50.0, None, True)
    alerts = cook.start(CookSettings(target_c=49.0), T0 + 70, 50.0)
    assert kinds(alerts) == [AlertKind.TARGET]


def test_ambient_high_fires_and_rearms() -> None:
    cook = started(CookSettings(target_c=90.0, ambient_max_c=135.0))
    assert kinds(cook.update(T0 + 60, 40.0, 136.0, True)) == [AlertKind.AMBIENT_HIGH]
    assert kinds(cook.update(T0 + 120, 40.0, 140.0, True)) == []
    assert kinds(cook.update(T0 + 180, 40.0, 133.0, True)) == []  # inside the re-arm band
    assert kinds(cook.update(T0 + 240, 40.0, 136.0, True)) == []
    assert kinds(cook.update(T0 + 300, 40.0, 130.0, True)) == []
    assert kinds(cook.update(T0 + 360, 40.0, 136.0, True)) == [AlertKind.AMBIENT_HIGH]


def test_ambient_low_waits_for_the_oven_or_grill_to_heat_up() -> None:
    cook = started(CookSettings(target_c=90.0, ambient_min_c=107.0))
    assert kinds(cook.update(T0 + 60, 30.0, 60.0, True)) == []
    assert kinds(cook.update(T0 + 120, 30.0, 110.0, True)) == []
    assert kinds(cook.update(T0 + 180, 30.0, 100.0, True)) == [AlertKind.AMBIENT_LOW]


def test_probe_lost_after_a_minute_without_food_readings() -> None:
    cook = started()
    cook.update(T0 + 10, 40.0, 100.0, True)
    assert kinds(cook.update(T0 + 40, 40.0, 100.0, False)) == []
    assert kinds(cook.update(T0 + 70, None, None, True)) == [AlertKind.PROBE_LOST]
    assert kinds(cook.update(T0 + 100, None, None, True)) == []
    cook.update(T0 + 130, 41.0, 100.0, True)
    assert AlertKind.PROBE_LOST not in cook.fired


def test_rest_tracks_carry_over_and_ends() -> None:
    cook = started()
    cook.update(T0 + 60, 57.0, 150.0, True)
    cook.start_rest(T0 + 100)
    assert cook.phase == Phase.RESTING
    assert cook.rest_ends_at == T0 + 100 + 600
    cook.update(T0 + 200, 59.5, 30.0, True)
    cook.update(T0 + 300, 59.0, 25.0, True)
    assert cook.peak_c == 59.5
    # A probe pulled out while resting is not an alert.
    assert kinds(cook.update(T0 + 500, None, None, False)) == []
    assert kinds(cook.update(T0 + 700, None, None, False)) == [AlertKind.REST_DONE]
    assert cook.phase == Phase.DONE


def test_start_after_done_is_a_new_cook() -> None:
    cook = started()
    cook.update(T0 + 60, 57.0, None, True)
    cook.start_rest(T0 + 61)
    cook.update(T0 + 61 + 600, 58.0, None, True)
    assert cook.phase == Phase.DONE
    cook.start(STEAK, T0 + 2000, 20.0)
    assert cook.phase == Phase.COOKING
    assert cook.started_at == T0 + 2000
    assert cook.fired == set()


def test_eta_from_a_steady_rise() -> None:
    cook = started(CookSettings(target_c=60.0))
    for minute in range(6):  # 1 °C per minute from 40 °C
        cook.update(T0 + minute * 60, 40.0 + minute, None, True)
    assert cook.eta(T0 + 300) == pytest.approx(T0 + 300 + 15 * 60)


def test_no_eta_while_stalled_or_too_early() -> None:
    cook = started(CookSettings(target_c=90.0))
    cook.update(T0, 70.0, None, True)
    cook.update(T0 + 60, 70.5, None, True)
    assert cook.eta(T0 + 60) is None  # too little data
    for minute in range(2, 8):
        cook.update(T0 + minute * 60, 70.5, None, True)
    assert cook.eta(T0 + 420) is None  # stall


def test_history_is_sampled() -> None:
    cook = started()
    for second in range(0, 60, 5):
        cook.update(T0 + second, 30.0, 100.0, True)
    assert [t - T0 for t, _, _ in cook.history] == [0, 15, 30, 45]


def test_save_and_restore() -> None:
    cook = started()
    cook.update(T0 + 60, 55.0, 150.0, True)
    restored = ProbeCook.from_dict(1, cook.to_dict(), T0 + 3500)
    assert restored.settings == cook.settings
    assert restored.phase == Phase.ALMOST
    assert restored.fired == {AlertKind.PRE_ALARM}
    assert list(restored.history) == list(cook.history)
    # No lost-probe alert just because HA was down.
    assert kinds(restored.update(T0 + 3600, 55.5, 150.0, True)) == []


def test_stop() -> None:
    cook = started()
    cook.stop()
    assert cook.phase == Phase.IDLE
    assert cook.settings is None
    assert cook.update(T0 + 60, 90.0, 300.0, True) == []


def test_presets() -> None:
    assert preset_target_c("beef_steak", "medium_rare") == pytest.approx((135 - 32) * 5 / 9)
    assert preset_target_c("beef_steak", "nope") is None
    assert preset_target_c("nope", "done") is None
    ids = [food.id for food in FOODS]
    assert len(ids) == len(set(ids))
