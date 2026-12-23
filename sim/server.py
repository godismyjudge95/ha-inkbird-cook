"""Run the simulator: the fake station and a real Home Assistant with Inkbird Cook.

Run:   .venv/bin/python sim/server.py              (keeps sim/.ha between runs)
       .venv/bin/python sim/server.py --fresh      (a new Home Assistant)
       .venv/bin/python sim/server.py --scene showcase
Open:  http://127.0.0.1:8126/mobile-home/cook       (user sim, password sim-password)
       http://127.0.0.1:8125/                       (the station's control page)
"""

from __future__ import annotations

import argparse
import asyncio
import contextlib
import logging
import signal
import time

from ha import DASHBOARD, PASSWORD, USERNAME, VIEW, SimHomeAssistant
from scenes import SCENES
from station import DEVICE_ID, LOCAL_KEY, FakeStation, start_control


async def run(args: argparse.Namespace) -> None:
    # A plain SIGTERM would leave Home Assistant running.
    task = asyncio.current_task()
    assert task
    asyncio.get_running_loop().add_signal_handler(signal.SIGTERM, task.cancel)
    station = FakeStation()
    await station.start()
    control = await start_control(station)
    ha = SimHomeAssistant()
    ha.prepare(fresh=args.fresh, unit_system="metric" if args.unit == "C" else "us_customary")
    if args.scene:
        data, probes = SCENES[args.scene](time.time())
        ha.write_store(data)
        # Before Home Assistant connects, so the restored cooks get their own readings.
        for number, settings in probes.items():
            station.control_probe(number, settings)
    try:
        await ha.start()
        await ha.sign_in()
        await ha.setup(station.host, DEVICE_ID, LOCAL_KEY)
        print(
            f"\nHome Assistant: {ha.url}/{DASHBOARD}/{VIEW}  (user {USERNAME}, password {PASSWORD})"
        )
        print("Station control: http://127.0.0.1:8125/")
        print(f"Logs: {ha.log_path}\nCtrl-C stops both.\n")
        await asyncio.Event().wait()
    finally:
        await ha.stop()
        await control.cleanup()
        await station.stop()


def main() -> None:
    parser = argparse.ArgumentParser(
        description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter
    )
    parser.add_argument("--fresh", action="store_true", help="start from an empty Home Assistant")
    parser.add_argument(
        "--scene", choices=sorted(SCENES), help="write these saved cooks before the start"
    )
    parser.add_argument(
        "--unit", choices=["F", "C"], default="F", help="Home Assistant's unit system"
    )
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(name)s %(message)s")
    with contextlib.suppress(KeyboardInterrupt, asyncio.CancelledError):
        asyncio.run(run(parser.parse_args()))


if __name__ == "__main__":
    main()
