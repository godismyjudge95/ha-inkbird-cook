"""The Wi-Fi link to the INT-14-BW station: connect, poll, reconnect, write."""

from __future__ import annotations

import asyncio
from collections.abc import Callable
import logging
import time
from typing import Any

from .codec import (
    DP_BATTERY,
    DP_STATE,
    DP_TEMPERATURES,
    POLLED_DPS,
    PROBE_COUNT,
    Batteries,
    ProbeStatus,
    ProbeTemps,
    Target,
    encode_target,
    parse_batteries,
    parse_state,
    parse_temperatures,
    target_dp,
)
from .tuya import TuyaClient, TuyaError, TuyaUnreachable

_LOGGER = logging.getLogger(__name__)

POLL_SECONDS = 5
HEARTBEAT_SECONDS = 30
# No frame for this long means the link is dead even if the socket looks open.
STALE_SECONDS = 30
# A sleeping station does not accept connections. One attempt is one TCP packet, so
# trying often finds the station within seconds of waking at almost no cost.
WAKE_RETRY_SECONDS = 3
# Backoff for other failures, such as a wrong key or a link that drops.
RETRY_MIN_SECONDS = 5
RETRY_MAX_SECONDS = 30
# Failures of the network or the station. Any other exception is a bug, logged with its
# traceback; the link still reconnects, so one bad frame does not stop it until a reload.
LINK_ERRORS = (TuyaError, OSError, TimeoutError)


class Station:
    """Latest readings from the station, and the session that delivers them."""

    def __init__(
        self,
        host: str,
        device_id: str,
        local_key: str,
        on_update: Callable[[], None],
    ) -> None:
        self._host = host
        self._device_id = device_id
        self._local_key = local_key
        self._on_update = on_update
        self._client: TuyaClient | None = None
        self.connected = False
        self.temps: list[ProbeTemps] = [ProbeTemps(None, None)] * PROBE_COUNT
        self.status: list[ProbeStatus] | None = None
        self.batteries: Batteries | None = None
        # The station sends battery and dock state only when they change, so the last
        # values are saved and restored with the cooks.
        self.last_state_dps: dict[str, Any] = {}

    def probe_reading(self, probe: int) -> tuple[float | None, float | None, bool]:
        """Food °C, ambient °C, and whether the probe is out of the dock and reporting."""
        temps = self.temps[probe - 1]
        status = self.status[probe - 1] if self.status else None
        in_use = self.connected and (status is None or (status.connected and not status.charging))
        if not in_use:
            return None, None, False
        return temps.food_c, temps.ambient_c, True

    def docked(self, probe: int) -> bool | None:
        """True in the dock, False out of it and reporting, None when not known.

        A probe that has not reconnected yet (just after the station wakes) is
        neither: it reports "not connected" for a moment while it sits in the dock.
        """
        status = self.status[probe - 1] if self.connected and self.status else None
        if status is None:
            return None
        if status.charging:
            return True
        return False if status.connected else None

    async def run(self) -> None:
        """Keep a session open until cancelled."""
        delay = RETRY_MIN_SECONDS
        while True:
            client = TuyaClient(self._host, self._device_id, self._local_key)
            try:
                await client.connect()
            except TuyaUnreachable:
                await client.close()
                await asyncio.sleep(WAKE_RETRY_SECONDS)
                continue
            except Exception as err:
                _log_failure("Station handshake failed", err, _LOGGER.debug)
                await client.close()
                await asyncio.sleep(delay)
                delay = min(delay * 2, RETRY_MAX_SECONDS)
                continue
            try:
                self._client = client
                self._set_connected(True)
                delay = RETRY_MIN_SECONDS
                async with asyncio.TaskGroup() as group:
                    group.create_task(client.read_forever(self._handle_dps))
                    group.create_task(self._poll(client))
            except* Exception as errors:
                level = _LOGGER.warning if self.connected else _LOGGER.debug
                for err in errors.exceptions:
                    _log_failure("Station link failed", err, level)
            finally:
                self._client = None
                await client.close()
                self._set_connected(False)
            await asyncio.sleep(delay)
            delay = min(delay * 2, RETRY_MAX_SECONDS)

    async def set_target(self, probe: int, target: Target) -> None:
        """Set (or, with no limits, clear) the alarm the station sounds for `probe`."""
        if self._client is None:
            raise TuyaError("The station is not connected")
        await self._client.set_dps({target_dp(probe): encode_target(target)})

    async def _poll(self, client: TuyaClient) -> None:
        await client.query()
        # The query answer has no temperatures, so ask for them at once.
        await client.refresh(POLLED_DPS)
        last_heartbeat = time.monotonic()
        while True:
            await asyncio.sleep(POLL_SECONDS)
            now = time.monotonic()
            if now - client.last_receive > STALE_SECONDS:
                raise TuyaError("No data from the station")
            await client.refresh(POLLED_DPS)
            if now - last_heartbeat >= HEARTBEAT_SECONDS:
                await client.heartbeat()
                last_heartbeat = now

    def restore(self, state_dps: dict[str, Any]) -> None:
        """Battery and dock state saved before a restart."""
        self._apply(state_dps)

    def _handle_dps(self, dps: dict[str, Any]) -> None:
        _LOGGER.debug("Station data: %s", dps)
        if self._apply(dps):
            self._notify()

    def _apply(self, dps: dict[str, Any]) -> bool:
        changed = False
        if DP_TEMPERATURES in dps and (temps := parse_temperatures(dps[DP_TEMPERATURES])):
            self.temps, changed = temps, True
        if DP_STATE in dps and (status := parse_state(dps[DP_STATE])):
            self.status, changed = status, True
            self.last_state_dps[DP_STATE] = dps[DP_STATE]
        if DP_BATTERY in dps and (batteries := parse_batteries(dps[DP_BATTERY])):
            self.batteries, changed = batteries, True
            self.last_state_dps[DP_BATTERY] = dps[DP_BATTERY]
        return changed

    def _set_connected(self, connected: bool) -> None:
        if connected != self.connected:
            self.connected = connected
            if connected:
                _LOGGER.info("Connected to the station at %s", self._host)
            self._notify()

    def _notify(self) -> None:
        """Tell the hub. A bug there is logged and does not drop a working link."""
        try:
            self._on_update()
        except Exception:
            _LOGGER.exception("Error while handling station data")


def _log_failure(message: str, err: BaseException, level: Callable[..., None]) -> None:
    if isinstance(err, LINK_ERRORS):
        level("%s: %s", message, err)
    else:
        _LOGGER.error("%s: %r", message, err, exc_info=err)
