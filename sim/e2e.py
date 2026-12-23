"""The whole integration, end to end: fake station, real Home Assistant, the card in a browser.

Run:  .venv/bin/python sim/e2e.py                 (about 5 minutes)
      .venv/bin/python sim/e2e.py --screenshots   (also writes docs/screenshots/)
      .venv/bin/python sim/e2e.py --headed        (watch the browser)

A new Home Assistant goes through what a user does, and each step is checked in
Home Assistant (the card's websocket data, entities, phone messages, the log) and on
the station (the alarms it was given):

 1. Add the integration through its config flow, set alerts to a phone.
 2. The card shows four probes. Probe 1 leaves the dock.
 3. Set a steak cook in the card (food, doneness, ambient range, rest time).
    The station gets the alarm.
 4. The steak heats up: pre-alarm, then target, on the card and on the phone.
 5. "Start rest" in the alert; the rest ends and the phone says so.
 6. Ambient too hot on probe 2, and a lost probe signal on probe 3.
 7. The station sleeps and wakes; the link comes back by itself.
 8. Probe 1 goes back in the dock: its cook ends and the station alarm clears.
 9. Stop the cook on probe 3 in the card.
10. Restart Home Assistant: the cook on probe 2, its readings and the dock state stay.
11. No errors from the integration in the Home Assistant log.

With --screenshots it then restarts Home Assistant with the "showcase" scene
(hours of saved readings) and takes the README screenshots.
"""

from __future__ import annotations

import argparse
import asyncio
from collections.abc import Callable
import json
import logging
from pathlib import Path
import sys
import time
from typing import Any

from browser import Browser
from ha import DASHBOARD, VIEW, SimHomeAssistant
from scenes import SCENES, f
from station import DEVICE_ID, LOCAL_KEY, FakeStation, start_control

from custom_components.inkbird_cook import codec

ROOT = Path(__file__).resolve().parent.parent
SCREENSHOTS = ROOT / "docs" / "screenshots"
FAILURE_SHOT = Path(__file__).parent / ".ha" / "failure.png"

# The card drops a second tap on a new button sooner than this after the last one
# (frontend/src/tap-guard.ts): a person reads the screen before the next tap.
TAP_GAP = 0.45

TABLET = (1280, 800)
PHONE = (390, 844)


class Check(AssertionError):
    """A step did not get the result it expects."""


