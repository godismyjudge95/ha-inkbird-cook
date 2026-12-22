"""Shared fixtures for Inkbird Cook tests."""

from __future__ import annotations

from collections.abc import Generator
from unittest.mock import AsyncMock, patch

import pytest
from pytest_homeassistant_custom_component.common import MockConfigEntry

from custom_components.inkbird_cook.const import (
    CONF_DEVICE_ID,
    CONF_LOCAL_KEY,
    CONF_NOTIFY_SERVICES,
    CONF_STATION_ALARM,
    DOMAIN,
)

STATION_DATA = {
    "host": "10.0.6.50",
    CONF_DEVICE_ID: "station-id",
    CONF_LOCAL_KEY: "0123456789abcdef",
}


@pytest.fixture(autouse=True)
def auto_enable_custom_integrations(enable_custom_integrations: None) -> None:
    """Let Home Assistant load the integration from custom_components."""


@pytest.fixture(autouse=True)
def patch_frontend() -> Generator[None]:
    """The card register needs HTTP and Lovelace storage, which tests do not set up."""
    with patch(
        "custom_components.inkbird_cook.async_register_frontend",
        new=AsyncMock(),
    ):
        yield


@pytest.fixture
def station_writes() -> Generator[AsyncMock]:
    """No network: the link loop ends at once, and writes are recorded."""
    with (
        patch("custom_components.inkbird_cook.station.Station.run", new=AsyncMock()),
        patch(
            "custom_components.inkbird_cook.station.Station.set_target", new=AsyncMock()
        ) as set_target,
    ):
        yield set_target


@pytest.fixture
def entry(hass) -> MockConfigEntry:
    """An entry that sends alerts to one phone and writes station alarms."""
    mock = MockConfigEntry(
        domain=DOMAIN,
        title="Inkbird INT-14-BW",
        unique_id="station-id",
        data=STATION_DATA,
        options={CONF_NOTIFY_SERVICES: ["mobile_app_phone"], CONF_STATION_ALARM: True},
    )
    mock.add_to_hass(hass)
    return mock


@pytest.fixture
async def setup_entry(hass, entry: MockConfigEntry, station_writes: AsyncMock) -> MockConfigEntry:
    """Inkbird Cook, set up."""
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    return entry
