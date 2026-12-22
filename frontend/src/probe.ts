import type { Food, ProbeView, Sample } from "./types";

export const PROBE_COLORS = ["#ff6a3d", "#3f9cff", "#34d27b", "#b27dff"];

export function probeColor(probe: number): string {
  return PROBE_COLORS[(probe - 1) % PROBE_COLORS.length];
}

/** The cook label, else food and doneness, else "Probe N". */
export function probeLabel(p: ProbeView, foods: Food[]): string {
  const s = p.settings;
  if (s?.label) return s.label;
  const food = s?.food ? foods.find((f) => f.id === s.food) : undefined;
  if (food) {
    const doneness = food.doneness.find((d) => d.id === s!.doneness);
    return doneness && food.doneness.length > 1 ? `${food.name} · ${doneness.name}` : food.name;
  }
  return s ? `Probe ${p.probe} cook` : `Probe ${p.probe}`;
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
