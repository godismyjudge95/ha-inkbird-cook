"""Tuya 3.5 frames and a session with a fake device."""

from __future__ import annotations

import asyncio
import json
import os

from cryptography.exceptions import InvalidTag
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
import pytest

from custom_components.inkbird_cook.tuya import (
    HEADER,
    SUFFIX,
    VERSION_HEADER,
    Command,
    Frame,
    TuyaAuthError,
    TuyaClient,
    TuyaError,
    TuyaUnreachable,
    decode_frame,
    encode_frame,
    frame_dps,
    nonce_hmac,
    session_key,
)

LOCAL_KEY = b"0123456789abcdef"
DEVICE_ID = "device-under-test"


def device_frame(key: bytes, cmd: int, payload: bytes, seqno: int = 7) -> bytes:
    """A frame as the device sends it: return code first."""
    return encode_frame(key, seqno, cmd, b"\0\0\0\0" + payload)


def test_frame_layout() -> None:
    nonce = bytes(range(12))
    data = encode_frame(LOCAL_KEY, 5, Command.DP_QUERY_NEW, b"{}", nonce=nonce)
    prefix, reserved, seqno, cmd, length = HEADER.unpack_from(data)
    assert (prefix, reserved, seqno, cmd) == (0x6699, 0, 5, 0x10)
    assert length == 12 + 2 + 16
    assert data[HEADER.size : HEADER.size + 12] == nonce
    assert data.endswith(SUFFIX)
    assert len(data) == HEADER.size + length + 4


def test_decode_waits_for_a_whole_frame() -> None:
    data = device_frame(LOCAL_KEY, Command.STATUS, b'{"dps":{"1":true}}')
    assert decode_frame(LOCAL_KEY, data[:-1]) == (None, 0)
    frame, used = decode_frame(LOCAL_KEY, data + b"rest")
    assert used == len(data)
    assert frame == Frame(7, Command.STATUS, 0, b'{"dps":{"1":true}}')


def test_decode_rejects_a_wrong_key() -> None:
    data = device_frame(LOCAL_KEY, Command.STATUS, b"{}")
    with pytest.raises(TuyaAuthError):
        decode_frame(b"fedcba9876543210", data)


def test_decode_rejects_a_tampered_header() -> None:
    data = bytearray(device_frame(LOCAL_KEY, Command.STATUS, b"{}"))
    data[9] ^= 1  # seqno is authenticated data
    with pytest.raises(TuyaAuthError):
        decode_frame(LOCAL_KEY, bytes(data))


def test_decode_rejects_a_bad_prefix() -> None:
    with pytest.raises(TuyaError):
        decode_frame(LOCAL_KEY, b"\x00\x00\x55\xaa" + bytes(30))


@pytest.mark.parametrize(
    ("payload", "expected"),
    [
        (b'{"dps":{"109":"AAA="}}', {"109": "AAA="}),
        (VERSION_HEADER + b'{"protocol":4,"data":{"dps":{"103":"x"}}}', {"103": "x"}),
        (b'{"devId":"x"}', None),
        (b"not json", None),
        (b"{broken", None),
    ],
)
def test_frame_dps(payload: bytes, expected: dict | None) -> None:
    assert frame_dps(Frame(1, Command.STATUS, 0, payload)) == expected


