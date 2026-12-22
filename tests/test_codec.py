"""INT-14-BW data point layouts."""

from __future__ import annotations

import base64

import pytest

from custom_components.inkbird_cook.codec import (
    Batteries,
    ProbeStatus,
    ProbeTemps,
    Target,
    encode_target,
    parse_batteries,
    parse_state,
    parse_target,
    parse_temperatures,
    raw_bytes,
    target_dp,
)


def i16(value: int) -> bytes:
    return value.to_bytes(2, "little", signed=True)


TEMPS = (
    i16(612)
    + i16(1105)  # probe 1: 61.2 / 110.5
    + i16(-35)
    + i16(220)  # probe 2: -3.5 / 22.0
    + i16(32767)
    + i16(32767)  # probe 3: no reading
    + i16(-32768)
    + i16(250)  # probe 4: no food reading
    + (720).to_bytes(2, "little")  # station
)


@pytest.mark.parametrize("encode", [lambda b: base64.b64encode(b).decode(), bytes.hex])
def test_temperatures(encode) -> None:
    assert parse_temperatures(encode(TEMPS)) == [
        ProbeTemps(61.2, 110.5),
        ProbeTemps(-3.5, 22.0),
        ProbeTemps(None, None),
        ProbeTemps(None, 25.0),
    ]


def test_hex_that_is_also_base64_is_read_as_hex() -> None:
    # 36 hex characters are valid Base64 too, but decode to 27 bytes.
    text = TEMPS.hex()
    assert len(text) % 4 == 0
    assert raw_bytes(text, 16) == TEMPS


@pytest.mark.parametrize("value", [None, 12, "", "!!!", base64.b64encode(b"short").decode()])
def test_unusable_values(value) -> None:
    assert parse_temperatures(value) is None


def test_batteries() -> None:
    value = base64.b64encode(bytes([88, 100, 0x7F, 140, 5])).decode()
    assert parse_batteries(value) == Batteries(88, (100, None, 100, 5))


def test_state() -> None:
    # probe 1 connected, probe 2 connected and charging, probes 3-4 off, then station bits.
    raw = bytes([0x01, 0x00, 0x03, 0x10, 0x00, 0x00, 0x02, 0x00, 0x01, 0x00, 0x00])
    assert parse_state(base64.b64encode(raw).decode()) == [
        ProbeStatus(connected=True, charging=False),
        ProbeStatus(connected=True, charging=True),
        ProbeStatus(connected=False, charging=False),
        ProbeStatus(connected=False, charging=True),
    ]


def test_target_round_trip() -> None:
    for target in (Target(57.2, None), Target(None, 4.4), Target(93.3, 60.0), Target(None, None)):
        assert parse_target(encode_target(target)) == target


def test_target_bytes() -> None:
    # 135 °F high alarm: mode 0x10, 1350 tenths of °F, low 0, doneness 0, food 0.
    raw = base64.b64decode(encode_target(Target(high_c=(135 - 32) * 5 / 9, low_c=None)))
    assert raw == bytes([0x10]) + i16(1350) + i16(0) + b"\0\0"


def test_target_dp() -> None:
    assert [target_dp(p) for p in range(1, 5)] == ["122", "123", "124", "125"]
    with pytest.raises(ValueError):
        target_dp(5)


def test_values_read_from_a_real_station() -> None:
    """Captured on 2026-12-22: all four probes in the dock at room temperature."""
    temps = parse_temperatures("0gDSANIAyADSANIA0gDSAPYC")
    assert temps == [
        ProbeTemps(21.0, 21.0),
        ProbeTemps(21.0, 20.0),
        ProbeTemps(21.0, 21.0),
        ProbeTemps(21.0, 21.0),
    ]
    assert parse_state("AxADEAMQAxASBAA=") == [ProbeStatus(connected=True, charging=True)] * 4
    assert parse_batteries("ZGRkZGQ=") == Batteries(100, (100, 100, 100, 100))
    assert parse_target("AAAAAAAAAA==") == Target(None, None)
    # The station accepted this write for probe 1 and reported the same value back.
    assert encode_target(Target(high_c=(135 - 32) * 5 / 9, low_c=None)) == "EEYFAAAAAA=="
    assert encode_target(Target(None, None)) == "AAAAAAAAAA=="
