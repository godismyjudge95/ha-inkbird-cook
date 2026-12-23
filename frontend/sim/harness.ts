// The preview page: the real card with a fake `hass` and a made-up cook.
// URL options: ?unit=C for °C, ?open=N for the detail view of probe N,
// ?setup=N for the setup of probe N, ?sound=0 to turn the alarm sound off,
// ?w=1280&h=672 to frame the card area of a screen (the view scrolls inside
// it; set the browser to w × h+56, plus 256 px with ?sidebar=1),
// ?stationfail=1 to fail the station alarm on start_cook, ?offline=1 for an
// asleep station with all probes in the dock.

import "./icons";
import "../src/card";
import type { HomeAssistant } from "../src/ha-types";
import type { AlertView, ProbeView, Sample, Snapshot, StartCook } from "../src/types";
import presets from "./presets.json";

const params = new URLSearchParams(location.search);
const now = Math.floor(Date.now() / 1000);
const f = (v: number) => ((v - 32) * 5) / 9;

// A food temperature that rises towards `to`, slower as it gets close, with a little noise.
function rise(from: number, to: number, minutes: number, amb: number, gapAt?: number): Sample[] {
  const n = Math.floor((minutes * 60) / 15);
  const out: Sample[] = [];
  for (let i = 0; i <= n; i++) {
    const k = i / n;
    const food = from + (to - from) * (1 - Math.exp(-2.2 * k)) / (1 - Math.exp(-2.2));
    const t = now - (n - i) * 15;
    const missing = gapAt !== undefined && i > gapAt * n && i < gapAt * n + 8;
    out.push([t, missing ? null : food + Math.sin(i / 3) * 0.05, amb + Math.sin(i / 17) * 4 + Math.sin(i / 5)]);
  }
  return out;
}

const history: Record<number, Sample[]> = {
  1: rise(f(38), f(118), 40, f(250), 0.5),
  2: rise(f(40), f(206), 8 * 60, f(255)).map((s, i, all) => (i > all.length - 30 ? [s[0], s[1], f(80)] : s)),
  3: [],
  4: rise(f(68), f(70), 30, f(72)),
};

const empty = {
  ready_at: null,
  rest_started_at: null,
  rest_ends_at: null,
  peak_c: null,
  eta: null,
};

const probes: ProbeView[] = [
  {
    ...empty,
    probe: 1,
    food_c: f(118),
    ambient_c: f(250),
    connected: true,
    charging: false,
    battery: 86,
    phase: "cooking",
    settings: {
      target_c: 57.22,
      label: "",
      food: "beef_steak",
      doneness: "medium_rare",
      pre_alarm_c: f(37),
      ambient_min_c: f(225),
      ambient_max_c: f(275),
      rest_minutes: 10,
    },
    started_at: history[1][0][0],
    eta: now + 14 * 60,
    sample: history[1].at(-1)!,
  },
  {
    ...empty,
    probe: 2,
    food_c: f(205),
    ambient_c: f(80),
    connected: true,
    charging: false,
    battery: 42,
    phase: "resting",
    settings: {
      target_c: 95,
      label: "Brisket",
      food: "beef_brisket",
      doneness: "tender",
      pre_alarm_c: f(37),
      ambient_min_c: null,
      ambient_max_c: null,
      rest_minutes: 60,
    },
    started_at: history[2][0][0],
    ready_at: now - 30 * 60,
    rest_started_at: now - 52 * 60 - 28,
    rest_ends_at: now + 7 * 60 + 32,
    peak_c: f(206),
    sample: history[2].at(-1)!,
  },
  {
    ...empty,
    probe: 3,
    food_c: f(71),
    ambient_c: f(71),
    connected: true,
    charging: true,
    battery: 64,
    phase: "idle",
    settings: null,
    started_at: null,
    sample: null,
  },
  {
    ...empty,
    probe: 4,
    food_c: f(70),
    ambient_c: f(72),
    connected: true,
    charging: false,
    battery: 91,
    phase: "idle",
    settings: null,
    started_at: null,
    sample: history[4].at(-1)!,
  },
];

let alerts: AlertView[] = [
  { id: "a1", probe: 2, kind: "target", at: now - 30 * 60, temp_c: 95, message: "Brisket reached 203°F" },
];

const listeners = new Set<(s: Snapshot) => void>();
if (params.has("offline")) {
  alerts = [];
  for (const p of probes) {
    Object.assign(p, { ...empty, food_c: null, ambient_c: null, charging: true, battery: 100, phase: "idle" });
    Object.assign(p, { settings: null, started_at: null, sample: null });
  }
}

