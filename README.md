# Inkbird Cook

A Home Assistant integration for the **Inkbird INT-14-BW** 4-probe meat
thermometer. It talks to the station over your local Wi-Fi only (Tuya LAN
protocol 3.5). It adds cooks with food presets, alerts, time-to-done, a rest
timer, and one dashboard card for a wall tablet or a phone.

![The card on a tablet: a steak, a brisket, a resting pork tenderloin and a probe in the dock](docs/screenshots/tablet.png)

**The card:**
- A tile for each probe: food temperature on a gauge to the target, ambient
  temperature and range, probe battery, and the state of the cook ("Done in
  10 min", "Ready — take it off", "Resting 3:58"). A probe in the dock shows
  its charge.
- A tap on a tile opens the cook: a large gauge, a graph of food, ambient and
  target since the start, and the times (started, elapsed, done at, rest left,
  peak while resting).
- "Set cook" in three steps: the food (18 presets and Custom), the doneness,
  then the target, pre-alarm, rest time, ambient range and a label. A preset sets
  the target and the rest time; you can change both.
- Alerts at the top of the card, with a beep: almost at target, target
  reached, ambient too hot or too cool, probe signal lost, rest done. The target
  alert has a "Start rest" button.
- On a phone (a narrow card) the tiles and the cook view stack in one column.

**The integration:**
- Reads the food temperature (tip) and the ambient temperature (handle: the
  oven, smoker or grill) of each probe, the batteries,
  and whether each probe is in the dock.
- Runs one cook per probe. It estimates when each cook reaches its target, from
  the rate of rise over the last 10 minutes.
- Ends a cook when its probe goes back into the station's dock for 10 seconds.
  The probe must have left the dock during the cook, so you can set a cook
  before you take the probe out.
- Sends each alert to the card, to phones (Home Assistant app), to speakers
  (text-to-speech), and writes the target to the station, so the station beeps
  at the target even if Home Assistant is down.
- Logs a reading every 15 seconds for the graph. Cooks and logs survive a restart.

**Status:** early development (0.x). Expect changes between versions.

| The cook view | Set a cook |
| --- | --- |
| ![A brisket after 8 hours: gauge, graph through the stall, and the cook times](docs/screenshots/detail.png) | ![The food presets](docs/screenshots/setup-food.png) |
| **Cook settings** | **Alerts** |
| ![Target, pre-alarm, rest time, ambient range and label](docs/screenshots/setup-settings.png) | ![Target reached and almost at target alerts above the tiles](docs/screenshots/alert.png) |

| Phone | Phone, cook view |
| --- | --- |
| <img src="docs/screenshots/phone.png" alt="The card on a phone" width="300"> | <img src="docs/screenshots/phone-detail.png" alt="The cook view on a phone" width="300"> |

The screenshots come from the [simulator](sim/README.md): a real Home Assistant
with this integration and a fake station.

## Requirements

- Home Assistant 2026.10 or later
- An Inkbird INT-14-BW on the same network as Home Assistant. Home Assistant
  must reach it on TCP port 6668.
- The station's Tuya device ID and local key (see Setup)

## Setup

The local key comes from Tuya. You need it one time; after that, no cloud is used.

1. Remove the station from the Inkbird app. Pair it in **Smart Life**.
2. On [iot.tuya.com](https://iot.tuya.com), create a cloud project in the data
   center of your Smart Life account. Under **Devices → Link App Account**, scan
   the QR code with Smart Life.
3. Copy the station's **Device ID**. In **API Explorer → Device Management →
   Query Device Details**, copy its `local_key`.
4. Reserve the station's IP address in your router.
5. In Home Assistant, open **Settings → Marketplace** and add this repository
   as a custom repository (category: integration). Install **Inkbird Cook** and
   restart Home Assistant.
6. Open **Settings → Devices & services → Add integration → Inkbird Cook**.
   Enter the address, the device ID and the local key. The integration connects
   to the station and waits for temperatures before it saves.
7. In the integration's options, choose the phones, speakers and text-to-speech
   engine for alerts.

After the setup you can block the station's internet access.

## Card

Add the card to a dashboard, for example as the only card of a panel view:

```yaml
type: custom:inkbird-cook-card
alarm_sound: true
```

`alarm_sound: false` turns the beep off. A browser plays sound only after a
touch, so the card shows "Enable sound" until then.

The integration loads the card on every dashboard and keeps it in the dashboard
resources. The card talks to the integration through the
[websocket API](docs/websocket.md).

A screen that was open before the install or an update loads the new card only
after a full page load. Until then, a non-admin user sees an empty red box.
Reload the page, or send the Home Assistant app the `command_webview`
notification with the dashboard path.

## Options

Open **Settings → Devices & services → Inkbird Cook → Configure**.

| Option | What it does |
| --- | --- |
| **Phones** | Push notifications to these Home Assistant apps (`notify.mobile_app_*`). |
| **Speakers** | Speak alerts on these speakers. Needs a text-to-speech engine. |
| **Text-to-speech engine** | The engine for the speakers. |
| **Station alarm** | Write each cook's target to the station, so it beeps at the target even if Home Assistant is down. On by default. |

Phone notifications use one tag per probe, so a new alert for a probe replaces
the last one. On Android they go to the "Cook alarms" channel, which you can set
to sound as an alarm. A tap opens `/mobile-home/cook`.

## Entities

The device is "Inkbird INT-14-BW".

| Entity | |
| --- | --- |
| `sensor.inkbird_int_14_bw_probe_N_food` | Food (tip) temperature of probe N. |
| `sensor.inkbird_int_14_bw_probe_N_ambient` | Ambient (handle) temperature of probe N: the oven, smoker or grill. Installs from before 0.1.10 keep the ID `…_grill`. |
| `sensor.inkbird_int_14_bw_probe_N_cook` | The cook phase: not cooking, cooking, almost ready, ready, resting, done. |
| `sensor.inkbird_int_14_bw_probe_N_ready_at` | When the cook reaches its target (estimate). |
| `sensor.inkbird_int_14_bw_probe_N_battery` | Probe battery (diagnostic). |
| `sensor.inkbird_int_14_bw_battery` | Station battery. |

Temperature and battery sensors are unavailable while the station is not
connected. A temperature has no value (unknown) while its probe is in the dock
or has no signal.

## How the link works

- `tuya.py`: the Tuya 3.5 session. AES-GCM frames, and a session key negotiated
  with HMAC-SHA256.
- `codec.py`: the INT-14-BW data points.
- `station.py`: connects, polls every 5 seconds, sends a heartbeat, and
  reconnects. An asleep station refuses connections, so the integration tries
  again every 3 seconds and finds the station within seconds of waking.
- A station alarm that cannot be written while the station sleeps is written
  when it wakes. The integration clears only the alarms that it set.
- The station sends battery and dock state only when they change, so the
  integration saves them and restores them after a restart.

Neither `tuya.py` nor `codec.py` has Home Assistant imports. Home Assistant
already ships the `cryptography` package, so the integration has no Python
requirements. The data point layouts were learned from
[zampix1/ha-inkbird-int14](https://github.com/zampix1/ha-inkbird-int14) (MIT);
no code is copied.

`scripts/probe_station.py` connects to a station and prints what it reports,
without writing. It reads the address and keys from
`~/.config/inkbird-cook/station.json`.

## Logs

For the raw station data, turn on debug logging for
`custom_components.inkbird_cook` (**Settings → Devices & services → Inkbird
Cook → Enable debug logging**).

## Development

Integration tests (Python 3.14):

```sh
python3.14 -m venv .venv
.venv/bin/pip install -r requirements_test.txt
.venv/bin/ruff check . && .venv/bin/ruff format --check . && .venv/bin/pytest
```

Frontend (needs [Bun](https://bun.sh)):

```sh
cd frontend
bun install
bun run typecheck
bun test
bun run build   # writes custom_components/inkbird_cook/frontend/inkbird-cook-card.js
```

`frontend/sim/` is a quick preview of the card with made-up data: run
`bun run sim:build`, then open `frontend/sim/index.html`.

`bun run sim:buttons` presses every control of the card in that preview, at
tablet and phone sizes, and checks the message each one sends and what the card
shows. It fails when a control in `src/` has no check. `bun run sim:perf`
measures render cost, first render, bundle size and tap response. Both need
[agent-browser](https://github.com/vercel-labs/agent-browser).

`scripts/bench_hub.py` measures the hub: one update, one snapshot, and the time
from a station frame or a card command to the card's update.

To test everything together without a thermometer, run the
[simulator](sim/README.md): a fake station that speaks Tuya 3.5, a real Home
Assistant with this integration, and the card in a browser. Its end-to-end test
runs a whole cook (config flow, cook setup in the card, alerts on the card and
on a phone, rest, a sleeping station, the dock, a restart) in about 3 minutes:

```sh
.venv/bin/pip install -r sim/requirements.txt
.venv/bin/python sim/e2e.py
```

The built card is committed, so the repository installs without a build step.
