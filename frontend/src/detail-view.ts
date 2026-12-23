import { LitElement, type PropertyValues, type SVGTemplateResult, type TemplateResult, css, html, nothing } from "lit";
import { chart } from "./chart";
import { defineElement } from "./define";
import { canStart, probeColor, probeTitle } from "./probe";
import { shared } from "./styles";
import { ambientLine, batteryLevel, probeGauge, status, tileStyles } from "./tile";
import { clock, countdown, duration } from "./time";
import type { Food, ProbeView, Sample } from "./types";
import { type Unit, formatDelta, formatTemp } from "./units";

/** Events: `back`, `edit` (set or change the cook), `rest`, `stop`. */
export class DetailView extends LitElement {
  probe!: ProbeView;
  foods: Food[] = [];
  history: Sample[] | undefined;
  unit: Unit = "°C";
  now = 0;
  /** Commands on their way: their buttons wait. */
  busy = { rest: false, stop: false };
  private _confirmStop = false;
  // The graph, drawn again only when its log, size, unit or lines change: not on each clock tick.
  private _chart: SVGTemplateResult | typeof nothing = nothing;
  private _chartKey = "";
  // The chart box gets its size from CSS; the chart is drawn at that size.
  private _size = { width: 0, height: 0 };
  private _observer = new ResizeObserver(([entry]) => {
    const width = Math.floor(entry.contentRect.width);
    const height = Math.floor(entry.contentRect.height);
    if (width !== this._size.width || height !== this._size.height) this._size = { width, height };
  });

  static override properties = {
    probe: { attribute: false },
    foods: { attribute: false },
    history: { attribute: false },
    unit: { attribute: false },
    now: { attribute: false },
    busy: { attribute: false },
    _confirmStop: { state: true },
    _size: { state: true },
  };

  protected override firstUpdated(): void {
    this._observer.observe(this.renderRoot.querySelector(".chart-box")!);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this._observer.disconnect();
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    // The question is about one cook: it ends when that cook ends here or elsewhere.
    if (changed.has("probe") && (this.probe.phase === "idle" || changed.get("probe")?.started_at !== this.probe.started_at)) {
      this._confirmStop = false;
    }
    const s = this.probe.settings;
    const key = [this._size.width, this._size.height, this.unit, s?.target_c, s?.ambient_min_c, s?.ambient_max_c].join();
    if (changed.has("history") || key !== this._chartKey) {
      this._chartKey = key;
      this._chart = this._size.width
        ? chart({
            width: this._size.width,
            height: this._size.height,
            samples: this.history ?? [],
            unit: this.unit,
            color: probeColor(this.probe.probe),
            target: s?.target_c ?? null,
            rangeMin: s?.ambient_min_c ?? null,
            rangeMax: s?.ambient_max_c ?? null,
          })
        : nothing;
    }
  }

  private _emit(name: string): void {
    this.dispatchEvent(new CustomEvent(name));
  }

  protected override render(): TemplateResult {
    const p = this.probe;
    const s = p.settings;
    const st = status(p, this.now, this.unit);
    return html`<div class="detail" style="--c:${probeColor(p.probe)}">
      <div class="top">
        <button class="icon-btn" aria-label="Back" @click=${() => this._emit("back")}>
          <ha-icon icon="mdi:arrow-left"></ha-icon>
        </button>
        <span class="badge">${p.probe}</span>
        <h2>${probeTitle(p, this.foods)}</h2>
        ${batteryLevel(p)}
      </div>
      <div class="body">
        <div class="left">
          <div class="big-gauge">${probeGauge(p, this)}</div>
          ${ambientLine(p, this.unit)}
          ${p.phase !== "idle" ? html`<div class="status ${st.tone} num">${st.text}</div>` : nothing}
        </div>
        <div class="right">
          <div class="section">Temperature</div>
          <div class="chart-box">
            ${this._chart}
            ${this.history === undefined ? html`<div class="chart-note">Loading…</div>` : nothing}
            ${this.history?.length === 0 ? html`<div class="chart-note">No readings yet</div>` : nothing}
          </div>
          <div class="legend">
            <span><i class="food"></i>Food</span><span><i class="amb"></i>Ambient</span>
            ${s ? html`<span><i class="tgt"></i>Target</span>` : nothing}
          </div>
          ${s ? this._stats(p) : nothing}
        </div>
      </div>
      <div class="actions">${this._actions(p)}</div>
    </div>`;
  }

  private _stats(p: ProbeView): TemplateResult {
    const s = p.settings!;
    const u = this.unit;
    const rows: [string, string][] = [];
    if (p.started_at !== null) {
      rows.push(["Started", clock(p.started_at)]);
      rows.push(["Elapsed", duration(this.now - p.started_at)]);
    }
    if (p.ready_at !== null) rows.push(["Ready at", clock(p.ready_at)]);
    else if (p.eta !== null) rows.push(["Done at", clock(p.eta)]);
    else rows.push(["Done at", "Estimating…"]);
    rows.push(["Target", `${formatTemp(s.target_c, u)}°`]);
    rows.push(["Pre-alarm", s.pre_alarm_c > 0 ? `${formatDelta(s.pre_alarm_c, u)} before` : "Off"]);
    rows.push([
      "Ambient range",
      s.ambient_min_c !== null && s.ambient_max_c !== null
        ? `${formatTemp(s.ambient_min_c, u)}–${formatTemp(s.ambient_max_c, u)}°`
        : "Off",
    ]);
    if (p.rest_ends_at !== null && p.phase === "resting") rows.push(["Rest left", countdown(p.rest_ends_at - this.now)]);
    else rows.push(["Rest", `${s.rest_minutes} min`]);
    if (p.peak_c !== null) rows.push(["Peak", `${formatTemp(p.peak_c, u)}°`]);
    return html`<dl class="stats">
      ${rows.map(([k, v]) => html`<div><dt>${k}</dt><dd class="num">${v}</dd></div>`)}
    </dl>`;
  }

