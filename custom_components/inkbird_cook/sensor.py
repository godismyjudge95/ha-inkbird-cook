"""Sensors: probe temperatures, cook phase, time to done, and batteries."""

from __future__ import annotations

from collections.abc import Callable
from dataclasses import dataclass
from datetime import datetime
import time
from typing import Any

from homeassistant.components.sensor import (
    SensorDeviceClass,
    SensorEntity,
    SensorEntityDescription,
    SensorStateClass,
)
from homeassistant.const import PERCENTAGE, EntityCategory, UnitOfTemperature
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.device_registry import DeviceInfo
from homeassistant.helpers.dispatcher import async_dispatcher_connect
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback
from homeassistant.util import dt as dt_util

from .codec import PROBE_COUNT
from .const import DOMAIN, SIGNAL_UPDATED
from .cook import Phase
from .hub import CookConfigEntry, CookHub


@dataclass(frozen=True, kw_only=True)
class ProbeSensorDescription(SensorEntityDescription):
    """A sensor that exists once per probe."""

    value: Callable[[CookHub, int], Any]
    needs_station: bool = True


def _food(hub: CookHub, probe: int) -> float | None:
    return hub.station.probe_reading(probe)[0]


def _ambient(hub: CookHub, probe: int) -> float | None:
    return hub.station.probe_reading(probe)[1]


def _eta(hub: CookHub, probe: int) -> datetime | None:
    eta = hub.cooks[probe].eta(time.time())
    return None if eta is None else dt_util.utc_from_timestamp(eta)


def _probe_battery(hub: CookHub, probe: int) -> int | None:
    batteries = hub.station.batteries
    return batteries.probes[probe - 1] if batteries else None


PROBE_SENSORS = (
    ProbeSensorDescription(
        key="food",
        translation_key="food",
        device_class=SensorDeviceClass.TEMPERATURE,
        state_class=SensorStateClass.MEASUREMENT,
        native_unit_of_measurement=UnitOfTemperature.CELSIUS,
        suggested_display_precision=0,
        value=_food,
    ),
    ProbeSensorDescription(
        key="ambient",
        translation_key="ambient",
        device_class=SensorDeviceClass.TEMPERATURE,
        state_class=SensorStateClass.MEASUREMENT,
        native_unit_of_measurement=UnitOfTemperature.CELSIUS,
        suggested_display_precision=0,
        value=_ambient,
    ),
    ProbeSensorDescription(
        key="phase",
        translation_key="phase",
        device_class=SensorDeviceClass.ENUM,
        options=[phase.value for phase in Phase],
        value=lambda hub, probe: hub.cooks[probe].phase.value,
        needs_station=False,
    ),
    ProbeSensorDescription(
        key="eta",
        translation_key="eta",
        device_class=SensorDeviceClass.TIMESTAMP,
        value=_eta,
        needs_station=False,
    ),
    ProbeSensorDescription(
        key="battery",
        translation_key="probe_battery",
        device_class=SensorDeviceClass.BATTERY,
        state_class=SensorStateClass.MEASUREMENT,
        native_unit_of_measurement=PERCENTAGE,
        entity_category=EntityCategory.DIAGNOSTIC,
        value=_probe_battery,
    ),
)

STATION_BATTERY = SensorEntityDescription(
    key="station_battery",
    device_class=SensorDeviceClass.BATTERY,
    state_class=SensorStateClass.MEASUREMENT,
    native_unit_of_measurement=PERCENTAGE,
    entity_category=EntityCategory.DIAGNOSTIC,
)


async def async_setup_entry(
    hass: HomeAssistant,
    entry: CookConfigEntry,
    async_add_entities: AddConfigEntryEntitiesCallback,
) -> None:
    """Add the sensors of the station."""
    hub = entry.runtime_data
    entities: list[SensorEntity] = [
        ProbeSensor(hub, description, probe)
        for probe in range(1, PROBE_COUNT + 1)
        for description in PROBE_SENSORS
    ]
    entities.append(StationBatterySensor(hub))
    async_add_entities(entities)


class CookEntity(SensorEntity):
    """Updates when the hub sends its signal."""

    _attr_has_entity_name = True
    _attr_should_poll = False

    def __init__(self, hub: CookHub, unique_suffix: str) -> None:
        self.hub = hub
        device_id = hub.entry.unique_id
        self._attr_unique_id = f"{device_id}_{unique_suffix}"
        self._attr_device_info = DeviceInfo(
            identifiers={(DOMAIN, str(device_id))},
            name="Inkbird INT-14-BW",
            manufacturer="Inkbird",
            model="INT-14-BW",
        )

    async def async_added_to_hass(self) -> None:
        """Follow the hub."""
        self.async_on_remove(
            async_dispatcher_connect(self.hass, SIGNAL_UPDATED, self._handle_update)
        )

    @callback
    def _handle_update(self) -> None:
        self.async_write_ha_state()


class ProbeSensor(CookEntity):
    """One reading of one probe."""

    entity_description: ProbeSensorDescription

    def __init__(self, hub: CookHub, description: ProbeSensorDescription, probe: int) -> None:
        super().__init__(hub, f"probe_{probe}_{description.key}")
        self.entity_description = description
        self._probe = probe
        self._attr_translation_placeholders = {"probe": str(probe)}

    @property
    def available(self) -> bool:
        """Readings need the station; cook values do not."""
        return self.hub.station.connected or not self.entity_description.needs_station

    @property
    def native_value(self) -> Any:
        """The value."""
        return self.entity_description.value(self.hub, self._probe)


class StationBatterySensor(CookEntity):
    """Battery of the station."""

    entity_description = STATION_BATTERY

    def __init__(self, hub: CookHub) -> None:
        super().__init__(hub, "station_battery")

    @property
    def available(self) -> bool:
        """Only while connected."""
        return self.hub.station.connected

    @property
    def native_value(self) -> int | None:
        """Battery %."""
        batteries = self.hub.station.batteries
        return batteries.station if batteries else None
