import { type TemplateResult, css, html, nothing } from "lit";
import { gauge } from "./gauge";
import { batteryIcon, canStart, probeColor, probeTitle, startTemp } from "./probe";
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

/** "low" below the ambient range, "high" above it, "" inside or without one. */
export function ambientState(p: ProbeView): "" | "low" | "high" {
  const s = p.settings;
  if (!s || p.ambient_c === null) return "";
  if (s.ambient_max_c !== null && p.ambient_c > s.ambient_max_c) return "high";
  if (s.ambient_min_c !== null && p.ambient_c < s.ambient_min_c) return "low";
  return "";
}

export function ambientLine(p: ProbeView, unit: Unit): TemplateResult | typeof nothing {
  if (p.ambient_c === null || p.charging) return nothing;
  const s = p.settings;
  const range =
    s && s.ambient_min_c !== null && s.ambient_max_c !== null
      ? html`<span class="range">${formatTemp(s.ambient_min_c, unit)}–${formatTemp(s.ambient_max_c, unit)}°</span>`
      : nothing;
  return html`<div class="ambient ${ambientState(p)}" title="Ambient">
    <ha-icon icon="mdi:fire"></ha-icon><span class="num">${formatTemp(p.ambient_c, unit)}°</span>${range}
  </div>`;
}

// In the dock, the gauge shows the charge instead.
export function batteryLevel(p: ProbeView): TemplateResult | typeof nothing {
  if (p.battery === null || p.charging) return nothing;
  return html`<span class="batt num" title="Probe battery">
    <ha-icon icon=${batteryIcon(p.battery, p.charging)}></ha-icon>${p.battery}%
  </span>`;
}

// The centre of the gauge: the food temperature and target, or what is in
// the way of a reading. Never a dash placeholder.
function gaugeCentre(p: ProbeView, unit: Unit): TemplateResult {
  const target = p.settings?.target_c ?? null;
  if (p.charging) {
    return html`<ha-icon class="g-icon" icon=${batteryIcon(p.battery ?? 0, true)}></ha-icon>
      ${p.battery === null ? nothing : html`<span class="g-charge num">${p.battery}%</span>`}
      <span class="g-note">Charging</span>`;
  }
  if (!p.connected) {
    return html`<ha-icon class="g-icon" icon="mdi:thermometer-off"></ha-icon><span class="g-note">No signal</span>`;
  }
  if (p.food_c === null) return html`<span class="g-note">No reading</span>`;
  return html`<span class="g-main num">${formatTemp(p.food_c, unit)}°</span>
    ${target === null ? nothing : html`<span class="g-sub num">Target ${formatTemp(target, unit)}°</span>`}`;
}

export function probeGauge(p: ProbeView, ctx: Pick<TileContext, "unit" | "history">): TemplateResult {
  const live = p.connected && !p.charging;
  return html`<div class="gauge-box">
    ${gauge({
      color: probeColor(p.probe),
      value: live ? p.food_c : null,
      start: startTemp(p, ctx.history),
      target: p.settings?.target_c ?? null,
      preAlarm: p.settings?.pre_alarm_c ?? 0,
      pulse: p.phase === "ready",
    })}
    <div class="g-centre">${gaugeCentre(p, ctx.unit)}</div>
  </div>`;
}