  private _actions(p: ProbeView): TemplateResult {
    if (p.phase === "idle") {
      return html`<button class="pill primary" ?disabled=${!canStart(p)} @click=${() => this._emit("edit")}>
        <ha-icon icon="mdi:plus"></ha-icon>Set cook
      </button>`;
    }
    if (this._confirmStop) {
      return html`<span class="confirm">Stop this cook?</span>
        <button class="pill" @click=${() => (this._confirmStop = false)}>Keep cooking</button>
        <button class="pill danger" ?disabled=${this.busy.stop} @click=${() => this._emit("stop")}>
          <ha-icon icon="mdi:stop"></ha-icon>${this.busy.stop ? "Stopping…" : "Stop cook"}
        </button>`;
    }
    const canRest = p.phase === "cooking" || p.phase === "almost" || p.phase === "ready";
    return html`
      ${canRest
        ? html`<button class="pill primary" ?disabled=${this.busy.rest} @click=${() => this._emit("rest")}>
            <ha-icon icon="mdi:timer-sand"></ha-icon>Start rest
          </button>`
        : nothing}
      ${p.phase !== "done"
        ? html`<button class="pill" @click=${() => this._emit("edit")}>
            <ha-icon icon="mdi:pencil"></ha-icon>Change target
          </button>`
        : nothing}
      <button class="pill" @click=${() => (this._confirmStop = true)}>
        <ha-icon icon="mdi:stop"></ha-icon>Stop cook
      </button>
    `;
  }

  static override styles = [
    shared,
    tileStyles,
    css`
      :host {
        display: block;
        container-type: inline-size;
      }
      /* Narrow: title, body, actions in one column. Wide: the actions sit in
         the title row, so the body gets the height. */
      .detail {
        display: grid;
        grid-template-columns: minmax(0, 1fr);
        grid-template-areas: "top" "body" "actions";
        gap: 16px;
        padding: 14px;
        border-radius: var(--ic-radius-main);
        background: var(--ic-surface);
        border: 1px solid var(--ic-hairline);
      }
      .top {
        grid-area: top;
        display: flex;
        align-items: center;
        gap: 12px;
        min-width: 0;
      }
      h2 {
        margin: 0;
        font-size: 20px;
        font-weight: 600;
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .body {
        grid-area: body;
        display: grid;
        gap: 16px;
      }
      .left {
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .big-gauge {
        width: min(100%, 300px);
        margin: 0 auto -16px;
      }
      .right {
        min-width: 0;
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      .chart-box {
        position: relative;
        height: 220px;
        overflow: hidden;
      }
      .chart {
        display: block;
      }
      .chart .axis {
        fill: var(--ic-text-3);
        font-size: 11px;
        font-variant-numeric: tabular-nums;
      }
      .chart-note {
        position: absolute;
        inset: 0;
        display: grid;
        place-items: center;
        color: var(--ic-text-2);
      }
      .legend {
        display: flex;
        gap: 18px;
        font-size: 13px;
        font-weight: 500;
        color: var(--ic-text-2);
      }
      .legend span {
        display: flex;
        align-items: center;
        gap: 6px;
      }
      .legend i {
        display: inline-block;
        width: 18px;
        height: 0;
        border-top: 3px solid var(--c);
      }
      .legend i.amb {
        border-top-width: 2px;
        opacity: 0.5;
      }
      .legend i.tgt {
        border-top: 2px dashed var(--ic-text);
      }
      .stats {
        margin: 0;
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
        gap: 8px;
      }
      .stats div {
        padding: 8px 12px;
        border-radius: var(--ic-radius-tile);
        background: var(--ic-raised);
        min-width: 0;
      }
      dt {
        font-size: 11px;
        font-weight: 600;
        letter-spacing: 0.08em;
        text-transform: uppercase;
        color: var(--ic-text-2);
      }
      dd {
        margin: 2px 0 0;
        font-size: 17px;
        font-weight: 600;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .actions {
        grid-area: actions;
        display: flex;
        flex-wrap: wrap;
        gap: 10px;
        justify-content: flex-end;
        align-items: center;
      }
      .confirm {
        margin-right: auto;
        font-size: 15px;
        font-weight: 600;
      }
      @container (max-width: 759px) {
        .actions .pill {
          flex: 1 1 140px;
        }
      }
      @container (min-width: 760px) {
        .detail {
          grid-template-columns: minmax(0, 1fr) auto;
          grid-template-areas: "top actions" "body body";
        }
        .confirm {
          margin-right: 4px;
        }
        .body {
          grid-template-columns: minmax(240px, 340px) minmax(0, 1fr);
          align-items: start;
        }
        /* The gauge and the graph grow and shrink with the screen height. */
        .big-gauge {
          width: min(100%, 320px, max(180px, calc(100vh - 380px)));
        }
        .chart-box {
          height: clamp(120px, calc(100vh - 500px), 340px);
        }
      }
      @media (max-height: 760px) {
        .detail {
          gap: 12px;
          padding: 12px;
        }
        .stats div {
          padding: 6px 10px;
        }
        dd {
          font-size: 16px;
        }
      }
    `,
  ];
}

defineElement("inkbird-cook-detail", DetailView);
