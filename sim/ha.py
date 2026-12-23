"""A real Home Assistant for the simulator, from this repository's `.venv`.

`SimHomeAssistant` writes a small configuration to `sim/.ha/`, links this
integration and the simulator phone into it, and runs `hass` as a child process.
It onboards a user, adds Inkbird Cook through its config flow (against the fake
station), sets the alert options, and makes the "Cook" dashboard at
/mobile-home/cook, the path that the alerts open.

Some core integrations that Home Assistant always loads (camera, tts, ffmpeg) need
Python packages that the test requirements do not have. They fail to load; Inkbird
Cook does not use them.
"""

from __future__ import annotations

import asyncio
from collections.abc import Callable
import contextlib
import json
import logging
import os
from pathlib import Path
import shutil
import signal
import sys
import time
from typing import Any

import aiohttp

LOG = logging.getLogger("sim.ha")
SIM = Path(__file__).resolve().parent
ROOT = SIM.parent
VENV_HASS = ROOT / ".venv" / "bin" / "hass"
VENV_PYTHON = ROOT / ".venv" / "bin" / "python"
CONFIG_DIR = SIM / ".ha"
# `hass`, but the process ends with os._exit once Home Assistant has stopped and saved.
# On Python 3.14 the interpreter's own clean-up after Home Assistant segfaults
# (in finalize_modules), and macOS then shows a crash report for each stop.
RUN_HASS = (
    "import os, sys; from homeassistant.__main__ import main; code = main(); "
    "sys.stdout.flush(); sys.stderr.flush(); os._exit(code)"
)

PORT = 8126
USERNAME = "sim"
PASSWORD = "sim-password"
DASHBOARD = "mobile-home"
VIEW = "cook"
PHONE_SERVICE = "mobile_app_sim_phone"
STORE_KEY = "inkbird_cook.cooks"

CONFIGURATION = """\
homeassistant:
  name: Inkbird Cook simulator
  unit_system: {unit_system}
  time_zone: America/Chicago
  latitude: 41.88
  longitude: -87.63
  elevation: 180
  currency: USD
  country: US
  language: en
frontend:
config:
sim_phone:
logger:
  default: warning
  logs:
    custom_components.inkbird_cook: debug
    # Core integrations whose Python packages the test venv does not have.
    homeassistant.setup: critical
    homeassistant.loader: error
"""


class HomeAssistantError(Exception):
    """Home Assistant answered with an error."""


