"""Inkbird INT-14-BW data points over Tuya LAN.

No Home Assistant imports. Raw data points arrive as Base64 (Tuya's local JSON form) or,
on some firmware, as hex; both decode here. Layouts (little-endian):

- DP109, temperatures: 4 x (food i16, ambient i16) in tenths of °C, then the station's
  own reading (u16). 32766-32768 means "no reading".
- DP103, batteries: station %, then probe 1-4 %. 0x7F means unknown.
- DP131, state: 16 bits per probe, least significant bit first. Bit 0 is "connected",
  bit 1 is "charging" (in the station's dock).
- DP122-125, target of probe 1-4: mode, high i16, low i16 (tenths of °F), doneness index,
  food index. Mode 0x10 sets a high alarm, 0x01 a low alarm, 0x11 both, 0x00 none.
"""

from __future__ import annotations

import base64
import binascii
from dataclasses import dataclass
import re
from typing import Any

PROBE_COUNT = 4

DP_BATTERY = "103"
DP_TEMPERATURES = "109"
DP_STATE = "131"
TARGET_DP_BASE = 121
POLLED_DPS = [int(DP_BATTERY), int(DP_TEMPERATURES), int(DP_STATE)]

TEMPERATURES_LEN = 16
BATTERY_LEN = 1 + PROBE_COUNT
STATE_LEN = 8
TARGET_LEN = 7
# Firmware adds bytes after the parts we read (DP109 has 18, DP131 has 11).
SLACK = 8

NO_READING = {32766, 32767, 32768}
UNKNOWN_PERCENT = 0x7F
_HEX = re.compile(r"[0-9a-fA-F]+")


@dataclass(frozen=True, slots=True)
class ProbeTemps:
    """Food (tip) and ambient (handle) temperature of one probe, in °C."""

    food_c: float | None
    ambient_c: float | None


@dataclass(frozen=True, slots=True)
class ProbeStatus:
    """Whether a probe is connected and whether it sits in the dock."""

    connected: bool
    charging: bool


@dataclass(frozen=True, slots=True)
class Batteries:
    """Battery levels in %, or None when the station does not know."""

    station: int | None
    probes: tuple[int | None, ...]


@dataclass(frozen=True, slots=True)
class Target:
    """The alarm the station itself sounds for one probe, in °C."""

    high_c: float | None
    low_c: float | None


def raw_bytes(value: Any, min_len: int) -> bytes | None:
    """Decode a raw data point value of `min_len` to `min_len + SLACK` bytes, else None.

    Base64 comes first, as Tuya's local JSON uses it. A hex string can also be valid
    Base64, but it then decodes to 1.5 times its byte count, which the length check rejects.
    """
    max_len = min_len + SLACK
    if isinstance(value, bytes | bytearray):
        return bytes(value) if min_len <= len(value) <= max_len else None
    if not isinstance(value, str):
        return None
    text = value.strip()
    try:
        raw = base64.b64decode(text, validate=True)
    except binascii.Error:
        raw = b""
    if min_len <= len(raw) <= max_len:
        return raw
    if len(text) % 2 == 0 and _HEX.fullmatch(text):
        raw = bytes.fromhex(text)
        if min_len <= len(raw) <= max_len:
            return raw
    return None


def encode_raw(raw: bytes) -> str:
    """Encode bytes for a raw data point write."""
    return base64.b64encode(raw).decode("ascii")


def _tenths(raw: bytes) -> float | None:
    value = int.from_bytes(raw, "little", signed=True)
    return None if abs(value) in NO_READING else value / 10


def parse_temperatures(value: Any) -> list[ProbeTemps] | None:
    """DP109."""
    raw = raw_bytes(value, TEMPERATURES_LEN)
    if raw is None:
        return None
    return [
        ProbeTemps(_tenths(raw[i * 4 : i * 4 + 2]), _tenths(raw[i * 4 + 2 : i * 4 + 4]))
        for i in range(PROBE_COUNT)
    ]


def _percent(byte: int) -> int | None:
    return None if byte == UNKNOWN_PERCENT else min(byte, 100)


def parse_batteries(value: Any) -> Batteries | None:
    """DP103."""
    raw = raw_bytes(value, BATTERY_LEN)
    if raw is None:
        return None
    return Batteries(_percent(raw[0]), tuple(_percent(b) for b in raw[1:BATTERY_LEN]))


def parse_state(value: Any) -> list[ProbeStatus] | None:
    """DP131."""
    raw = raw_bytes(value, STATE_LEN)
    if raw is None:
        return None
    return [
        ProbeStatus(connected=bool(raw[i * 2] & 0x01), charging=bool(raw[i * 2] & 0x02))
        for i in range(PROBE_COUNT)
    ]


def target_dp(probe: int) -> str:
    """The data point that holds the station alarm of `probe` (1-4)."""
    if not 1 <= probe <= PROBE_COUNT:
        raise ValueError(f"Probe must be 1-{PROBE_COUNT}")
    return str(TARGET_DP_BASE + probe)


def _f_tenths(celsius: float | None) -> bytes:
    value = 0 if celsius is None else round(celsius * 18 + 320)
    return value.to_bytes(2, "little", signed=True)


def _celsius(raw: bytes) -> float:
    return round((int.from_bytes(raw, "little", signed=True) - 320) / 18, 1)


def encode_target(target: Target) -> str:
    """DP122-125 value that sets (or, with no limits, clears) the station alarm."""
    mode = (0x10 if target.high_c is not None else 0) | (0x01 if target.low_c is not None else 0)
    return encode_raw(bytes([mode]) + _f_tenths(target.high_c) + _f_tenths(target.low_c) + b"\0\0")


def parse_target(value: Any) -> Target | None:
    """DP122-125."""
    raw = raw_bytes(value, TARGET_LEN)
    if raw is None:
        return None
    mode = raw[0]
    return Target(
        high_c=_celsius(raw[1:3]) if mode & 0x10 else None,
        low_c=_celsius(raw[3:5]) if mode & 0x01 else None,
    )
