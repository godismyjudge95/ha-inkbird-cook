# Inkbird Cook simulator

The simulator runs the whole integration without a thermometer: a fake INT-14-BW
station, a real Home Assistant with Inkbird Cook, and the card in a browser. Use it
to try changes, to run the end-to-end test, and to make the README screenshots.

| Part | What it is |
| --- | --- |
| `station.py` | A fake station on 127.0.0.1:6668. It speaks Tuya 3.5 with the integration's own frame and key code (`tuya.py`) and data point layouts (`codec.py`). Four probes: dock, signal, food and grill temperature, battery. A control API and page on http://127.0.0.1:8125/. |
| `ha.py` | A real Home Assistant from this repository's `.venv`, in `sim/.ha/`. It onboards a user, adds Inkbird Cook through its config flow, sets the alert options, and makes the "Cook" dashboard at `/mobile-home/cook`, the path that the alerts open. |
| `sim_phone/` | A Home Assistant integration for the simulator only: `notify.mobile_app_sim_phone` records the phone alerts. |
| `scenes.py` | Saved cooks with hours of readings (the "showcase" scene), written in the integration's own storage format before Home Assistant starts. |
| `e2e.py` | The end-to-end test. |
| `browser.py` | agent-browser from Python: sign-in with tokens, taps, and reads of the card. |

The fake station acts as the real one does, as far as the integration's code and
tests say: the query answer has only the station alarms, a refresh sends only the
temperatures, and battery and dock state come only when they change. An asleep
station refuses connections.

## Setup

You need the `.venv` of this repository (Python 3.14), and agent-browser for the
test (`npm i -g agent-browser && agent-browser install`).

```sh
python3.14 -m venv .venv
.venv/bin/pip install -r sim/requirements.txt
```

`sim/requirements.txt` adds the packages of the core integrations that Home
Assistant always loads (conversation, camera, tts and others). Without them the
frontend does not start. The versions are the ones that Home Assistant itself pins.

## Run it by hand

```sh
.venv/bin/python sim/server.py --fresh                 # a new Home Assistant
.venv/bin/python sim/server.py --fresh --scene showcase
.venv/bin/python sim/server.py --unit C                # metric
```

Open http://127.0.0.1:8126/mobile-home/cook and log in as `sim` with the password
`sim-password`. The station's control page at http://127.0.0.1:8125/ takes probes
out of the dock, heats them, cuts their signal, and puts the station to sleep.
Scripts can use the same API:

```sh
curl -X POST localhost:8125/probe/1 -d '{"docked": false, "food_c": 20, "food_to_c": 60, "food_rate_c_per_min": 5, "grill_c": 120}'
curl -X POST localhost:8125/station -d '{"asleep": true}'
curl localhost:8125/state
```

Without `--fresh`, `sim/.ha/` stays between runs, with its cooks and logs.
The Home Assistant log is `sim/.ha/home-assistant.log`.

## End-to-end test

```sh
.venv/bin/python sim/e2e.py                 # about 3 minutes
.venv/bin/python sim/e2e.py --screenshots   # and the README screenshots
.venv/bin/python sim/e2e.py --headed        # watch the browser
```

The test starts a new Home Assistant and a new browser profile, and does what a
user does. It checks each step in Home Assistant (the card's websocket data, the
entities, the phone alerts, the log) and on the station (the alarms it was given):

1. Add the integration through its config flow; send alerts to a phone.
2. The card shows four probes. The dock state is unknown until the station sends it. Probe 1 leaves the dock.
3. Set a steak cook in the card: food, doneness, ambient range, rest time. The station gets the alarm.
4. The steak heats up: pre-alarm, then target, on the card and on the phone.
5. "Start rest" in the alert. The rest ends and the phone says so.
6. Ambient too hot on probe 2. Probe 3 loses its signal, and the alert comes after one minute.
7. The station sleeps and wakes. The link comes back by itself, with one new session.
8. Probe 1 goes back in the dock. After 10 seconds its cook ends and the station alarm clears.
9. Stop the cook on probe 3 in the card.
10. Restart Home Assistant. The cook on probe 2, its readings and the saved dock state stay.
11. The log has no errors from the integration.

On a failure it saves `sim/.ha/failure.png` and gives the log path.

With `--screenshots` it then restarts Home Assistant with the showcase scene and
writes `docs/screenshots/` at tablet (1280 x 800) and phone (390 x 844) sizes.

## Ports

| Port | |
| --- | --- |
| 6668 | The fake station (Tuya) |
| 8125 | The station's control API and page |
| 8126 | Home Assistant |

Stop a running `sim/server.py` before you run the test.
