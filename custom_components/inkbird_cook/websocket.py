"""Websocket API for the card. See docs/websocket.md."""

from __future__ import annotations

import time
from typing import Any

from homeassistant.components import websocket_api
from homeassistant.core import HomeAssistant, callback
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers.dispatcher import async_dispatcher_connect
import voluptuous as vol

from . import presets
from .codec import PROBE_COUNT
from .const import DOMAIN, SIGNAL_UPDATED
from .cook import CookSettings
from .hub import CookConfigEntry, CookHub

PROBE = vol.All(vol.Coerce(int), vol.Range(min=1, max=PROBE_COUNT))
TEMP_C = vol.All(vol.Coerce(float), vol.Range(min=-20, max=400))
OPTIONAL_TEMP_C = vol.Any(None, TEMP_C)


@callback
def async_register(hass: HomeAssistant) -> None:
    """Register the websocket commands."""
    for command in (
        ws_subscribe,
        ws_presets,
        ws_history,
        ws_start_cook,
        ws_stop_cook,
        ws_start_rest,
        ws_dismiss_alert,
    ):
        websocket_api.async_register_command(hass, command)


def _hub(hass: HomeAssistant) -> CookHub | None:
    entries: list[CookConfigEntry] = hass.config_entries.async_loaded_entries(DOMAIN)
    return entries[0].runtime_data if entries else None


def _not_set_up(connection: websocket_api.ActiveConnection, msg_id: int) -> None:
    connection.send_error(msg_id, "not_found", "Inkbird Cook is not set up")


def snapshot(hub: CookHub) -> dict[str, Any]:
    """Everything the card shows, except the graph history."""
    station = hub.station
    now = time.time()
    probes = []
    for probe, cook in hub.cooks.items():
        temps = station.temps[probe - 1]
        status = station.status[probe - 1] if station.status else None
        batteries = station.batteries
        probes.append(
            {
                "probe": probe,
                "food_c": temps.food_c if station.connected else None,
                "ambient_c": temps.ambient_c if station.connected else None,
                # Unknown dock state (the station has not reported it yet) counts as in use.
                "connected": station.connected and (status is None or status.connected),
                "charging": bool(status and status.charging),
                "battery": batteries.probes[probe - 1] if batteries else None,
                "phase": cook.phase.value,
                "settings": _settings_dict(cook.settings),
                "started_at": cook.started_at,
                "ready_at": cook.ready_at,
                "rest_started_at": cook.rest_started_at,
                "rest_ends_at": cook.rest_ends_at,
                "peak_c": cook.peak_c,
                "eta": cook.eta(now),
                "sample": list(cook.history[-1]) if cook.history else None,
            }
        )
    return {
        "connected": station.connected,
        "station_battery": station.batteries.station if station.batteries else None,
        "probes": probes,
        "alerts": [
            {
                "id": item.id,
                "probe": item.alert.probe,
                "kind": item.alert.kind.value,
                "at": item.alert.at,
                "temp_c": item.alert.temp_c,
                "message": item.message,
            }
            for item in hub.alerts
        ],
    }


def _settings_dict(settings: CookSettings | None) -> dict[str, Any] | None:
    if settings is None:
        return None
    return {
        "target_c": settings.target_c,
        "label": settings.label,
        "food": settings.food,
        "doneness": settings.doneness,
        "pre_alarm_c": settings.pre_alarm_c,
        "ambient_min_c": settings.ambient_min_c,
        "ambient_max_c": settings.ambient_max_c,
        "rest_minutes": settings.rest_minutes,
    }


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/subscribe"})
@callback
def ws_subscribe(
    hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]
) -> None:
    """Send a snapshot now and after every change."""
    if _hub(hass) is None:
        _not_set_up(connection, msg["id"])
        return

    @callback
    def send() -> None:
        hub = _hub(hass)
        if hub is not None:
            connection.send_message(websocket_api.event_message(msg["id"], snapshot(hub)))

    connection.subscriptions[msg["id"]] = async_dispatcher_connect(hass, SIGNAL_UPDATED, send)
    connection.send_result(msg["id"])
    send()


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/presets"})
@callback
def ws_presets(
    hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]
) -> None:
    """The food presets."""
    connection.send_result(msg["id"], {"foods": presets.as_dict()})


