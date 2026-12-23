// The preview page: the real card with a fake `hass` and a made-up cook.
// URL options: ?unit=C for °C, ?open=N for the detail view of probe N,
// ?setup=N for the setup of probe N, ?sound=0 to turn the alarm sound off,
// ?w=1280&h=672 to frame the card area of a screen (the view scrolls inside
// it; set the browser to w × h+56, plus 256 px with ?sidebar=1),
// ?stationfail=1 to fail the station alarm on start_cook, ?offline=1 for an
// asleep station with all probes in the dock, ?latency=N for the round trip
// of each command in ms (80 by default), ?perf=1 for 4 cooks with 12 h of
// samples each.
//
// For scripts (sim/buttons.ts), `window.sim` records every command the card
// sends and lets a script change the station and push a snapshot.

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
let connected = !params.has("offline");
if (params.has("perf")) {
  alerts = [];
  for (const p of probes) {
    history[p.probe] = rise(f(40), f(200), 12 * 60, f(250), 0.5);
    const last = history[p.probe].at(-1)!;
    Object.assign(p, {
      ...empty,
      phase: "cooking",
      charging: false,
      food_c: last[1],
      ambient_c: last[2],
      settings: { ...probes[0].settings!, ambient_min_c: f(225), ambient_max_c: f(275) },
      started_at: history[p.probe][0][0],
      eta: now + 30 * 60,
      sample: last,
    });
  }
}
if (params.has("offline")) {
  alerts = [];
  for (const p of probes) {
    Object.assign(p, { ...empty, food_c: null, ambient_c: null, charging: true, battery: 100, phase: "idle" });
    Object.assign(p, { settings: null, started_at: null, sample: null });
  }
}

function snapshot(): Snapshot {
  return { connected, station_battery: 97, probes: structuredClone(probes), alerts: structuredClone(alerts) };
}

function publish(): void {
  const s = snapshot();
  for (const l of listeners) l(s);
}

/** One command the card sent: when, what, and how the fake server answered. */
interface Call {
  at: number;
  message: Record<string, unknown>;
  answeredAt?: number;
  error?: { code: string; message: string };
}

const calls: Call[] = [];
let latency = Number(params.get("latency") ?? 80);
/** One-shot errors by command type, for scripts. */
const failNext = new Map<string, { code: string; message: string }>();
if (params.has("stationfail")) failNext.set("inkbird_cook/start_cook", { code: "station_alarm", message: "Saved, but the station did not take the alarm. It may be asleep." });

async function callWS<T>(message: Record<string, unknown>): Promise<T> {
  const call: Call = { at: performance.now(), message: structuredClone(message) };
  calls.push(call);
  await new Promise((r) => setTimeout(r, latency));
  try {
    const result = await serve<T>(message);
    call.answeredAt = performance.now();
    return result;
  } catch (err) {
    call.answeredAt = performance.now();
    call.error = err as Call["error"];
    throw err;
  }
}

// The commands as the integration answers them (custom_components/inkbird_cook/websocket.py).
async function serve<T>(message: Record<string, unknown>): Promise<T> {
  const failure = failNext.get(String(message.type));
  // station_alarm: the change is saved; only writing the station's alarm failed.
  if (failure) {
    if (!params.has("stationfail")) failNext.delete(String(message.type));
    if (failure.code !== "station_alarm") throw failure;
    await apply(message);
    throw failure;
  }
  return apply(message);
}

async function apply<T>(message: Record<string, unknown>): Promise<T> {
  const probe = probes.find((p) => p.probe === message.probe);
  switch (message.type) {
    case "inkbird_cook/presets":
      return presets as T;
    case "inkbird_cook/history":
      return { samples: structuredClone(history[message.probe as number]) } as T;
    case "inkbird_cook/start_cook": {
      const m = message as unknown as StartCook;
      if (!probe) throw { code: "not_found", message: "No such probe." };
      if (m.ambient_min_c !== undefined && m.ambient_max_c !== undefined && m.ambient_min_c >= m.ambient_max_c) {
        throw { code: "invalid", message: "The ambient minimum must be below the maximum" };
      }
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
      if (probe.phase === "idle" || probe.phase === "done") {
        Object.assign(probe, { ...empty, phase: "cooking", started_at: Math.floor(Date.now() / 1000) });
      }
      publish();
      return {} as T;
    }
    case "inkbird_cook/stop_cook":
      if (probe) Object.assign(probe, { ...empty, phase: "idle", settings: null, started_at: null });
      alerts = alerts.filter((a) => a.probe !== message.probe);
      publish();
      return {} as T;
    case "inkbird_cook/start_rest": {
      const t = Math.floor(Date.now() / 1000);
      if (probe && ["cooking", "almost", "ready"].includes(probe.phase)) {
        Object.assign(probe, { phase: "resting", rest_started_at: t, rest_ends_at: t + (probe.settings?.rest_minutes ?? 0) * 60, peak_c: null });
      }
      publish();
      return {} as T;
    }
    case "inkbird_cook/dismiss_alert": {
      const kept = message.alert_id ? alerts.filter((a) => a.id !== message.alert_id) : [];
      if (message.alert_id && kept.length === alerts.length) throw { code: "not_found", message: "No such alert" };
      alerts = kept;
      publish();
      return {} as T;
    }
  }
  throw { code: "unknown_command", message: "Unknown command." };
}

// A socket that drops and comes back, as after a Home Assistant restart: the
// subscriptions go with the old socket, and the integration may still be loading.
const readyListeners = new Set<() => void>();
let notLoaded = 0;
let subscribes = 0;
function reconnect(subscribesBeforeLoaded = 0): void {
  listeners.clear();
  notLoaded = subscribesBeforeLoaded;
  for (const l of readyListeners) l();
}

const hass: HomeAssistant = {
  config: { unit_system: { temperature: params.get("unit") === "C" ? "°C" : "°F" } },
  connection: {
    async subscribeMessage<T>(callback: (m: T) => void) {
      subscribes++;
      if (notLoaded > 0) {
        notLoaded--;
        throw { code: "unknown_command", message: "Unknown command." };
      }
      const l = callback as unknown as (s: Snapshot) => void;
      listeners.add(l);
      setTimeout(publish, 50);
      return async () => void listeners.delete(l);
    },
    addEventListener(event, listener) {
      if (event === "ready") readyListeners.add(listener);
    },
    removeEventListener(event, listener) {
      if (event === "ready") readyListeners.delete(listener);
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

// A new 15 s sample on every probe with a reading, then a snapshot: what the
// integration sends each time it logs.
function tick(): void {
  for (const p of probes) {
    if (p.food_c === null && p.ambient_c === null) continue;
    const last = p.sample?.[0] ?? Math.floor(Date.now() / 1000) - 15;
    p.sample = [last + 15, p.food_c, p.ambient_c];
    (history[p.probe] ??= []).push(p.sample);
  }
  publish();
}

const sim = {
  calls,
  probes,
  get alerts() {
    return alerts;
  },
  set alerts(value: AlertView[]) {
    alerts = value;
  },
  get connected() {
    return connected;
  },
  set connected(value: boolean) {
    connected = value;
  },
  get latency() {
    return latency;
  },
  set latency(ms: number) {
    latency = ms;
  },
  failNext,
  reconnect,
  get subscribers() {
    return listeners.size;
  },
  get subscribes() {
    return subscribes;
  },
  snapshot,
  publish,
  tick,
  card,
  hass,
};
(window as unknown as { sim: typeof sim }).sim = sim;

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