class SimHomeAssistant:
    """One Home Assistant process with its configuration directory."""

    def __init__(self, config_dir: Path = CONFIG_DIR, port: int = PORT) -> None:
        self.config_dir = config_dir
        self.port = port
        self.url = f"http://127.0.0.1:{port}"
        # The frontend uses its own origin as the OAuth client id.
        self.client_id = f"{self.url}/"
        self.tokens: dict[str, Any] = {}
        self._process: asyncio.subprocess.Process | None = None
        self._http: aiohttp.ClientSession | None = None

    # -- files ---------------------------------------------------------------------

    def prepare(self, fresh: bool, unit_system: str = "us_customary") -> None:
        """Write the configuration. `fresh` starts from an empty Home Assistant."""
        if fresh and self.config_dir.exists():
            shutil.rmtree(self.config_dir)
        components = self.config_dir / "custom_components"
        components.mkdir(parents=True, exist_ok=True)
        for name, source in (
            ("inkbird_cook", ROOT / "custom_components" / "inkbird_cook"),
            ("sim_phone", SIM / "sim_phone"),
        ):
            link = components / name
            if not link.is_symlink():
                link.symlink_to(source)
        (self.config_dir / "configuration.yaml").write_text(
            CONFIGURATION.format(unit_system=unit_system)
        )
        self._write_http_store()

    def _write_http_store(self) -> None:
        """The port and address, where Home Assistant keeps them since 2026.10.

        `http:` in YAML would be moved here at the first start, and the frontend
        would then ask to confirm the new server settings.
        """
        config = {
            "server_port": self.port,
            "server_host": ["127.0.0.1"],
            "cors_allowed_origins": ["https://cast.home-assistant.io"],
            "login_attempts_threshold": -1,
            "ip_ban_enabled": True,
            "ssl_profile": "modern",
            "use_x_frame_options": True,
            "created_at": "2026-01-01T00:00:00+00:00",
            "error": None,
            "error_message": None,
        }
        store = {
            "version": 2,
            "minor_version": 2,
            "key": "http",
            "data": {"stable": config, "pending": None, "yaml_migration_done": True},
        }
        path = self.config_dir / ".storage" / "http"
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(json.dumps(store, indent=2))

    @property
    def store_path(self) -> Path:
        return self.config_dir / ".storage" / STORE_KEY

    def read_store(self) -> dict[str, Any] | None:
        """The saved cooks, or None before the first save."""
        if not self.store_path.exists():
            return None
        return json.loads(self.store_path.read_text())["data"]

    def write_store(self, data: dict[str, Any]) -> None:
        """Replace the saved cooks. Home Assistant must be stopped."""
        if self.running:
            raise RuntimeError("Stop Home Assistant before writing its storage")
        self.store_path.parent.mkdir(parents=True, exist_ok=True)
        store = {"version": 1, "minor_version": 1, "key": STORE_KEY, "data": data}
        self.store_path.write_text(json.dumps(store, indent=2))

    @property
    def log_path(self) -> Path:
        return self.config_dir / "home-assistant.log"

    def log_lines(self, logger: str = "custom_components.inkbird_cook") -> list[str]:
        """Lines of the Home Assistant log from one logger."""
        if not self.log_path.exists():
            return []
        return [line for line in self.log_path.read_text().splitlines() if f"[{logger}" in line]

    # -- process -------------------------------------------------------------------

    @property
    def running(self) -> bool:
        return self._process is not None and self._process.returncode is None

    async def start(self, timeout: float = 120) -> None:
        """Start Home Assistant and wait until its API answers."""
        if not VENV_HASS.exists():
            raise RuntimeError(f"{VENV_HASS} is missing: make the .venv first (see the README)")
        with contextlib.suppress(OSError):
            _, writer = await asyncio.open_connection("127.0.0.1", self.port)
            writer.close()
            raise RuntimeError(f"Port {self.port} is in use: is another simulator running?")
        out = (self.config_dir / "hass.out").open("ab")
        self._process = await asyncio.create_subprocess_exec(
            str(VENV_PYTHON),
            "-c",
            RUN_HASS,
            "-c",
            str(self.config_dir),
            "--skip-pip",
            cwd=self.config_dir,
            stdout=out,
            stderr=asyncio.subprocess.STDOUT,
            env={**os.environ, "PYTHONUNBUFFERED": "1"},
        )
        out.close()
        self._http = aiohttp.ClientSession()
        deadline = time.monotonic() + timeout
        while time.monotonic() < deadline:
            if not self.running:
                raise RuntimeError(f"Home Assistant stopped; see {self.config_dir / 'hass.out'}")
            with contextlib.suppress(aiohttp.ClientError):
                async with self._http.get(f"{self.url}/manifest.json") as response:
                    if response.status == 200:
                        LOG.info("Home Assistant answers on %s", self.url)
                        return
            await asyncio.sleep(0.5)
        raise TimeoutError("Home Assistant did not start")

    async def stop(self) -> None:
        """Stop Home Assistant the way a restart does, so it saves its storage."""
        if self._http:
            await self._http.close()
            self._http = None
        if not self.running:
            return
        assert self._process
        self._process.send_signal(signal.SIGTERM)
        try:
            await asyncio.wait_for(self._process.wait(), 60)
        except TimeoutError:
            self._process.kill()
            await self._process.wait()
        self._process = None

    # -- auth ----------------------------------------------------------------------

    async def sign_in(self) -> dict[str, Any]:
        """Onboard on first start, else log in. Returns the frontend's token data."""
        # After the onboarding, Home Assistant no longer serves this view (404).
        assert self._http
        async with self._http.get(f"{self.url}/api/onboarding") as response:
            status = await response.json() if response.status == 200 else []
        user_done = next((s["done"] for s in status if s["step"] == "user"), True)
        if not user_done:
            code = await self._post(
                "/api/onboarding/users",
                {
                    "client_id": self.client_id,
                    "name": "Sim Cook",
                    "username": USERNAME,
                    "password": PASSWORD,
                    "language": "en",
                },
                auth=False,
            )
            await self._token({"grant_type": "authorization_code", "code": code["auth_code"]})
            for step in ("core_config", "analytics"):
                await self._post(f"/api/onboarding/{step}", {})
            await self._post(
                "/api/onboarding/integration",
                {"client_id": self.client_id, "redirect_uri": f"{self.url}/?auth_callback=1"},
            )
        else:
            await self._login()
        await self._wait_running()
        return self.frontend_tokens()

    async def _wait_running(self, timeout: float = 120) -> None:
        """The API answers before all integrations are loaded; wait for those too."""
        deadline = time.monotonic() + timeout
        while (await self._get("/api/config"))["state"] != "RUNNING":
            if time.monotonic() > deadline:
                raise TimeoutError("Home Assistant did not finish its start")
            await asyncio.sleep(0.5)

    async def _login(self) -> None:
        flow = await self._post(
            "/auth/login_flow",
            {
                "client_id": self.client_id,
                "handler": ["homeassistant", None],
                "redirect_uri": f"{self.url}/?auth_callback=1",
            },
            auth=False,
        )
        result = await self._post(
            f"/auth/login_flow/{flow['flow_id']}",
            {"client_id": self.client_id, "username": USERNAME, "password": PASSWORD},
            auth=False,
        )
        await self._token({"grant_type": "authorization_code", "code": result["result"]})

    async def _token(self, form: dict[str, str]) -> None:
        assert self._http
        async with self._http.post(
            f"{self.url}/auth/token", data={**form, "client_id": self.client_id}
        ) as response:
            if response.status != 200:
                raise HomeAssistantError(await response.text())
            self.tokens = await response.json()
            self.tokens["expires"] = time.time() * 1000 + self.tokens["expires_in"] * 1000

    def frontend_tokens(self) -> dict[str, Any]:
        """What the frontend keeps in localStorage `hassTokens`."""
        return {
            "hassUrl": self.url,
            "clientId": self.client_id,
            "access_token": self.tokens["access_token"],
            "refresh_token": self.tokens["refresh_token"],
            "expires_in": self.tokens["expires_in"],
            "expires": self.tokens["expires"],
            "token_type": "Bearer",
        }

    # -- REST ----------------------------------------------------------------------

    def _headers(self, auth: bool) -> dict[str, str]:
        return {"Authorization": f"Bearer {self.tokens['access_token']}"} if auth else {}

    async def _get(self, path: str, auth: bool = True) -> Any:
        assert self._http
        async with self._http.get(f"{self.url}{path}", headers=self._headers(auth)) as response:
            if response.status >= 400:
                raise HomeAssistantError(f"GET {path}: {response.status} {await response.text()}")
            return await response.json()

    async def _post(self, path: str, data: dict[str, Any], auth: bool = True) -> Any:
        assert self._http
        async with self._http.post(
            f"{self.url}{path}", json=data, headers=self._headers(auth)
        ) as response:
            if response.status >= 400:
                raise HomeAssistantError(f"POST {path}: {response.status} {await response.text()}")
            return await response.json()

    async def config_flow(self, data: dict[str, Any]) -> dict[str, Any]:
        """Run the Inkbird Cook config flow. Returns the last step."""
        flow = await self._post("/api/config/config_entries/flow", {"handler": "inkbird_cook"})
        return await self._post(f"/api/config/config_entries/flow/{flow['flow_id']}", data)

    async def entry_id(self) -> str | None:
        entries = await self._get("/api/config/config_entries/entry?domain=inkbird_cook")
        return entries[0]["entry_id"] if entries else None

    async def options_flow(self, entry_id: str, data: dict[str, Any]) -> dict[str, Any]:
        flow = await self._post("/api/config/config_entries/options/flow", {"handler": entry_id})
        return await self._post(f"/api/config/config_entries/options/flow/{flow['flow_id']}", data)

    async def states(self) -> dict[str, dict[str, Any]]:
        return {s["entity_id"]: s for s in await self._get("/api/states")}

    # -- websocket -----------------------------------------------------------------

    @contextlib.asynccontextmanager
    async def websocket(self):  # type: ignore[no-untyped-def]
        assert self._http
        async with self._http.ws_connect(f"{self.url}/api/websocket") as ws:
            client = WebSocketClient(ws)
            await client.authenticate(self.tokens["access_token"])
            try:
                yield client
            finally:
                client.close()

    # -- setup ---------------------------------------------------------------------

    async def setup(self, host: str, device_id: str, local_key: str) -> None:
        """Add the integration, its options and the dashboard, unless they exist."""
        if await self.entry_id() is None:
            result = await self.config_flow(
                {"host": host, "device_id": device_id, "local_key": local_key}
            )
            if result.get("type") != "create_entry":
                raise HomeAssistantError(f"The config flow did not finish: {result}")
            entry_id = result["result"]["entry_id"]
            await self.options_flow(
                entry_id,
                {"notify_services": [PHONE_SERVICE], "speakers": [], "station_alarm": True},
            )
        async with self.websocket() as ws:
            dashboards = await ws.call({"type": "lovelace/dashboards/list"})
            if not any(d["url_path"] == DASHBOARD for d in dashboards):
                await ws.call(
                    {
                        "type": "lovelace/dashboards/create",
                        "url_path": DASHBOARD,
                        "title": "Cook",
                        "icon": "mdi:grill",
                        "mode": "storage",
                        "require_admin": False,
                        "show_in_sidebar": True,
                    }
                )
                await ws.call(
                    {
                        "type": "lovelace/config/save",
                        "url_path": DASHBOARD,
                        "config": {
                            "title": "Cook",
                            "views": [
                                {
                                    "title": "Cook",
                                    "path": VIEW,
                                    "type": "panel",
                                    "cards": [
                                        {"type": "custom:inkbird-cook-card", "alarm_sound": True}
                                    ],
                                }
                            ],
                        },
                    }
                )


