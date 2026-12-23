"""Alert text, and delivery to phones and speakers."""

from __future__ import annotations

import logging

from homeassistant.const import UnitOfTemperature
from homeassistant.core import HomeAssistant
from homeassistant.exceptions import HomeAssistantError
from homeassistant.util.unit_conversion import TemperatureConverter

from .cook import Alert, AlertKind, CookSettings
from .presets import FOODS_BY_ID

_LOGGER = logging.getLogger(__name__)

TITLE = "Cook"
# Android groups these in their own channel, which the user can set to sound as an alarm.
NOTIFICATION_CHANNEL = "Cook alarms"
DASHBOARD_PATH = "/mobile-home/cook"


def format_temp(hass: HomeAssistant, celsius: float | None) -> str:
    """A temperature in the unit system of Home Assistant, as whole degrees."""
    if celsius is None:
        return "no reading"
    unit = hass.config.units.temperature_unit
    value = TemperatureConverter.convert(celsius, UnitOfTemperature.CELSIUS, unit)
    return f"{value:.0f}{unit}"


def cook_name(probe: int, settings: CookSettings | None) -> str:
    """What to call the cook on a probe: its label, its food, or the probe number."""
    if settings is not None:
        if settings.label:
            return settings.label
        food = FOODS_BY_ID.get(settings.food)
        if food is not None:
            return food.name
    return f"Probe {probe}"


def alert_message(hass: HomeAssistant, alert: Alert, settings: CookSettings | None) -> str:
    """The sentence the cook sees and hears."""
    name = cook_name(alert.probe, settings)
    temp = format_temp(hass, alert.temp_c)
    target = format_temp(hass, settings.target_c) if settings else ""
    match alert.kind:
        case AlertKind.PRE_ALARM:
            return f"{name} is almost ready: {temp}, target {target}."
        case AlertKind.TARGET:
            return f"{name} is ready: {temp}. Take it off the heat."
        case AlertKind.AMBIENT_HIGH:
            limit = format_temp(hass, settings.ambient_max_c) if settings else ""
            return f"Ambient too hot at probe {alert.probe}: {temp}, maximum {limit}."
        case AlertKind.AMBIENT_LOW:
            limit = format_temp(hass, settings.ambient_min_c) if settings else ""
            return f"Ambient too cool at probe {alert.probe}: {temp}, minimum {limit}."
        case AlertKind.PROBE_LOST:
            return f"No reading from probe {alert.probe} ({name}) for a minute."
        case AlertKind.REST_DONE:
            return f"{name} has rested. Time to eat."


class AlertSender:
    """Sends an alert to the phones and speakers chosen in the options."""

    def __init__(
        self,
        hass: HomeAssistant,
        notify_services: list[str],
        speakers: list[str],
        tts_entity: str | None,
    ) -> None:
        self._hass = hass
        self._notify_services = notify_services
        self._speakers = speakers
        self._tts_entity = tts_entity

    async def send(self, alert: Alert, message: str) -> None:
        """Deliver one alert. A failed target is logged; the others still run."""
        for service in self._notify_services:
            await self._call(
                "notify",
                service,
                {
                    "title": TITLE,
                    "message": message,
                    "data": {
                        "tag": f"inkbird_cook_probe_{alert.probe}",
                        "channel": NOTIFICATION_CHANNEL,
                        "importance": "high",
                        "priority": "high",
                        "ttl": 0,
                        "clickAction": DASHBOARD_PATH,
                        "url": DASHBOARD_PATH,
                    },
                },
            )
        if self._speakers and self._tts_entity:
            await self._call(
                "tts",
                "speak",
                {
                    "entity_id": self._tts_entity,
                    "media_player_entity_id": self._speakers,
                    "message": message,
                },
            )

    async def _call(self, domain: str, service: str, data: dict) -> None:
        try:
            await self._hass.services.async_call(domain, service, data, blocking=True)
        except (HomeAssistantError, ValueError) as err:
            _LOGGER.warning("Could not send the cook alert with %s.%s: %s", domain, service, err)