@websocket_api.websocket_command(
    {vol.Required("type"): f"{DOMAIN}/history", vol.Required("probe"): PROBE}
)
@callback
def ws_history(
    hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]
) -> None:
    """Logged readings for the graph."""
    if (hub := _hub(hass)) is None:
        _not_set_up(connection, msg["id"])
        return
    connection.send_result(msg["id"], {"samples": [list(s) for s in hub.history(msg["probe"])]})


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/start_cook",
        vol.Required("probe"): PROBE,
        vol.Required("target_c"): TEMP_C,
        vol.Optional("label", default=""): vol.All(str, vol.Length(max=40)),
        vol.Optional("food", default=""): str,
        vol.Optional("doneness", default=""): str,
        vol.Optional("pre_alarm_c", default=0.0): vol.All(
            vol.Coerce(float), vol.Range(min=0, max=30)
        ),
        vol.Optional("ambient_min_c", default=None): OPTIONAL_TEMP_C,
        vol.Optional("ambient_max_c", default=None): OPTIONAL_TEMP_C,
        vol.Optional("rest_minutes", default=0): vol.All(
            vol.Coerce(int), vol.Range(min=0, max=240)
        ),
    }
)
@websocket_api.async_response
async def ws_start_cook(
    hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]
) -> None:
    """Start a cook, or change the running one."""
    if (hub := _hub(hass)) is None:
        _not_set_up(connection, msg["id"])
        return
    low, high = msg["ambient_min_c"], msg["ambient_max_c"]
    if low is not None and high is not None and low >= high:
        connection.send_error(msg["id"], "invalid", "The ambient minimum must be below the maximum")
        return
    settings = CookSettings(
        target_c=msg["target_c"],
        label=msg["label"].strip(),
        food=msg["food"],
        doneness=msg["doneness"],
        pre_alarm_c=msg["pre_alarm_c"],
        ambient_min_c=low,
        ambient_max_c=high,
        rest_minutes=msg["rest_minutes"],
    )
    try:
        await hub.start_cook(msg["probe"], settings)
    except HomeAssistantError as err:
        connection.send_error(msg["id"], "station_alarm", str(err))
        return
    connection.send_result(msg["id"], {})


@websocket_api.websocket_command(
    {vol.Required("type"): f"{DOMAIN}/stop_cook", vol.Required("probe"): PROBE}
)
@websocket_api.async_response
async def ws_stop_cook(
    hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]
) -> None:
    """End the cook on a probe."""
    if (hub := _hub(hass)) is None:
        _not_set_up(connection, msg["id"])
        return
    try:
        await hub.stop_cook(msg["probe"])
    except HomeAssistantError as err:
        connection.send_error(msg["id"], "station_alarm", str(err))
        return
    connection.send_result(msg["id"], {})


@websocket_api.websocket_command(
    {vol.Required("type"): f"{DOMAIN}/start_rest", vol.Required("probe"): PROBE}
)
@callback
def ws_start_rest(
    hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]
) -> None:
    """Start the rest timer."""
    if (hub := _hub(hass)) is None:
        _not_set_up(connection, msg["id"])
        return
    hub.start_rest(msg["probe"])
    connection.send_result(msg["id"], {})


@websocket_api.websocket_command(
    {vol.Required("type"): f"{DOMAIN}/dismiss_alert", vol.Optional("alert_id"): str}
)
@callback
def ws_dismiss_alert(
    hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]
) -> None:
    """Dismiss one alert, or all of them."""
    if (hub := _hub(hass)) is None:
        _not_set_up(connection, msg["id"])
        return
    if not hub.dismiss_alert(msg.get("alert_id")):
        connection.send_error(msg["id"], "not_found", "No such alert")
        return
    connection.send_result(msg["id"], {})