class FakeDevice:
    """Enough of a Tuya 3.5 device to test the client."""

    def __init__(self, key: bytes = LOCAL_KEY) -> None:
        self.key = key
        self.received: list[tuple[int, bytes]] = []
        self.server: asyncio.Server | None = None
        self.writer: asyncio.StreamWriter | None = None

    async def start(self) -> int:
        self.server = await asyncio.start_server(self._handle, "127.0.0.1", 0)
        return self.server.sockets[0].getsockname()[1]

    async def stop(self) -> None:
        if self.writer:
            self.writer.close()
        assert self.server
        self.server.close()
        await self.server.wait_closed()

    async def push(self, dps: dict) -> None:
        assert self.writer
        payload = VERSION_HEADER + json.dumps({"protocol": 4, "data": {"dps": dps}}).encode()
        self.writer.write(device_frame(self.session, Command.STATUS, payload))
        await self.writer.drain()

    async def _read(self, reader: asyncio.StreamReader, key: bytes) -> tuple[int, bytes]:
        head = await reader.readexactly(HEADER.size)
        length = HEADER.unpack(head)[4]
        body = await reader.readexactly(length + 4)
        # The client does not add a return code, so decode its plaintext as is.
        plain = AESGCM(key).decrypt(body[:12], body[12:length], head[4:])
        return HEADER.unpack(head)[3], plain

    async def _handle(self, reader: asyncio.StreamReader, writer: asyncio.StreamWriter) -> None:
        self.writer = writer
        try:
            await self._session(reader, writer)
        except InvalidTag:
            # A frame under another key: a real device drops the connection.
            writer.close()

    async def _session(self, reader: asyncio.StreamReader, writer: asyncio.StreamWriter) -> None:
        cmd, local_nonce = await self._read(reader, self.key)
        assert cmd == Command.SESS_KEY_NEG_START
        remote_nonce = os.urandom(16)
        writer.write(
            device_frame(
                self.key,
                Command.SESS_KEY_NEG_RESP,
                remote_nonce + nonce_hmac(self.key, local_nonce),
            )
        )
        await writer.drain()
        cmd, proof = await self._read(reader, self.key)
        assert cmd == Command.SESS_KEY_NEG_FINISH
        assert proof == nonce_hmac(self.key, remote_nonce)
        self.session = session_key(self.key, local_nonce, remote_nonce)
        try:
            while True:
                self.received.append(await self._read(reader, self.session))
        except asyncio.IncompleteReadError:
            pass


@pytest.mark.usefixtures("socket_enabled")
async def test_session_with_a_device() -> None:
    device = FakeDevice()
    port = await device.start()
    client = TuyaClient("127.0.0.1", DEVICE_ID, LOCAL_KEY.decode(), port=port, timeout=2)
    received: list[dict] = []
    try:
        await client.connect()
        reader = asyncio.create_task(client.read_forever(received.append))
        await client.query()
        await client.refresh([109])
        await client.set_dps({"122": "EAAA"})
        await client.heartbeat()
        for _ in range(50):
            if len(device.received) == 4:
                break
            await asyncio.sleep(0.02)
        await device.push({"109": "AAA="})
        for _ in range(50):
            if received:
                break
            await asyncio.sleep(0.02)
        reader.cancel()
    finally:
        await client.close()
        await device.stop()

    assert received == [{"109": "AAA="}]
    assert [cmd for cmd, _ in device.received] == [
        Command.DP_QUERY_NEW,
        Command.UPDATEDPS,
        Command.CONTROL_NEW,
        Command.HEART_BEAT,
    ]
    assert device.received[1][1] == b'{"dpId":[109]}'
    control = device.received[2][1]
    assert control.startswith(VERSION_HEADER)
    body = json.loads(control[len(VERSION_HEADER) :])
    assert body["protocol"] == 5
    assert body["data"] == {"dps": {"122": "EAAA"}}


@pytest.mark.usefixtures("socket_enabled")
async def test_wrong_key_fails_the_handshake() -> None:
    device = FakeDevice(key=b"fedcba9876543210")
    port = await device.start()
    client = TuyaClient("127.0.0.1", DEVICE_ID, LOCAL_KEY.decode(), port=port, timeout=1)
    try:
        with pytest.raises((TuyaAuthError, TuyaError, TimeoutError)):
            await client.connect()
    finally:
        await client.close()
        await device.stop()


def test_local_key_length_is_checked() -> None:
    with pytest.raises(ValueError):
        TuyaClient("127.0.0.1", DEVICE_ID, "short")


async def test_a_refused_connection_is_unreachable(monkeypatch: pytest.MonkeyPatch) -> None:
    async def refuse(*_args: object) -> None:
        raise ConnectionRefusedError

    monkeypatch.setattr(asyncio, "open_connection", refuse)
    client = TuyaClient("10.0.0.2", "dev", "0123456789abcdef")
    with pytest.raises(TuyaUnreachable):
        await client.connect()
