import type { Food, ProbeView, Sample } from "./types";

export const PROBE_COLORS = ["#ff6a3d", "#3f9cff", "#34d27b", "#b27dff"];

export function probeColor(probe: number): string {
  return PROBE_COLORS[(probe - 1) % PROBE_COLORS.length];
}

/**
 * The name of a probe next to its number badge: the cook's label, else its
 * food and doneness, else the state of the probe. Never "Probe N": the badge
 * already shows the number.
 */
export function probeTitle(p: ProbeView, foods: Food[]): string {
  const s = p.settings;
  if (s?.label) return s.label;
  const food = s?.food ? foods.find((f) => f.id === s.food) : undefined;
  if (food) {
    const doneness = food.doneness.find((d) => d.id === s!.doneness);
    return doneness && food.doneness.length > 1 ? `${food.name} · ${doneness.name}` : food.name;
  }
  if (s) return "Custom cook";
  if (p.charging) return "In dock";
  if (!p.connected) return "No probe";
  return "No cook";
}

/** The mdi icon for a battery level, in steps of 10 %. */
export function batteryIcon(level: number, charging: boolean): string {
  const step = Math.min(Math.max(Math.round(level / 10) * 10, 0), 100);
  if (charging) return step === 0 ? "mdi:battery-charging-outline" : `mdi:battery-charging-${step}`;
  if (step === 0) return "mdi:battery-outline";
  return step === 100 ? "mdi:battery" : `mdi:battery-${step}`;
}

/** A fridge-cold piece of meat, for a cook with no logged start. */
const COLD_C = 4;

/** The food temperature when the cook started: where the gauge begins. */
export function startTemp(p: ProbeView, history: Sample[] | undefined): number {
  const from = p.started_at ?? -Infinity;
  const first = history?.find((s) => s[0] >= from && s[1] !== null);
  if (first) return first[1]!;
  return Math.min(p.food_c ?? COLD_C, COLD_C);
}

export function isActive(p: ProbeView): boolean {
  return p.phase !== "idle";
}

/** A new cook needs the probe out of the dock and in range. */
export function canStart(p: ProbeView): boolean {
  return p.connected && !p.charging;
}

/** The code and message of an error from `callWS`. */
export function wsError(err: unknown): { code: string; message: string } {
  if (err && typeof err === "object") {
    const e = err as { code?: unknown; message?: unknown };
    return {
      code: typeof e.code === "string" ? e.code : "",
      message: typeof e.message === "string" && e.message ? e.message : "The request failed.",
    };
  }
  return { code: "", message: err === 3 ? "Home Assistant is offline." : "The request failed." };
}
