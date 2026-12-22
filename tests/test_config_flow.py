"""Setup, reconfigure and options forms."""

from __future__ import annotations

from unittest.mock import AsyncMock, patch

from homeassistant import config_entries
from homeassistant.data_entry_flow import FlowResultType
import pytest

from custom_components.inkbird_cook.const import (
    CONF_NOTIFY_SERVICES,
    CONF_SPEAKERS,
    CONF_STATION_ALARM,
    CONF_TTS_ENTITY,
    DOMAIN,
)

from .conftest import STATION_DATA

TEST = "custom_components.inkbird_cook.config_flow._test_station"


async def test_user_flow_creates_the_entry(hass, station_writes) -> None:
    result = await hass.config_entries.flow.async_init(
        DOMAIN, context={"source": config_entries.SOURCE_USER}
    )
    assert result["type"] is FlowResultType.FORM
    with patch(TEST, new=AsyncMock(return_value=None)) as test:
        result = await hass.config_entries.flow.async_configure(
            result["flow_id"], {**STATION_DATA, "host": " 10.0.6.50 "}
        )
    assert result["type"] is FlowResultType.CREATE_ENTRY
    assert result["data"] == STATION_DATA
    assert result["result"].unique_id == "station-id"
    test.assert_awaited_once_with(
        host="10.0.6.50", device_id="station-id", local_key="0123456789abcdef"
    )


@pytest.mark.parametrize("error", ["cannot_connect", "invalid_auth", "invalid_key"])
async def test_user_flow_shows_errors(hass, error: str) -> None:
    result = await hass.config_entries.flow.async_init(
        DOMAIN, context={"source": config_entries.SOURCE_USER}
    )
    with patch(TEST, new=AsyncMock(return_value=error)):
        result = await hass.config_entries.flow.async_configure(result["flow_id"], STATION_DATA)
    assert result["type"] is FlowResultType.FORM
    assert result["errors"] == {"base": error}


async def test_reconfigure_changes_the_host(hass, setup_entry) -> None:
    result = await setup_entry.start_reconfigure_flow(hass)
    with patch(TEST, new=AsyncMock(return_value=None)):
        result = await hass.config_entries.flow.async_configure(
            result["flow_id"], {**STATION_DATA, "host": "10.0.6.51"}
        )
    assert result["type"] is FlowResultType.ABORT
    assert result["reason"] == "reconfigure_successful"
    assert setup_entry.data["host"] == "10.0.6.51"


async def test_reconfigure_rejects_another_station(hass, setup_entry) -> None:
    result = await setup_entry.start_reconfigure_flow(hass)
    with patch(TEST, new=AsyncMock(return_value=None)):
        result = await hass.config_entries.flow.async_configure(
            result["flow_id"], {**STATION_DATA, "device_id": "other"}
        )
    assert result["type"] is FlowResultType.ABORT
    assert result["reason"] == "unique_id_mismatch"


async def test_options(hass, setup_entry) -> None:
    hass.services.async_register("notify", "mobile_app_phone", AsyncMock())
    hass.services.async_register("notify", "persistent_notification", AsyncMock())
    result = await hass.config_entries.options.async_init(setup_entry.entry_id)
    assert result["type"] is FlowResultType.FORM
    selector = result["data_schema"].schema[CONF_NOTIFY_SERVICES]
    assert selector.config["options"] == ["mobile_app_phone"]
    options = {
        CONF_NOTIFY_SERVICES: ["mobile_app_phone"],
        CONF_SPEAKERS: ["media_player.kitchen"],
        CONF_TTS_ENTITY: "tts.engine",
        CONF_STATION_ALARM: False,
    }
    result = await hass.config_entries.options.async_configure(result["flow_id"], options)
    assert result["type"] is FlowResultType.CREATE_ENTRY
    assert setup_entry.options == options
