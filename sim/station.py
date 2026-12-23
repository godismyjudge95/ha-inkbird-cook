"""A fake Inkbird INT-14-BW station: Tuya 3.5 on TCP, four probes, and a control API.

The fake speaks the same protocol as the real station, with the frame and key code of
the integration (`tuya.py`) and the data point layouts of `codec.py`, so the whole
link (session key, polling, writes, reconnects) runs as it does at home.

It acts as the real station does, as far as the integration's code and tests say:
- The query answer has the station alarms (DP122-125), not the temperatures.
- A refresh of DP103, DP109 and DP131 sends only the temperatures (DP109).
- Battery (DP103) and dock state (DP131) come only when they change.
- A write of a station alarm comes back as a status message with the new value.
- An asleep station does not accept connections.

Each probe has a food and a grill temperature. The food moves toward `food_to_c` at
`food_rate_c_per_min`; the grill wobbles a little around `grill_c`. A probe in the
dock reads room temperature and charges.

Control API (JSON), default http://127.0.0.1:8125:
  GET  /state                        everything, with the alarms the station holds
  POST /probe/<n>  {docked, signal, food_c, food_to_c, food_rate_c_per_min, grill_c, battery}
  POST /station    {asleep, battery}
  GET  /                             a small control page

Run alone:  .venv/bin/python sim/station.py
"""

from __future__ import annotations

import asyncio
from dataclasses import asdict, dataclass, field
import json
import logging
import math
import os
from pathlib import Path
import sys
import time
from typing import Any

from aiohttp import web
from cryptography.exceptions import InvalidTag
from cryptography.hazmat.primitives.ciphers.aead import AESGCM

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from custom_components.inkbird_cook import codec  # noqa: E402
from custom_components.inkbird_cook.tuya import (  # noqa: E402
    HEADER,
    VERSION_HEADER,
    Command,
    encode_frame,
    nonce_hmac,
    session_key,
)

LOG = logging.getLogger("sim.station")
STATIC = Path(__file__).parent / "static"

DEVICE_ID = "simstation0000000001"
LOCAL_KEY = "simlocalkey12345"
TUYA_PORT = 6668
CONTROL_PORT = 8125
ROOM_C = 21.0
STATION_C = 24.0
# How often the probe model moves on.
STEP_SECONDS = 1.0
# The second byte of each probe in DP131, and the bytes after the four probes, as a
# real station sends them (tests/test_codec.py).
STATE_SECOND_BYTE = 0x10
STATE_TAIL = b"\x04\x00\x00"


@dataclass
class Probe:
    """One probe of the fake station."""

    number: int
    docked: bool = True
    # False: out of the dock but out of range (or the battery is flat).
    signal: bool = True
    food_c: float = ROOM_C
    food_to_c: float = ROOM_C
    food_rate_c_per_min: float = 0.0
    grill_c: float = ROOM_C
    battery: int = 100
    # The phase of the grill's wobble, so each probe moves on its own.
    _wobble: float = field(default=0.0, repr=False)

    def step(self, seconds: float) -> None:
        if self.docked:
            self.food_c = self.food_to_c = ROOM_C
            return
        gap = self.food_to_c - self.food_c
        move = self.food_rate_c_per_min * seconds / 60
        self.food_c = self.food_to_c if abs(gap) <= move else self.food_c + math.copysign(move, gap)
        self._wobble += seconds

    def reading(self) -> tuple[float | None, float | None]:
        """Food and grill °C as the station reports them; None is no reading."""
        if self.docked:
            return ROOM_C, ROOM_C - 1
        if not self.signal:
            return None, None
        grill = self.grill_c
        if grill > ROOM_C + 5:
            grill += 1.5 * math.sin(self._wobble / 40 + self.number) + 0.5 * math.sin(
                self._wobble / 7
            )
        return self.food_c, grill

    def public(self) -> dict[str, Any]:
        data = asdict(self)
        del data["_wobble"]
        food, grill = self.reading()
        data["reading"] = {"food_c": food, "grill_c": grill}
        return data


def _tenths(celsius: float | None) -> bytes:
    value = 32767 if celsius is None else round(celsius * 10)
    return value.to_bytes(2, "little", signed=True)