export function tile(p: ProbeView, ctx: TileContext): TemplateResult {
  const st = status(p, ctx.now, ctx.unit);
  const cooking = p.phase !== "idle";
  const canCook = !cooking && canStart(p);
  const open = () => ctx.open(p.probe);
  // Keys on the tile itself: Enter on its Set cook button is that button's click.
  const key = (e: KeyboardEvent) => {
    if (e.target !== e.currentTarget || (e.key !== "Enter" && e.key !== " ")) return;
    e.preventDefault();
    open();
  };
  return html`<div
    class="tile ${p.phase}"
    style="--c:${probeColor(p.probe)}"
    role="button"
    tabindex="0"
    aria-label=${`Probe ${p.probe} details`}
    @click=${open}
    @keydown=${key}
  >
    <div class="tile-head">
      <span class="badge">${p.probe}</span>
      <span class="title ${p.settings ? "" : "quiet"}">${probeTitle(p, ctx.foods)}</span>
      ${batteryLevel(p)}
    </div>
    <div class="tile-mid"><div class="tile-gauge">${probeGauge(p, ctx)}</div></div>
    <div class="tile-foot">
      ${ambientLine(p, ctx.unit)}
      ${cooking ? html`<div class="status ${st.tone} num">${st.text}</div>` : nothing}
      ${cooking && st.note ? html`<div class="status-note num">${st.note}</div>` : nothing}
      ${canCook
      ? html`<button
          class="pill primary set"
          @click=${(e: Event) => {
            e.stopPropagation();
            ctx.setCook(p.probe);
          }}
        >
          <ha-icon icon="mdi:plus"></ha-icon>Set cook
        </button>`
        : nothing}
    </div>
  </div>`;
}

export const tileStyles = css`
  .tile {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 12px 14px 14px;
    border-radius: var(--ic-radius-tile);
    background: var(--ic-surface);
    border: 1px solid var(--ic-hairline);
    cursor: pointer;
    min-width: 0;
    max-height: 640px;
    outline: 2px solid transparent;
    outline-offset: 2px;
    transition:
      outline-color 150ms,
      transform 100ms;
  }
  .tile:active {
    transform: scale(0.98);
  }
  .tile.ready {
    outline-color: var(--ic-green);
  }
  .tile-head {
    display: flex;
    align-items: center;
    gap: 10px;
    min-height: 28px;
  }
  .title {
    flex: 1;
    min-width: 0;
    font-size: 15px;
    font-weight: 600;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .title.quiet {
    color: var(--ic-text-2);
  }
  .batt {
    display: inline-flex;
    align-items: center;
    gap: 2px;
    color: var(--ic-text-2);
    font-size: 13px;
    font-weight: 600;
    --mdc-icon-size: 18px;
  }
  /* The gauge takes the free height of a tall tile, centred. The foot has
     the same height in every tile, so the gauges of a row line up. */
  .tile-mid {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    margin-bottom: -10px;
  }
  .tile-gauge {
    width: min(100%, var(--gauge-max, 230px), max(150px, calc(100vh - 392px)));
  }
  .gauge-box {
    position: relative;
    container-type: inline-size;
  }
  .g-centre {
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 1cqw;
    padding-top: 2cqw;
    pointer-events: none;
  }
  .g-main {
    font-size: 24cqw;
    font-weight: 600;
    line-height: 1;
    letter-spacing: -0.02em;
  }
  .g-sub {
    font-size: 8cqw;
    font-weight: 500;
    color: var(--ic-text-2);
  }
  .g-icon {
    --mdc-icon-size: 18cqw;
    color: var(--ic-text-3);
  }
  .g-charge {
    font-size: 13cqw;
    font-weight: 600;
    line-height: 1;
    color: var(--ic-text-2);
  }
  .g-note {
    font-size: 8cqw;
    font-weight: 500;
    color: var(--ic-text-2);
  }
  .tile-foot {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
    min-height: 80px;
  }
  .ambient {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    font-size: 15px;
    font-weight: 600;
    color: var(--ic-text-2);
    --mdc-icon-size: 18px;
  }
  .ambient .range {
    font-size: 13px;
    font-weight: 500;
    color: var(--ic-text-3);
    margin-left: 2px;
  }
  .ambient.low,
  .ambient.low .range {
    color: var(--ic-amber);
  }
  .ambient.high,
  .ambient.high .range {
    color: var(--ic-red);
  }
  .status {
    text-align: center;
    font-size: 17px;
    font-weight: 600;
  }
  .status-note {
    text-align: center;
    font-size: 13px;
    color: var(--ic-text-2);
  }
  .status.muted {
    color: var(--ic-text-2);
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
    width: 100%;
    margin-top: 4px;
  }
  /* One column: no row to line up with. */
  @container (max-width: 499px) {
    .tile-foot {
      min-height: 0;
    }
  }
`;
