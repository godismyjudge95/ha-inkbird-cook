"""Tuya local protocol 3.5: frames, session key and an async client.

This module has no Home Assistant imports. The crypto is AES-GCM and HMAC-SHA256 from
`cryptography` and the standard library; Home Assistant already ships `cryptography`.

Frame (both directions), big-endian:

    0x00006699 | u16 0 | u32 seqno | u32 cmd | u32 length
    | nonce(12) | ciphertext | tag(16) | 0x00009966

`length` counts nonce + ciphertext + tag. The additional authenticated data is the
14 header bytes after the prefix. Frames from the device start their plaintext with a
4-byte return code. Before the session key exists, frames use the device's local key.
"""

from __future__ import annotations

import asyncio
from collections.abc import Callable
import contextlib
from dataclasses import dataclass
from enum import IntEnum
import hashlib
import hmac
import json
import logging
import os
import struct
import time
from typing import Any

from cryptography.exceptions import InvalidTag
from cryptography.hazmat.primitives.ciphers.aead import AESGCM

_LOGGER = logging.getLogger(__name__)

PREFIX = 0x6699
SUFFIX = b"\x00\x00\x99\x66"
HEADER = struct.Struct(">IHIII")
NONCE_LEN = 12
TAG_LEN = 16
RETCODE_LEN = 4
VERSION_HEADER = b"3.5" + bytes(12)
MAX_FRAME_LENGTH = 64 * 1024
DEFAULT_PORT = 6668
# A device on the LAN accepts a connection in milliseconds.
CONNECT_TIMEOUT = 3.0


class Command(IntEnum):
    """Tuya LAN command numbers used here."""

    SESS_KEY_NEG_START = 0x03
    SESS_KEY_NEG_RESP = 0x04
    SESS_KEY_NEG_FINISH = 0x05
    STATUS = 0x08
    HEART_BEAT = 0x09
    CONTROL_NEW = 0x0D
    DP_QUERY_NEW = 0x10
    UPDATEDPS = 0x12


class TuyaError(Exception):
    """The device sent something we cannot use, or the link failed."""


class TuyaAuthError(TuyaError):
    """The local key does not match the device."""


class TuyaUnreachable(TuyaError):
    """The device did not accept a TCP connection (asleep, off the network, or wrong host)."""


@dataclass(frozen=True, slots=True)
class Frame:
    """One decrypted frame from the device, without its return code."""

    seqno: int
    cmd: int
    retcode: int
    payload: bytes


def encode_frame(
    key: bytes, seqno: int, cmd: int, payload: bytes, nonce: bytes | None = None
) -> bytes:
    """Seal `payload` into one 6699 frame."""
    header = HEADER.pack(PREFIX, 0, seqno, cmd, NONCE_LEN + len(payload) + TAG_LEN)
    nonce = nonce or os.urandom(NONCE_LEN)
    return header + nonce + AESGCM(key).encrypt(nonce, payload, header[4:]) + SUFFIX


def decode_frame(key: bytes, buffer: bytes) -> tuple[Frame | None, int]:
    """Decode the first frame in `buffer`.

    Returns the frame and the number of bytes it used, or `(None, 0)` when `buffer`
    does not yet hold a whole frame.
    """
    if len(buffer) < HEADER.size:
        return None, 0
    prefix, _, seqno, cmd, length = HEADER.unpack_from(buffer)
    if prefix != PREFIX:
        raise TuyaError(f"Unexpected frame prefix {prefix:08x}")
    if not NONCE_LEN + TAG_LEN + RETCODE_LEN <= length <= MAX_FRAME_LENGTH:
        raise TuyaError(f"Unexpected frame length {length}")
    end = HEADER.size + length + len(SUFFIX)
    if len(buffer) < end:
        return None, 0
    if buffer[end - len(SUFFIX) : end] != SUFFIX:
        raise TuyaError("Unexpected frame suffix")
    body = buffer[HEADER.size : HEADER.size + length]
    try:
        plain = AESGCM(key).decrypt(body[:NONCE_LEN], body[NONCE_LEN:], buffer[4 : HEADER.size])
    except InvalidTag as err:
        raise TuyaAuthError("Frame failed authentication: check the local key") from err
    retcode = int.from_bytes(plain[:RETCODE_LEN], "big")
    return Frame(seqno, cmd, retcode, plain[RETCODE_LEN:]), end


def session_key(local_key: bytes, local_nonce: bytes, remote_nonce: bytes) -> bytes:
    """Derive the session key from both nonces, as the device does."""
    mixed = bytes(a ^ b for a, b in zip(local_nonce, remote_nonce, strict=True))
    return AESGCM(local_key).encrypt(local_nonce[:NONCE_LEN], mixed, None)[:16]


def nonce_hmac(local_key: bytes, nonce: bytes) -> bytes:
    """HMAC-SHA256 of a nonce, used to prove both sides hold the local key."""
    return hmac.new(local_key, nonce, hashlib.sha256).digest()


