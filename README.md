# Inkbird Cook

Home Assistant integration for the **Inkbird INT-14-BW** 4-probe meat thermometer. It talks to the station over your local Wi-Fi only (Tuya LAN protocol 3.5). It adds cooks with food presets, alerts, time-to-done, a rest timer, and a dashboard card.

## What it does

- Reads the food and grill (ambient) temperature of each probe, the batteries, and whether each probe is in the dock.
- Runs one cook per probe: target from a food and doneness preset (or your own), pre-alarm, grill range, and rest timer.
- Ends a cook when its probe goes back into the station's dock for 10 seconds. The probe must have left the dock during the cook, so you can set a cook before you take the probe out.
- Estimates when each cook reaches its target, from the rate of rise over the last 10 minutes.
- Sends alerts to the card (banner and beeps), to phones (Home Assistant app), to speakers (text-to-speech), and writes the target to the station so it beeps by itself.
- Logs a reading every 15 seconds for the graph. Cooks and logs survive a restart.

## Entities

Per probe: food temperature, grill temperature, cook phase, ready-at time, and battery. The station has a battery sensor.

## Setup

The local key comes from Tuya. You need it one time; after that, no cloud is used.

1. Remove the station from the Inkbird app. Pair it in **Smart Life**.
2. On [iot.tuya.com](https://iot.tuya.com), create a cloud project in the data center of your Smart Life account. Under **Devices → Link App Account**, scan the QR code with Smart Life.
3. Copy the station's **Device ID**. In **API Explorer → Device Management → Query Device Details**, copy its `local_key`.
4. Reserve the station's IP address in your router.
5. Install this repository with HACS (Marketplace), restart, and add **Inkbird Cook** in Settings → Devices & services.
6. In the integration's options, choose the phones, speakers and text-to-speech engine for alerts.

After the setup you can block the station's internet access. Home Assistant must reach it on TCP port 6668.

## Card

```yaml
type: custom:inkbird-cook-card
alarm_sound: true
```

The integration loads the card on every dashboard. The card talks to the integration through the [websocket API](docs/websocket.md).

A screen that was open before the install or an update loads the new card only after a full page load. Until then, a non-admin user sees an empty red box. Reload the page, or send the Home Assistant app the `command_webview` notification with the dashboard path.

## Protocol

- `tuya.py`: the Tuya 3.5 session. AES-GCM frames, and a session key negotiated with HMAC-SHA256.
- `codec.py`: the INT-14-BW data points.

Neither has Home Assistant imports. Home Assistant already ships the `cryptography` package, so the integration has no Python requirements. The data point layouts were learned from [zampix1/ha-inkbird-int14](https://github.com/zampix1/ha-inkbird-int14) (MIT); no code is copied.

`scripts/probe_station.py` connects to a station and prints what it reports, without writing. It reads the address and keys from `~/.config/inkbird-cook/station.json`.

## Development

```bash
python3.14 -m venv .venv && .venv/bin/pip install -r requirements_test.txt
.venv/bin/ruff check . && .venv/bin/ruff format --check . && .venv/bin/pytest
cd frontend && bun install && bun run typecheck && bun test && bun run build
```