class FakeStation:
    """The station: probe model, Tuya sessions and the alarms it was given."""

    def __init__(self, host: str = "127.0.0.1", port: int = TUYA_PORT) -> None:
        self.host = host
        self.port = port
        self.key = LOCAL_KEY.encode()
        self.probes = [Probe(n) for n in range(1, codec.PROBE_COUNT + 1)]
        self.battery = 97
        self.asleep = False
        # Raw values of DP122-125, as written by the integration.
        self.targets: dict[str, str] = {
            codec.target_dp(n): codec.encode_target(codec.Target(None, None))
            for n in range(1, codec.PROBE_COUNT + 1)
        }
        # Every write, for tests: (time, dp, raw value).
        self.writes: list[tuple[float, str, str]] = []
        self.sessions_opened = 0
        self._server: asyncio.Server | None = None
        self._sessions: set[_Session] = set()
        self._stepper: asyncio.Task | None = None
        # As if the station sent its state before Home Assistant connected: the first
        # session gets battery and dock state only after a change.
        self._last_sent: dict[str, str] = {}
        self.mark_sent({codec.DP_STATE: self.dp_state(), codec.DP_BATTERY: self.dp_battery()})

    # -- lifecycle -----------------------------------------------------------------

    async def start(self) -> None:
        await self._listen()
        self._stepper = asyncio.create_task(self._step_forever())

    async def stop(self) -> None:
        if self._stepper:
            self._stepper.cancel()
        await self._close_server()

    async def _listen(self) -> None:
        self._server = await asyncio.start_server(self._accept, self.host, self.port)
        LOG.info("Station listens on %s:%s", self.host, self.port)

    async def _close_server(self) -> None:
        for session in list(self._sessions):
            session.close()
        if self._server:
            self._server.close()
            await self._server.wait_closed()
            self._server = None

    async def set_asleep(self, asleep: bool) -> None:
        if asleep == self.asleep:
            return
        self.asleep = asleep
        if asleep:
            await self._close_server()
        else:
            await self._listen()

    # -- data points ---------------------------------------------------------------

    def dp_temperatures(self) -> str:
        raw = b"".join(_tenths(f) + _tenths(g) for f, g in (p.reading() for p in self.probes))
        station_f_tenths = round(STATION_C * 18 + 320)
        return codec.encode_raw(raw + station_f_tenths.to_bytes(2, "little"))

    def dp_state(self) -> str:
        raw = b""
        for p in self.probes:
            connected = p.docked or p.signal
            raw += bytes(
                [(0x01 if connected else 0) | (0x02 if p.docked else 0), STATE_SECOND_BYTE]
            )
        return codec.encode_raw(raw + STATE_TAIL)

    def dp_battery(self) -> str:
        return codec.encode_raw(bytes([self.battery, *(p.battery for p in self.probes)]))

    def changed_dps(self) -> dict[str, str]:
        """Battery and dock state that changed since they were last sent."""
        out = {}
        for dp, value in ((codec.DP_STATE, self.dp_state()), (codec.DP_BATTERY, self.dp_battery())):
            if self._last_sent.get(dp) != value:
                out[dp] = value
        return out

    def mark_sent(self, dps: dict[str, Any]) -> None:
        for dp in (codec.DP_STATE, codec.DP_BATTERY):
            if dp in dps:
                self._last_sent[dp] = dps[dp]

    def push_changes(self) -> None:
        """Send battery and dock state to the open sessions when they changed."""
        dps = self.changed_dps()
        if dps and self._sessions:
            for session in list(self._sessions):
                session.push(dps)
            self.mark_sent(dps)

    def write(self, dps: dict[str, Any]) -> dict[str, Any]:
        """A CONTROL write from the integration. Returns the values that changed."""
        accepted = {}
        for dp, value in dps.items():
            if dp in self.targets and codec.parse_target(value) is not None:
                self.targets[dp] = value
                self.writes.append((time.time(), dp, value))
                accepted[dp] = value
        return accepted

    # -- model ---------------------------------------------------------------------

    async def _step_forever(self) -> None:
        while True:
            await asyncio.sleep(STEP_SECONDS)
            for probe in self.probes:
                probe.step(STEP_SECONDS)
            self.push_changes()

    def public(self) -> dict[str, Any]:
        return {
            "asleep": self.asleep,
            "battery": self.battery,
            "sessions": len(self._sessions),
            "sessions_opened": self.sessions_opened,
            "probes": [p.public() for p in self.probes],
            "targets": {
                dp: asdict(t) if (t := codec.parse_target(v)) else None
                for dp, v in self.targets.items()
            },
            "writes": [{"at": at, "dp": dp, "value": v} for at, dp, v in self.writes],
        }

    def control_probe(self, number: int, data: dict[str, Any]) -> None:
        probe = self.probes[number - 1]
        for key in ("docked", "signal"):
            if key in data:
                setattr(probe, key, bool(data[key]))
        for key in ("food_c", "food_to_c", "food_rate_c_per_min", "grill_c"):
            if key in data:
                setattr(probe, key, float(data[key]))
        if "food_c" in data and "food_to_c" not in data:
            probe.food_to_c = probe.food_c
        if "battery" in data:
            probe.battery = max(0, min(100, int(data["battery"])))
        self.push_changes()

    # -- sessions ------------------------------------------------------------------

    async def _accept(self, reader: asyncio.StreamReader, writer: asyncio.StreamWriter) -> None:
        session = _Session(self, reader, writer)
        self._sessions.add(session)
        try:
            await session.run()
        except (asyncio.IncompleteReadError, ConnectionError, InvalidTag) as err:
            LOG.debug("Session ended: %r", err)
        finally:
            self._sessions.discard(session)
            session.close()


