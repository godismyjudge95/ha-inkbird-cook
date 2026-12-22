"""Inkbird Cook: the INT-14-BW meat thermometer over local Wi-Fi, with cooks, alerts and a card."""

from __future__ import annotations

from homeassistant.const import Platform
from homeassistant.core import HomeAssistant
from homeassistant.helpers import config_validation as cv
from homeassistant.helpers.typing import ConfigType

from .const import DOMAIN
from .frontend import async_register_frontend
from .hub import CookConfigEntry, CookHub
from .websocket import async_register as async_register_websocket

CONFIG_SCHEMA = cv.config_entry_only_config_schema(DOMAIN)

PLATFORMS = [Platform.SENSOR]


async def async_setup(hass: HomeAssistant, config: ConfigType) -> bool:
    """Set up the parts that do not depend on a config entry."""
    await async_register_frontend(hass)
    async_register_websocket(hass)
    return True


async def async_setup_entry(hass: HomeAssistant, entry: CookConfigEntry) -> bool:
    """Connect to the station and restore the cooks."""
    hub = CookHub(hass, entry)
    entry.runtime_data = hub
    await hub.async_start()
    entry.async_on_unload(entry.add_update_listener(_async_options_updated))
    await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)
    return True


async def async_unload_entry(hass: HomeAssistant, entry: CookConfigEntry) -> bool:
    """Disconnect and save the cooks."""
    return await hass.config_entries.async_unload_platforms(entry, PLATFORMS)


async def _async_options_updated(hass: HomeAssistant, entry: CookConfigEntry) -> None:
    """Reload so the hub uses the new alert options."""
    await hass.config_entries.async_reload(entry.entry_id)