class WebSocketClient:
    """Calls and subscriptions on Home Assistant's websocket API."""

    def __init__(self, ws: aiohttp.ClientWebSocketResponse) -> None:
        self._ws = ws
        self._id = 0
        self._pending: dict[int, asyncio.Future[Any]] = {}
        self._subscriptions: dict[int, Callable[[Any], None]] = {}
        self._reader: asyncio.Task | None = None

    async def authenticate(self, token: str) -> None:
        await self._ws.receive_json()  # auth_required
        await self._ws.send_json({"type": "auth", "access_token": token})
        answer = await self._ws.receive_json()
        if answer["type"] != "auth_ok":
            raise HomeAssistantError(f"Websocket auth failed: {answer}")
        self._reader = asyncio.create_task(self._read())

    def close(self) -> None:
        if self._reader:
            self._reader.cancel()

    async def _read(self) -> None:
        async for message in self._ws:
            data = json.loads(message.data)
            msg_id = data.get("id")
            if data["type"] == "event" and msg_id in self._subscriptions:
                self._subscriptions[msg_id](data["event"])
            elif data["type"] == "result" and msg_id in self._pending:
                future = self._pending.pop(msg_id)
                if data["success"]:
                    future.set_result(data.get("result"))
                else:
                    future.set_exception(HomeAssistantError(data["error"]))

    async def call(self, message: dict[str, Any]) -> Any:
        self._id += 1
        future: asyncio.Future[Any] = asyncio.get_running_loop().create_future()
        self._pending[self._id] = future
        await self._ws.send_json({**message, "id": self._id})
        return await asyncio.wait_for(future, 30)

    async def subscribe(self, message: dict[str, Any], callback: Callable[[Any], None]) -> None:
        self._id += 1
        self._subscriptions[self._id] = callback
        future: asyncio.Future[Any] = asyncio.get_running_loop().create_future()
        self._pending[self._id] = future
        await self._ws.send_json({**message, "id": self._id})
        await asyncio.wait_for(future, 30)


if __name__ == "__main__":
    sys.exit("Run sim/server.py or sim/e2e.py")