class Run:
    """The station, Home Assistant, the browser, and what Home Assistant reports."""

    def __init__(self, headed: bool) -> None:
        self.station = FakeStation()
        self.ha = SimHomeAssistant()
        self.browser = Browser(headed=headed)
        self.snapshot: dict[str, Any] = {}
        self.phone: list[dict[str, Any]] = []
        self._ws_context: Any = None
        self.ws: Any = None
        self._started = time.monotonic()
        self._last_tap = 0.0

    # -- helpers -------------------------------------------------------------------

    def say(self, text: str) -> None:
        print(f"[{time.monotonic() - self._started:6.1f}s] {text}", flush=True)

    async def ui(self, method: Callable[..., Any], *args: Any) -> Any:
        """A browser call, off the event loop, so the station keeps answering."""
        return await asyncio.to_thread(method, *args)

    async def wait(self, check: Callable[[], Any], what: str, timeout: float = 30) -> Any:
        deadline = time.monotonic() + timeout
        while time.monotonic() < deadline:
            if value := check():
                return value
            await asyncio.sleep(0.25)
        raise Check(f"Timed out after {timeout:.0f} s: {what}")

    async def wait_ui(self, script: str, what: str, timeout: float = 30) -> Any:
        return await self.ui(self.browser.wait_for, script, timeout, what)

    def probe(self, number: int) -> dict[str, Any]:
        return self.snapshot["probes"][number - 1]

    def alerts(self, probe: int | None = None, kind: str | None = None) -> list[dict[str, Any]]:
        return [
            a
            for a in self.snapshot.get("alerts", [])
            if (probe is None or a["probe"] == probe) and (kind is None or a["kind"] == kind)
        ]

    def phone_says(self, text: str) -> bool:
        return any(text in m["message"] for m in self.phone)

    def station_target(self, probe: int) -> codec.Target | None:
        return codec.parse_target(self.station.targets[codec.target_dp(probe)])

    async def card_has(self, text: str, timeout: float = 20) -> None:
        # Without spaces: the card puts numbers and units in separate text nodes.
        bare = json.dumps("".join(text.split()))
        await self.wait_ui(
            f"return cardText().replace(/\\s+/g, '').includes({bare});",
            f"the card shows {text!r}",
            timeout,
        )

    async def tap(self, selector: str, text: str | None = None, nth: int = 0) -> None:
        if (wait := self._last_tap + TAP_GAP - time.monotonic()) > 0:
            await asyncio.sleep(wait)
        await self.ui(self.browser.click_card, selector, text, nth)
        self._last_tap = time.monotonic()

    # -- Home Assistant ------------------------------------------------------------

    async def start_ha(self) -> None:
        await self.ha.start()
        await self.ha.sign_in()
        await self.ha.setup(self.station.host, DEVICE_ID, LOCAL_KEY)
        self._ws_context = self.ha.websocket()
        self.ws = await self._ws_context.__aenter__()
        self.snapshot = {}
        await self.ws.subscribe({"type": "inkbird_cook/subscribe"}, self._on_snapshot)
        await self.ws.subscribe(
            {"type": "subscribe_events", "event_type": "sim_phone_notified"},
            lambda event: self.phone.append(event["data"]),
        )
        await self.wait(lambda: self.snapshot, "the first snapshot")

    def _on_snapshot(self, snapshot: dict[str, Any]) -> None:
        self.snapshot = snapshot

    async def stop_ha(self) -> None:
        if self._ws_context:
            await self._ws_context.__aexit__(None, None, None)
            self._ws_context = None
        await self.ha.stop()

    async def open_card(self, size: tuple[int, int] = TABLET) -> None:
        b = self.browser
        await self.ui(b.viewport, *size)
        await self.ui(b.sign_in, self.ha.url, self.ha.frontend_tokens())
        await self.ui(b.theme, True)
        await self.ui(b.open, f"{self.ha.url}/{DASHBOARD}/{VIEW}")
        await self.wait_ui(
            "return card() && card().shadowRoot.querySelectorAll('.tile').length === 4;",
            "four probe tiles",
            60,
        )

    # -- the steps -----------------------------------------------------------------

    async def add_integration(self) -> None:
        self.say("1. Add the integration through its config flow")
        await self.start_ha()
        if not self.snapshot["connected"]:
            await self.wait(lambda: self.snapshot["connected"], "the station link")
        # One session for the config flow's test, one for the entry, one after the
        # options change reloads the entry.
        if self.station.sessions_opened < 3:
            raise Check(f"Expected 3 station sessions, got {self.station.sessions_opened}")
        states = await self.ha.states()
        expected = {"sensor.inkbird_int_14_bw_battery"} | {
            f"sensor.inkbird_int_14_bw_probe_{n}_{kind}"
            for n in range(1, 5)
            for kind in ("food", "ambient", "cook", "ready_at", "battery")
        }
        if missing := expected - set(states):
            raise Check(f"Entities missing: {sorted(missing)}")

    async def card_and_dock(self) -> None:
        self.say("2. The card shows four probes; probe 1 leaves the dock")
        await self.open_card()
        # The station has not reported dock state yet, so probes count as in use.
        if self.probe(1)["charging"]:
            raise Check("Dock state should be unknown before the station reports it")
        self.station.control_probe(1, {"docked": False, "food_c": 6, "grill_c": f(250)})
        self.station.control_probe(2, {"battery": 63})
        await self.wait(
            lambda: not self.probe(1)["charging"] and self.probe(2)["charging"],
            "the station's dock state",
        )
        await self.wait(lambda: (self.probe(1)["food_c"] or 0) < 7, "probe 1 food reading")
        await self.card_has("In dock")
        await self.card_has("63%")

    async def set_cook_in_card(self) -> None:
        self.say("3. Set a steak cook in the card")
        await self.tap(".tile .set", nth=0)
        await self.tap("button.food", "Steak")
        await self.tap("button.doneness", "Medium rare")
        await self.tap(".chip", "On")  # ambient range, 225-275 °F by default
        for _ in range(9):  # rest 10 -> 1 minute
            await self.tap('button[aria-label="Lower rest minutes"]')
        await self.card_has("1 min")
        await self.tap("button.go")
        await self.wait(lambda: self.probe(1)["phase"] == "cooking", "probe 1 cooking")
        settings = self.probe(1)["settings"]
        expected = {"food": "beef_steak", "doneness": "medium_rare", "rest_minutes": 1}
        if {k: settings[k] for k in expected} != expected:
            raise Check(f"Cook settings: {settings}")
        if (
            abs(settings["ambient_min_c"] - f(225)) > 0.05
            or abs(settings["ambient_max_c"] - f(275)) > 0.05
        ):
            raise Check(f"Grill range: {settings}")
        target = await self.wait(
            lambda: self.station_target(1).high_c, "the station alarm of probe 1"
        )
        if abs(target - f(135)) > 0.1:
            raise Check(f"Station alarm {target} °C, expected {f(135):.1f}")
        await self.card_has("Target 135°")

    async def heat_steak(self) -> None:
        self.say("4. The steak heats up: pre-alarm, then target")
        self.station.control_probe(
            1, {"food_c": f(125), "food_to_c": f(140), "food_rate_c_per_min": 9}
        )
        await self.wait(lambda: self.alerts(1, "pre_alarm"), "the pre-alarm", 40)
        await self.wait(
            lambda: self.phone_says("Steak is almost ready"), "the pre-alarm on the phone"
        )
        await self.card_has("Almost at target")
        await self.wait(lambda: self.alerts(1, "target"), "the target alert", 60)
        await self.wait(lambda: self.phone_says("Steak is ready"), "the target alert on the phone")
        await self.card_has("Target reached")
        if self.probe(1)["phase"] != "ready":
            raise Check(f"Phase {self.probe(1)['phase']}, expected ready")
        message = next(m for m in self.phone if "Steak is ready" in m["message"])
        if (
            message["data"]["tag"] != "inkbird_cook_probe_1"
            or message["data"]["url"] != "/mobile-home/cook"
        ):
            raise Check(f"Phone message data: {message['data']}")

    async def rest(self) -> None:
        self.say("5. Start rest from the alert; the rest ends after 1 minute")
        self.station.control_probe(1, {"food_to_c": f(138), "food_rate_c_per_min": 0.5})
        await self.tap(".alert button.primary", "Start rest")
        await self.wait(lambda: self.probe(1)["phase"] == "resting", "probe 1 resting")
        await self.card_has("Resting")

    async def grill_and_signal(self) -> None:
        self.say("6. Ambient too hot on probe 2; probe 3 loses its signal")
        for number in (2, 3):
            self.station.control_probe(number, {"docked": False, "food_c": 30, "grill_c": 115})
        await self.wait(lambda: not self.probe(3)["charging"], "probes 2 and 3 out of the dock")
        await self.ws.call(
            {
                "type": "inkbird_cook/start_cook",
                "probe": 2,
                "target_c": 90,
                "label": "Pork butt",
                "ambient_min_c": 105,
                "ambient_max_c": 125,
            }
        )
        await self.ws.call({"type": "inkbird_cook/start_cook", "probe": 3, "target_c": 74})
        self.station.control_probe(2, {"grill_c": 140})
        await self.wait(lambda: self.alerts(2, "ambient_high"), "grill too hot on probe 2", 30)
        await self.wait(
            lambda: self.phone_says("Ambient too hot at probe 2"), "grill alert on the phone"
        )
        self.station.control_probe(3, {"signal": False})
        lost_from = time.monotonic()
        # The rest of probe 1 ends meanwhile.
        await self.wait(lambda: self.probe(1)["phase"] == "done", "the end of the rest", 90)
        await self.wait(lambda: self.phone_says("Steak has rested"), "rest done on the phone")
        await self.wait(lambda: self.alerts(3, "probe_lost"), "probe 3 signal lost", 90)
        if time.monotonic() - lost_from < 55:
            raise Check("The probe lost alert came before a minute without readings")
        await self.card_has("Probe signal lost")

    async def sleep_and_wake(self) -> None:
        self.say("7. The station sleeps and wakes")
        opened = self.station.sessions_opened
        await self.station.set_asleep(True)
        await self.wait(lambda: not self.snapshot["connected"], "the link to drop")
        await self.card_has("Station asleep")
        await asyncio.sleep(8)
        await self.station.set_asleep(False)
        woke = time.monotonic()
        await self.wait(lambda: self.snapshot["connected"], "the link to come back", 40)
        self.say(f"   link back {time.monotonic() - woke:.1f} s after the wake")
        if self.station.sessions_opened != opened + 1:
            raise Check("Expected exactly one new session after the wake")
        await self.wait(lambda: self.probe(2)["food_c"] is not None, "readings after the wake")

    async def dock_ends_cook(self) -> None:
        self.say("8. Probe 1 goes back in the dock: its cook ends")
        self.station.control_probe(1, {"docked": True})
        docked = time.monotonic()
        await self.wait(lambda: self.probe(1)["phase"] == "idle", "the end of the cook", 40)
        if time.monotonic() - docked < 9:
            raise Check("The cook ended before 10 s in the dock")
        await self.wait(lambda: self.station_target(1).high_c is None, "the station alarm to clear")
        await self.wait(lambda: not self.alerts(1), "probe 1 alerts to go")

    async def stop_in_card(self) -> None:
        self.say("9. Stop the cook on probe 3 in the card")
        self.station.control_probe(3, {"signal": True})
        await self.tap(".tile", None, 2)
        await self.tap(".pill", "Stop cook")
        await self.card_has("Stop this cook?")
        await self.tap(".pill.danger", "Stop cook")
        await self.wait(lambda: self.probe(3)["phase"] == "idle", "probe 3 idle")
        await self.wait(lambda: not self.alerts(3), "probe 3 alerts to go")
        await self.tap('button[aria-label="Back"]')

    async def restart(self) -> None:
        self.say("10. Restart Home Assistant")
        before = await self.ws.call({"type": "inkbird_cook/history", "probe": 2})
        await self.stop_ha()
        saved = self.ha.read_store()
        if not saved or saved["probes"]["2"]["settings"]["label"] != "Pork butt":
            raise Check(f"The cook on probe 2 was not saved: {saved and saved['probes']['2']}")
        # Probe 4 stays in the dock and the station reports nothing until a change,
        # so its dock state after the restart can only come from the saved state.
        await self.start_ha()
        if not self.probe(4)["charging"]:
            raise Check("The saved dock state of probe 4 was not restored")
        probe = self.probe(2)
        if probe["phase"] not in ("cooking", "almost") or probe["settings"]["ambient_max_c"] != 125:
            raise Check(f"Probe 2 after the restart: {probe}")
        history = await self.ws.call({"type": "inkbird_cook/history", "probe": 2})
        # The last minute of readings may not be saved yet: the store saves at most once a minute.
        if len(history["samples"]) < min(4, len(before["samples"])):
            raise Check(
                f"Probe 2 readings: {len(before['samples'])} before the restart, "
                f"{len(history['samples'])} after"
            )

    def check_log(self) -> None:
        self.say("11. The Home Assistant log has no integration errors")
        bad = [
            line
            for line in self.ha.log_lines()
            if " ERROR " in line or " CRITICAL " in line or "Traceback" in line
        ]
        if bad:
            raise Check("Integration errors in the log:\n" + "\n".join(bad))

    # -- screenshots ---------------------------------------------------------------

    async def screenshots(self) -> None:
        self.say("Screenshots with the showcase scene")
        await self.stop_ha()
        data, probes = SCENES["showcase"](time.time())
        self.ha.write_store(data)
        for number, settings in probes.items():
            self.station.control_probe(number, {"signal": True, **settings})
        await self.start_ha()
        b = self.browser
        shot = lambda name: self.ui(b.screenshot, SCREENSHOTS / name)  # noqa: E731

        await self.open_card(TABLET)
        await self.card_has("Done in")
        await asyncio.sleep(1)
        await shot("tablet.png")

        await self.ui(b.click_card, ".tile", None, 1)
        await self.card_has("Elapsed")
        await asyncio.sleep(1.5)
        await shot("detail.png")
        await self.tap('button[aria-label="Back"]')

        # Probe 4 comes out of the dock for the next cook.
        self.station.control_probe(4, {"docked": False})
        await self.tap(".tile .set", nth=0)
        await self.card_has("Choose food")
        await asyncio.sleep(0.5)
        await shot("setup-food.png")
        await self.tap("button.food", "Brisket")
        await self.tap("button.doneness", "Probe tender")
        await self.tap(".chip", "On")
        await asyncio.sleep(0.5)
        await shot("setup-settings.png")
        await self.tap('button[aria-label="Close"]')

        # The steak reaches its target.
        self.station.control_probe(
            1, {"food_c": f(129), "food_to_c": f(140), "food_rate_c_per_min": 6}
        )
        await self.wait(lambda: self.alerts(1, "target"), "the steak's target alert", 90)
        await self.card_has("Target reached")
        await asyncio.sleep(1)
        await shot("alert.png")
        await self.ws.call({"type": "inkbird_cook/dismiss_alert"})

        await self.open_card(PHONE)
        await self.card_has("Done in")
        await asyncio.sleep(1)
        await shot("phone.png")
        await self.ui(b.click_card, ".tile", None, 1)
        await asyncio.sleep(1.5)
        await shot("phone-detail.png")
        self.say(f"   written to {SCREENSHOTS.relative_to(ROOT)}/")


