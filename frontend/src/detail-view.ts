import { LitElement, type PropertyValues, type TemplateResult, css, html, nothing } from "lit";
import { chart } from "./chart";
import { back } from "./icons";
import { probeColor, probeLabel } from "./probe";
import { shared } from "./styles";
import { ambientLine, probeGauge, status, tileStyles } from "./tile";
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
  private _confirmStop = false;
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
    if (changed.has("probe") && this.probe.phase === "idle") this._confirmStop = false;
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
        <button class="icon-btn" aria-label="Back" @click=${() => this._emit("back")}>${back}</button>
        <span class="badge">${p.probe}</span>
        <h2>${probeLabel(p, this.foods)}</h2>
      </div>
      <div class="body">
        <div class="left">
          <div class="big-gauge">${probeGauge(p, this)}</div>
          ${ambientLine(p, this.unit)}
          <div class="status ${st.tone} num">${st.text}</div>
        </div>
        <div class="right">
          <div class="chart-box">
            ${this._size.width
              ? chart({
                  width: this._size.width,
                  height: this._size.height,
                  samples: this.history ?? [],
                  unit: this.unit,
                  color: probeColor(p.probe),
                  target: s?.target_c ?? null,
                  rangeMin: s?.ambient_min_c ?? null,
                  rangeMax: s?.ambient_max_c ?? null,
                })
              : nothing}
            ${this.history === undefined ? html`<div class="chart-note">Loading…</div>` : nothing}
            ${this.history?.length === 0 ? html`<div class="chart-note">No readings yet</div>` : nothing}
          </div>
          <div class="legend">
            <span><i class="food"></i>Food</span><span><i class="amb"></i>Grill</span>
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
      "Grill range",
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
      return html`<button class="btn solid" @click=${() => this._emit("edit")}>Set cook</button>`;
    }
    if (this._confirmStop) {
      return html`<span class="confirm">Stop this cook?</span>
        <button class="btn" @click=${() => (this._confirmStop = false)}>Keep cooking</button>
        <button class="btn danger" @click=${() => this._emit("stop")}>Stop cook</button>`;
    }
    const canRest = p.phase === "cooking" || p.phase === "almost" || p.phase === "ready";
    return html`
      ${canRest ? html`<button class="btn solid" @click=${() => this._emit("rest")}>Start rest</button>` : nothing}
      ${p.phase !== "done" ? html`<button class="btn" @click=${() => this._emit("edit")}>Change target</button>` : nothing}
      <button class="btn" @click=${() => (this._confirmStop = true)}>Stop cook</button>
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
        padding: 16px;
        border-radius: var(--ic-radius);
        background: var(--ic-surface);
        border: 1px solid var(--ic-line);
        border-top: 4px solid var(--c);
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
        font-size: 24px;
        font-weight: 700;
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
        fill: var(--ic-faint);
        font-size: 12px;
        font-variant-numeric: tabular-nums;
      }
      .chart-note {
        position: absolute;
        inset: 0;
        display: grid;
        place-items: center;
        color: var(--ic-muted);
      }
      .legend {
        display: flex;
        gap: 18px;
        font-size: 14px;
        color: var(--ic-muted);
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
        border-top: 2px dashed var(--ic-fg);
      }
      .stats {
        margin: 0;
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
        gap: 8px;
      }
      .stats div {
        padding: 10px 12px;
        border-radius: 12px;
        background: var(--ic-raised);
        min-width: 0;
      }
      dt {
        font-size: 13px;
        color: var(--ic-muted);
      }
      dd {
        margin: 2px 0 0;
        font-size: 19px;
        font-weight: 650;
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
        font-size: 18px;
        font-weight: 600;
      }
      @container (max-width: 759px) {
        .actions .btn {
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
          height: clamp(130px, calc(100vh - 480px), 340px);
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
          font-size: 17px;
        }
      }
    `,
  ];
}

customElements.define("inkbird-cook-detail", DetailView);