def frame_dps(frame: Frame) -> dict[str, Any] | None:
    """Return the data points in a status or query frame, or None."""
    payload = frame.payload
    if payload.startswith(VERSION_HEADER[:3]):
        payload = payload[len(VERSION_HEADER) :]
    if not payload.startswith(b"{"):
        return None
    try:
        data = json.loads(payload)
    except ValueError:
        _LOGGER.debug("Ignoring a frame with invalid JSON: %r", payload[:80])
        return None
    dps = data.get("dps")
    if dps is None and isinstance(data.get("data"), dict):
        dps = data["data"].get("dps")
    if not isinstance(dps, dict):
        return None
    return {str(key): value for key, value in dps.items()}


def _json(data: dict[str, Any]) -> bytes:
    # Devices reject whitespace between JSON tokens.
    return json.dumps(data, separators=(",", ":")).encode()


class TuyaClient:
    """One encrypted TCP session with a Tuya 3.5 device."""

    def __init__(
        self,
        host: str,
        device_id: str,
        local_key: str,
        port: int = DEFAULT_PORT,
        timeout: float = 8.0,
    ) -> None:
        key = local_key.encode()
        if len(key) != 16:
            raise ValueError("The local key must be 16 characters")
        self._host = host
        self._port = port
        self._device_id = device_id
        self._local_key = key
        self._timeout = timeout
        self._key = key
        self._seqno = 1
        self._buffer = b""
        self._reader: asyncio.StreamReader | None = None
        self._writer: asyncio.StreamWriter | None = None
        self.last_receive = 0.0

    async def connect(self) -> None:
        """Open the socket and negotiate the session key."""
        try:
            self._reader, self._writer = await asyncio.wait_for(
                asyncio.open_connection(self._host, self._port), CONNECT_TIMEOUT
            )
        except (OSError, TimeoutError) as err:
            raise TuyaUnreachable(f"No connection to {self._host}:{self._port}") from err
        self._key = self._local_key
        self._buffer = b""
        local_nonce = os.urandom(16)
        await self._send(Command.SESS_KEY_NEG_START, local_nonce)
        reply = await asyncio.wait_for(self._read_frame(), self._timeout)
        if reply.cmd != Command.SESS_KEY_NEG_RESP or len(reply.payload) < 48:
            raise TuyaError(f"Unexpected session key reply: command {reply.cmd}")
        remote_nonce = reply.payload[:16]
        if not hmac.compare_digest(reply.payload[16:48], nonce_hmac(self._local_key, local_nonce)):
            raise TuyaAuthError("The device did not prove the local key")
        await self._send(Command.SESS_KEY_NEG_FINISH, nonce_hmac(self._local_key, remote_nonce))
        self._key = session_key(self._local_key, local_nonce, remote_nonce)

    async def close(self) -> None:
        """Close the socket."""
        writer, self._writer, self._reader = self._writer, None, None
        if writer is None:
            return
        writer.close()
        with contextlib.suppress(OSError):
            await writer.wait_closed()

    async def read_forever(self, on_dps: Callable[[dict[str, Any]], None]) -> None:
        """Read frames until the link fails, and pass each set of data points on."""
        while True:
            frame = await self._read_frame()
            dps = frame_dps(frame)
            if dps:
                on_dps(dps)

    async def query(self) -> None:
        """Ask for all data points. The answer arrives through `read_forever`."""
        await self._send(Command.DP_QUERY_NEW, b"{}")

    async def refresh(self, dp_ids: list[int]) -> None:
        """Ask the device to report these data points again."""
        await self._send(Command.UPDATEDPS, _json({"dpId": dp_ids}))

    async def heartbeat(self) -> None:
        """Keep the session open."""
        await self._send(
            Command.HEART_BEAT, _json({"gwId": self._device_id, "devId": self._device_id})
        )

    async def set_dps(self, dps: dict[str, Any]) -> None:
        """Write data points. The device reports the new values through `read_forever`."""
        body = _json({"protocol": 5, "t": int(time.time()), "data": {"dps": dps}})
        await self._send(Command.CONTROL_NEW, VERSION_HEADER + body)

    async def _send(self, cmd: int, payload: bytes) -> None:
        if self._writer is None:
            raise TuyaError("Not connected")
        self._writer.write(encode_frame(self._key, self._seqno, cmd, payload))
        self._seqno += 1
        await asyncio.wait_for(self._writer.drain(), self._timeout)

    async def _read_frame(self) -> Frame:
        if self._reader is None:
            raise TuyaError("Not connected")
        while True:
            frame, used = decode_frame(self._key, self._buffer)
            if frame is not None:
                self._buffer = self._buffer[used:]
                self.last_receive = time.monotonic()
                return frame
            chunk = await self._reader.read(4096)
            if not chunk:
                raise TuyaError("The device closed the connection")
            self._buffer += chunk