async def main(args: argparse.Namespace) -> int:
    run = Run(headed=args.headed)
    await run.station.start()
    control = await start_control(run.station)
    run.ha.prepare(fresh=True)
    try:
        await run.add_integration()
        await run.card_and_dock()
        await run.set_cook_in_card()
        await run.heat_steak()
        await run.rest()
        await run.grill_and_signal()
        await run.sleep_and_wake()
        await run.dock_ends_cook()
        await run.stop_in_card()
        await run.restart()
        run.check_log()
        if args.screenshots:
            await run.screenshots()
        run.say("PASSED")
        return 0
    except (Check, TimeoutError) as err:
        run.say(f"FAILED: {err}")
        await asyncio.to_thread(run.browser.screenshot, FAILURE_SHOT)
        print(f"Screenshot: {FAILURE_SHOT}\nLog: {run.ha.log_path}", file=sys.stderr)
        return 1
    finally:
        await run.stop_ha()
        await control.cleanup()
        await run.station.stop()
        await asyncio.to_thread(run.browser.close)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(
        description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter
    )
    parser.add_argument("--screenshots", action="store_true", help="also write docs/screenshots/")
    parser.add_argument("--headed", action="store_true", help="show the browser")
    logging.basicConfig(level=logging.WARNING, format="%(asctime)s %(name)s %(message)s")
    sys.exit(asyncio.run(main(parser.parse_args())))
