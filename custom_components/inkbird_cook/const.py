"""Constants for Inkbird Cook."""

from typing import Final

DOMAIN: Final = "inkbird_cook"

CONF_DEVICE_ID: Final = "device_id"
CONF_LOCAL_KEY: Final = "local_key"
CONF_NOTIFY_SERVICES: Final = "notify_services"
CONF_SPEAKERS: Final = "speakers"
CONF_TTS_ENTITY: Final = "tts_entity"
CONF_STATION_ALARM: Final = "station_alarm"

# Dispatcher signal after new readings or a cook change. Entities and the card listen.
SIGNAL_UPDATED: Final = f"{DOMAIN}_updated"

STORAGE_KEY: Final = f"{DOMAIN}.cooks"
STORAGE_VERSION: Final = 1

FRONTEND_URL_BASE: Final = f"/{DOMAIN}"
CARD_FILENAME: Final = "inkbird-cook-card.js"
