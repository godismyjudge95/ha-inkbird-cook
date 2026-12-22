"""Setup: the station's address and Tuya keys. Options: where alerts go."""

from __future__ import annotations

import asyncio
import logging
from typing import Any

from homeassistant.config_entries import ConfigFlow, ConfigFlowResult, OptionsFlow
from homeassistant.const import CONF_HOST
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers import selector
import voluptuous as vol

from .codec import DP_TEMPERATURES
from .const import (
    CONF_DEVICE_ID,
    CONF_LOCAL_KEY,
    CONF_NOTIFY_SERVICES,
    CONF_SPEAKERS,
    CONF_STATION_ALARM,
    CONF_TTS_ENTITY,
    DOMAIN,
)
from .hub import CookConfigEntry
from .tuya import TuyaAuthError, TuyaClient, TuyaError

_LOGGER = logging.getLogger(__name__)

TEST_TIMEOUT = 10


async def _test_station(host: str, device_id: str, local_key: str) -> str | None:
    """Connect and wait for temperatures. Returns an error key, or None."""
    try:
        client = TuyaClient(host, device_id, local_key)
    except ValueError:
        return "invalid_key"
    got_temps = asyncio.Event()

    def on_dps(dps: dict[str, Any]) -> None:
        if DP_TEMPERATURES in dps:
            got_temps.set()

    tasks: list[asyncio.Task] = []
    try:
        async with asyncio.timeout(TEST_TIMEOUT):
            await client.connect()
            tasks = [
                asyncio.create_task(client.read_forever(on_dps)),
                asyncio.create_task(got_temps.wait()),
            ]
            await client.query()
            await client.refresh([int(DP_TEMPERATURES)])
            done, _ = await asyncio.wait(tasks, return_when=asyncio.FIRST_COMPLETED)
            for task in done:
                task.result()
    except TuyaAuthError:
        return "invalid_auth"
    except (TuyaError, OSError, TimeoutError) as err:
        _LOGGER.debug("Station test failed: %s", err)
        return "cannot_connect"
    finally:
        for task in tasks:
            task.cancel()
        await client.close()
    return None


def _station_schema(defaults: dict[str, Any]) -> vol.Schema:
    return vol.Schema(
        {
            vol.Required(CONF_HOST, default=defaults.get(CONF_HOST, "")): str,
            vol.Required(CONF_DEVICE_ID, default=defaults.get(CONF_DEVICE_ID, "")): str,
            vol.Required(CONF_LOCAL_KEY): selector.TextSelector(
                selector.TextSelectorConfig(type=selector.TextSelectorType.PASSWORD)
            ),
        }
    )


def _clean(user_input: dict[str, Any]) -> dict[str, str]:
    return {
        key: str(user_input[key]).strip() for key in (CONF_HOST, CONF_DEVICE_ID, CONF_LOCAL_KEY)
    }


class InkbirdCookConfigFlow(ConfigFlow, domain=DOMAIN):
    """Add the station."""

    VERSION = 1

    async def async_step_user(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        """Ask for the station's address and keys, and test them."""
        errors: dict[str, str] = {}
        if user_input is not None:
            data = _clean(user_input)
            await self.async_set_unique_id(data[CONF_DEVICE_ID])
            self._abort_if_unique_id_configured()
            if (error := await _test_station(**_args(data))) is None:
                return self.async_create_entry(title="Inkbird INT-14-BW", data=data)
            errors["base"] = error
        return self.async_show_form(
            step_id="user", data_schema=_station_schema(user_input or {}), errors=errors
        )

    async def async_step_reconfigure(
        self, user_input: dict[str, Any] | None = None
    ) -> ConfigFlowResult:
        """Change the address or the local key, for example after re-pairing."""
        entry = self._get_reconfigure_entry()
        errors: dict[str, str] = {}
        if user_input is not None:
            data = _clean(user_input)
            await self.async_set_unique_id(data[CONF_DEVICE_ID])
            self._abort_if_unique_id_mismatch()
            if (error := await _test_station(**_args(data))) is None:
                return self.async_update_reload_and_abort(entry, data=data)
            errors["base"] = error
        return self.async_show_form(
            step_id="reconfigure",
            data_schema=_station_schema(user_input or dict(entry.data)),
            errors=errors,
        )

    @staticmethod
    @callback
    def async_get_options_flow(config_entry: CookConfigEntry) -> OptionsFlow:
        """Where alerts go."""
        return InkbirdCookOptionsFlow()


def _args(data: dict[str, str]) -> dict[str, str]:
    return {
        "host": data[CONF_HOST],
        "device_id": data[CONF_DEVICE_ID],
        "local_key": data[CONF_LOCAL_KEY],
    }


def _mobile_notify_services(hass: HomeAssistant) -> list[str]:
    return sorted(
        service
        for service in hass.services.async_services_for_domain("notify")
        if service.startswith("mobile_app_")
    )


class InkbirdCookOptionsFlow(OptionsFlow):
    """Choose phones, speakers and the station alarm."""

    async def async_step_init(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        """One form."""
        if user_input is not None:
            return self.async_create_entry(data=user_input)
        options = self.config_entry.options
        schema = vol.Schema(
            {
                vol.Optional(
                    CONF_NOTIFY_SERVICES, default=options.get(CONF_NOTIFY_SERVICES, [])
                ): selector.SelectSelector(
                    selector.SelectSelectorConfig(
                        options=_mobile_notify_services(self.hass),
                        multiple=True,
                        mode=selector.SelectSelectorMode.LIST,
                    )
                ),
                vol.Optional(
                    CONF_SPEAKERS, default=options.get(CONF_SPEAKERS, [])
                ): selector.EntitySelector(
                    selector.EntitySelectorConfig(domain="media_player", multiple=True)
                ),
                vol.Optional(
                    CONF_TTS_ENTITY,
                    description={"suggested_value": options.get(CONF_TTS_ENTITY)},
                ): selector.EntitySelector(selector.EntitySelectorConfig(domain="tts")),
                vol.Optional(
                    CONF_STATION_ALARM, default=options.get(CONF_STATION_ALARM, True)
                ): selector.BooleanSelector(),
            }
        )
        return self.async_show_form(step_id="init", data_schema=schema)