class _Session:
    """One TCP client of the station."""

    def __init__(
        self, station: FakeStation, reader: asyncio.StreamReader, writer: asyncio.StreamWriter
    ) -> None:
        self.station = station
        self.reader = reader
        self.writer = writer
        self.key = station.key
        self.seqno = 1
        self.ready = False

    def close(self) -> None:
        if not self.writer.is_closing():
            self.writer.close()

    def send(self, cmd: int, payload: bytes, retcode: int = 0) -> None:
        self.writer.write(
            encode_frame(self.key, self.seqno, cmd, retcode.to_bytes(4, "big") + payload)
        )
        self.seqno += 1

    def push(self, dps: dict[str, Any]) -> None:
        """A status message, as the station sends it on its own."""
        if not self.ready or self.writer.is_closing():
            return
        body = {"protocol": 4, "t": int(time.time()), "data": {"dps": dps}}
        self.send(Command.STATUS, VERSION_HEADER + json.dumps(body, separators=(",", ":")).encode())

    async def read(self) -> tuple[int, bytes]:
        head = await self.reader.readexactly(HEADER.size)
        length = HEADER.unpack(head)[4]
        body = await self.reader.readexactly(length + 4)
        plain = AESGCM(self.key).decrypt(body[:12], body[12:length], head[4:])
        return HEADER.unpack(head)[3], plain

    async def run(self) -> None:
        cmd, local_nonce = await self.read()
        if cmd != Command.SESS_KEY_NEG_START:
            return
        remote_nonce = os.urandom(16)
        self.send(Command.SESS_KEY_NEG_RESP, remote_nonce + nonce_hmac(self.key, local_nonce))
        await self.writer.drain()
        cmd, proof = await self.read()
        if cmd != Command.SESS_KEY_NEG_FINISH or proof != nonce_hmac(self.key, remote_nonce):
            return
        self.key = session_key(self.key, local_nonce, remote_nonce)
        self.ready = True
        self.station.sessions_opened += 1
        LOG.info("Session %s open", self.station.sessions_opened)
        while True:
            cmd, payload = await self.read()
            self.answer(cmd, payload)
            await self.writer.drain()

    def answer(self, cmd: int, payload: bytes) -> None:
        station = self.station
        if cmd == Command.DP_QUERY_NEW:
            body = {"devId": DEVICE_ID, "dps": dict(station.targets)}
            self.send(Command.DP_QUERY_NEW, json.dumps(body, separators=(",", ":")).encode())
        elif cmd == Command.UPDATEDPS:
            asked = {str(dp) for dp in json.loads(payload).get("dpId", [])}
            if codec.DP_TEMPERATURES in asked:
                self.push({codec.DP_TEMPERATURES: station.dp_temperatures()})
            self.send(Command.UPDATEDPS, b"")
        elif cmd == Command.CONTROL_NEW:
            body = json.loads(payload[len(VERSION_HEADER) :])
            self.send(Command.CONTROL_NEW, b"")
            if accepted := station.write(body.get("data", {}).get("dps", {})):
                self.push(accepted)
        elif cmd == Command.HEART_BEAT:
            self.send(Command.HEART_BEAT, b"")


# -- control API -------------------------------------------------------------------


def control_app(station: FakeStation) -> web.Application:
    async def index(_: web.Request) -> web.FileResponse:
        return web.FileResponse(STATIC / "station.html")

    async def get_state(_: web.Request) -> web.Response:
        return web.json_response(station.public())

    async def post_probe(request: web.Request) -> web.Response:
        number = int(request.match_info["n"])
        if not 1 <= number <= codec.PROBE_COUNT:
            raise web.HTTPNotFound
        station.control_probe(number, await request.json())
        return web.json_response(station.public())

    async def post_station(request: web.Request) -> web.Response:
        data = await request.json()
        if "battery" in data:
            station.battery = max(0, min(100, int(data["battery"])))
            station.push_changes()
        if "asleep" in data:
            await station.set_asleep(bool(data["asleep"]))
        return web.json_response(station.public())

    app = web.Application()
    app.add_routes(
        [
            web.get("/", index),
            web.get("/state", get_state),
            web.post("/probe/{n}", post_probe),
            web.post("/station", post_station),
        ]
    )
    return app


async def start_control(station: FakeStation, port: int = CONTROL_PORT) -> web.AppRunner:
    runner = web.AppRunner(control_app(station), access_log=None)
    await runner.setup()
    await web.TCPSite(runner, "127.0.0.1", port).start()
    LOG.info("Station control on http://127.0.0.1:%s/", port)
    return runner


async def _main() -> None:
    station = FakeStation()
    await station.start()
    runner = await start_control(station)
    try:
        await asyncio.Event().wait()
    finally:
        await runner.cleanup()
        await station.stop()


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(name)s %(message)s")
    asyncio.run(_main())
