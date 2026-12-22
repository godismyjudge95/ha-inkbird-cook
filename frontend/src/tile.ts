import { type TemplateResult, css, html, nothing } from "lit";
import { gauge } from "./gauge";
import { flame } from "./icons";
import { probeColor, probeLabel, startTemp } from "./probe";
import { countdown, etaText } from "./time";
import type { Food, ProbeView, Sample } from "./types";
import { type Unit, formatTemp } from "./units";

export interface TileContext {
  unit: Unit;
  foods: Food[];
  history: Sample[] | undefined;
  now: number;
  open(probe: number): void;
  setCook(probe: number): void;
}

type StatusTone = "" | "muted" | "red" | "amber" | "green";

/** The status line of a probe, its tone, and a smaller second line. */
export function status(p: ProbeView, now: number, unit: Unit): { text: string; tone: StatusTone; note?: string } {
  if (p.charging) return { text: "In dock", tone: "muted" };
  if (!p.connected) return p.phase === "idle" ? { text: "No probe", tone: "muted" } : { text: "No probe signal", tone: "red" };
  switch (p.phase) {
    case "idle":
      return { text: "Not cooking", tone: "muted" };
    case "cooking":
      return { text: etaText(p.eta, now), tone: "" };
    case "almost":
      return { text: "Almost ready", tone: "amber" };
    case "ready":
      return { text: "Ready — take it off", tone: "green" };
    case "resting": {
      const left = p.rest_ends_at === null ? "" : ` ${countdown(p.rest_ends_at - now)}`;
      const note = p.peak_c === null ? undefined : `Peak ${formatTemp(p.peak_c, unit)}°`;
      return { text: `Resting${left}`, tone: "", note };
    }
    case "done":
      return { text: "Rest done", tone: "green" };
  }
}

/** "low" below the grill range, "high" above it, "" inside or without one. */
export function ambientState(p: ProbeView): "" | "low" | "high" {
  const s = p.settings;
  if (!s || p.ambient_c === null) return "";
  if (s.ambient_max_c !== null && p.ambient_c > s.ambient_max_c) return "high";
  if (s.ambient_min_c !== null && p.ambient_c < s.ambient_min_c) return "low";
  return "";
}

export function ambientLine(p: ProbeView, unit: Unit): TemplateResult {
  const s = p.settings;
  const range =
    s && s.ambient_min_c !== null && s.ambient_max_c !== null
      ? html`<span class="range">${formatTemp(s.ambient_min_c, unit)}–${formatTemp(s.ambient_max_c, unit)}°</span>`
      : nothing;
  return html`<div class="ambient ${ambientState(p)}">
    ${flame}<span class="num">${formatTemp(p.ambient_c, unit)}°</span>${range}
  </div>`;
}

export function probeGauge(p: ProbeView, ctx: Pick<TileContext, "unit" | "history">): TemplateResult {
  const target = p.settings?.target_c ?? null;
  const live = p.connected && !p.charging;
  return html`${gauge({
    color: probeColor(p.probe),
    value: live ? p.food_c : null,
    start: startTemp(p, ctx.history),
    target,
    preAlarm: p.settings?.pre_alarm_c ?? 0,
    main: live ? `${formatTemp(p.food_c, ctx.unit)}°` : "—",
    sub: target === null ? "No target" : `Target ${formatTemp(target, ctx.unit)}°`,
    pulse: p.phase === "ready",
  })}`;
}

export function tile(p: ProbeView, ctx: TileContext): TemplateResult {
  const st = status(p, ctx.now, ctx.unit);
  const dim = p.charging || (!p.connected && p.phase === "idle");
  const open = () => ctx.open(p.probe);
  return html`<div
    class="tile ${dim ? "dim" : ""} ${p.phase}"
    style="--c:${probeColor(p.probe)}"
    role="button"
    tabindex="0"
    aria-label=${`Probe ${p.probe} details`}
    @click=${open}
    @keydown=${(e: KeyboardEvent) => (e.key === "Enter" || e.key === " ") && open()}
  >
    <div class="tile-head">
      <span class="badge">${p.probe}</span>
      <span class="label">${probeLabel(p, ctx.foods)}</span>
      ${p.battery !== null ? html`<span class="batt num">${p.battery}%</span>` : nothing}
    </div>
    <div class="tile-gauge">${probeGauge(p, ctx)}</div>
    ${ambientLine(p, ctx.unit)}
    <div class="status ${st.tone} num">${st.text}</div>
    ${st.note ? html`<div class="status-note num">${st.note}</div>` : nothing}
    ${p.phase === "idle" && !dim
      ? html`<button
          class="btn solid set"
          @click=${(e: Event) => {
            e.stopPropagation();
            ctx.setCook(p.probe);
          }}
        >
          Set cook
        </button>`
      : nothing}
  </div>`;
}

export const tileStyles = css`
  .tile {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding: 14px 16px 16px;
    border-radius: var(--ic-radius);
    background: var(--ic-surface);
    border: 1px solid var(--ic-line);
    border-top: 4px solid var(--c);
    cursor: pointer;
    min-width: 0;
    -webkit-tap-highlight-color: transparent;
  }
  .tile:active {
    background: var(--ic-raised);
  }
  .tile.dim {
    opacity: 0.5;
  }
  .tile.ready {
    border-color: var(--ic-green);
    box-shadow: 0 0 0 2px var(--ic-green) inset;
  }
  .tile-head {
    display: flex;
    align-items: center;
    gap: 10px;
    min-height: 32px;
  }
  .label {
    flex: 1;
    min-width: 0;
    font-size: 18px;
    font-weight: 650;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .batt {
    color: var(--ic-muted);
    font-size: 14px;
  }
  /* The gauge also shrinks with the screen height, so the grid fits short
     landscape screens such as a wall tablet without a scroll. */
  .tile-gauge {
    width: min(100%, var(--gauge-max, 230px), max(150px, calc(100vh - 392px)));
    margin: 4px auto -14px;
  }
  .ambient {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    font-size: 18px;
    font-weight: 600;
    color: var(--ic-muted);
  }
  .ambient .glyph {
    width: 20px;
    height: 20px;
    color: var(--ic-amber);
  }
  .ambient .range {
    font-size: 14px;
    font-weight: 500;
    color: var(--ic-faint);
    margin-left: 4px;
  }
  .ambient.low,
  .ambient.low .range {
    color: var(--ic-amber);
  }
  .ambient.high,
  .ambient.high .range,
  .ambient.high .glyph {
    color: var(--ic-red);
  }
  .status {
    text-align: center;
    font-size: 20px;
    font-weight: 700;
    min-height: 28px;
  }
  .status-note {
    margin-top: -6px;
    text-align: center;
    font-size: 15px;
    color: var(--ic-muted);
  }
  .status.muted {
    color: var(--ic-muted);
    font-weight: 600;
  }
  .status.red {
    color: var(--ic-red);
  }
  .status.amber {
    color: var(--ic-amber);
  }
  .status.green {
    color: var(--ic-green);
  }
  .set {
    margin-top: 4px;
    width: 100%;
  }
`;