function publish(): void {
  const snapshot: Snapshot = {
    connected: !params.has("offline"),
    station_battery: 97,
    probes: structuredClone(probes),
    alerts: [...alerts],
  };
  for (const l of listeners) l(snapshot);
}

async function callWS<T>(message: Record<string, unknown>): Promise<T> {
  await new Promise((r) => setTimeout(r, 80));
  const probe = probes.find((p) => p.probe === message.probe);
  switch (message.type) {
    case "inkbird_cook/presets":
      return presets as T;
    case "inkbird_cook/history":
      return { samples: structuredClone(history[message.probe as number]) } as T;
    case "inkbird_cook/start_cook": {
      const m = message as unknown as StartCook;
      if (!probe) throw { code: "not_found", message: "No such probe." };
      probe.settings = {
        target_c: m.target_c,
        label: m.label ?? "",
        food: m.food ?? "",
        doneness: m.doneness ?? "",
        pre_alarm_c: m.pre_alarm_c ?? 0,
        ambient_min_c: m.ambient_min_c ?? null,
        ambient_max_c: m.ambient_max_c ?? null,
        rest_minutes: m.rest_minutes ?? 0,
      };
      if (probe.phase === "idle") {
        probe.phase = "cooking";
        probe.started_at = Math.floor(Date.now() / 1000);
      }
      publish();
      if (params.has("stationfail")) throw { code: "station_alarm", message: "Saved, but the station did not take the alarm. It may be asleep." };
      return {} as T;
    }
    case "inkbird_cook/stop_cook":
      if (probe) Object.assign(probe, { ...empty, phase: "idle", settings: null, started_at: null });
      publish();
      return {} as T;
    case "inkbird_cook/start_rest":
      if (probe) Object.assign(probe, { phase: "resting", rest_started_at: now, rest_ends_at: now + (probe.settings?.rest_minutes ?? 0) * 60 });
      publish();
      return {} as T;
    case "inkbird_cook/dismiss_alert":
      alerts = message.alert_id ? alerts.filter((a) => a.id !== message.alert_id) : [];
      publish();
      return {} as T;
  }
  throw { code: "unknown_command", message: "Unknown command." };
}

const hass: HomeAssistant = {
  config: { unit_system: { temperature: params.get("unit") === "C" ? "°C" : "°F" } },
  connection: {
    async subscribeMessage<T>(callback: (m: T) => void) {
      const l = callback as unknown as (s: Snapshot) => void;
      listeners.add(l);
      setTimeout(publish, 50);
      return async () => void listeners.delete(l);
    },
  },
  callWS,
};

const card = document.createElement("inkbird-cook-card") as HTMLElement & {
  hass?: HomeAssistant;
  setConfig(config: Record<string, unknown>): void;
};
card.setConfig({ type: "custom:inkbird-cook-card", alarm_sound: params.get("sound") !== "0" });
// As Home Assistant does for the card of a panel view.
(card as unknown as { isPanel: boolean }).isPanel = true;
card.hass = hass;
const view = document.getElementById("view")!;
view.append(card);

if (params.get("sidebar") === "1") {
  document.body.classList.add("with-sidebar");
  document.querySelector<HTMLElement>(".sidebar")!.hidden = false;
}
if (params.has("w") && params.has("h")) {
  document.body.classList.add("framed");
  view.style.width = `${params.get("w")}px`;
  view.style.height = `${params.get("h")}px`;
}

// For automated checks: how far the card area scrolls, in px.
(window as unknown as { overflow(): { x: number; y: number } }).overflow = () => {
  const scroller = document.body.classList.contains("framed") ? view : document.documentElement;
  return { x: scroller.scrollWidth - scroller.clientWidth, y: scroller.scrollHeight - scroller.clientHeight };
};

// Opens a view through the card's own tiles, as a tap would.
async function openFromUrl(): Promise<void> {
  const target = params.get("open") ?? params.get("setup");
  if (!target) return;
  for (let i = 0; i < 50; i++) {
    const root = card.shadowRoot;
    const tiles = root?.querySelectorAll<HTMLElement>(".tile");
    if (tiles?.length === 4) {
      const tile = tiles[Number(target) - 1];
      if (params.has("setup")) tile.querySelector<HTMLElement>(".set")?.click();
      else tile.click();
      return;
    }
    await new Promise((r) => setTimeout(r, 50));
  }
}
void openFromUrl();
