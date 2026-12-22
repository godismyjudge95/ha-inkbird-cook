"""Connect to the station and print what it reports. Read-only: it writes nothing.

Usage: .venv/bin/python scripts/probe_station.py [seconds]

Reads host, device_id and local_key from ~/.config/inkbird-cook/station.json.
It never prints the local key.
"""

from __future__ import annotations

import asyncio
import json
from pathlib import Path
import sys
import time

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from custom_components.inkbird_cook import codec
from custom_components.inkbird_cook.tuya import TuyaClient

CONFIG = Path.home() / ".config" / "inkbird-cook" / "station.json"


def show(dps: dict) -> None:
    stamp = time.strftime("%H:%M:%S")
    for dp, value in sorted(dps.items(), key=lambda item: int(item[0])):
        decoded = None
        if dp == codec.DP_TEMPERATURES:
            decoded = codec.parse_temperatures(value)
        elif dp == codec.DP_BATTERY:
            decoded = codec.parse_batteries(value)
        elif dp == codec.DP_STATE:
            decoded = codec.parse_state(value)
        elif dp in {codec.target_dp(p) for p in range(1, 5)}:
            decoded = codec.parse_target(value)
        print(f"{stamp} DP{dp} = {value!r}")
        if decoded is not None:
            print(f"         -> {decoded}")


async def main(seconds: float) -> None:
    config = json.loads(CONFIG.read_text())
    client = TuyaClient(config["host"], config["device_id"], config["local_key"])
    await client.connect()
    print("Session key negotiated.")
    reader = asyncio.create_task(client.read_forever(show))
    await client.query()
    end = time.monotonic() + seconds
    while time.monotonic() < end and not reader.done():
        await asyncio.sleep(5)
        await client.refresh(codec.POLLED_DPS)
    if reader.done():
        reader.result()
    reader.cancel()
    await client.close()


if __name__ == "__main__":
    asyncio.run(main(float(sys.argv[1]) if len(sys.argv) > 1 else 30))
