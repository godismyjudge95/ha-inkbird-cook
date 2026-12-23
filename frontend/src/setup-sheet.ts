import { LitElement, type TemplateResult, css, html, nothing } from "lit";
import { defineElement } from "./define";
import { probeColor } from "./probe";
import { shared } from "./styles";
import type { CookSettings, Doneness, Food, StartCook } from "./types";
import {
  type Unit,
  deltaFromUser,
  deltaToUser,
  formatTemp,
  formatUser,
  fromUser,
  roundUser,
  step,
  toUser,
} from "./units";

export type Step = 1 | 2 | 3;

/** Pre-alarm choices in the user unit; 0 is off. */
const PRE_ALARMS: Record<Unit, number[]> = { "°F": [0, 3, 5, 10], "°C": [0, 2, 3, 5] };
const DEFAULT_PRE_ALARM: Record<Unit, number> = { "°F": 5, "°C": 3 };
const DEFAULT_RANGE_C: [number, number] = [fromUser(225, "°F"), fromUser(275, "°F")];
const CUSTOM_TARGET_C = fromUser(160, "°F");
const CUSTOM_REST = 5;

/** Repeats an action while a button is held down: once at once, then faster. */
class HoldRepeat {
  private timer?: ReturnType<typeof setTimeout>;

  start(action: () => void): void {
    this.stop();
    action();
    let delay = 400;
    const tick = () => {
      action();
      delay = Math.max(50, delay * 0.8);
      this.timer = setTimeout(tick, delay);
    };
    this.timer = setTimeout(tick, delay);
  }

  stop(): void {
    clearTimeout(this.timer);
    this.timer = undefined;
  }
}

/**
 * The stepped setup of a cook: food, doneness, settings. `save` sends the
 * command and rejects with an error message to keep the sheet open.
 * Event: `close`.
 */
export class SetupSheet extends LitElement {
  foods: Food[] = [];
  unit: Unit = "°C";
  probe = 1;
  /** The running cook, when the sheet changes it. */
  current: CookSettings | null = null;
  /** Why the cook cannot start now (the probe is in the dock), or "". */
  blocked = "";
  save!: (message: StartCook) => Promise<void>;

  private _step: Step = 1;
  private _food: Food | null = null;
  private _doneness: Doneness | null = null;
  // In °C. A preset target stays exact until the user steps it.
  private _target = CUSTOM_TARGET_C;
  private _preAlarm = 0;
  private _rangeOn = false;
  private _rangeMin = DEFAULT_RANGE_C[0];
  private _rangeMax = DEFAULT_RANGE_C[1];
  private _rest = CUSTOM_REST;
  private _label = "";
  private _busy = false;
  private _error = "";
  private _hold = new HoldRepeat();

  static override properties = {
    foods: { attribute: false },
    unit: { attribute: false },
    probe: { attribute: false },
    current: { attribute: false },
    blocked: { attribute: false },
    _step: { state: true },
    _food: { state: true },
    _doneness: { state: true },
    _target: { state: true },
    _preAlarm: { state: true },
    _rangeOn: { state: true },
    _rangeMin: { state: true },
    _rangeMax: { state: true },
    _rest: { state: true },
    _label: { state: true },
    _busy: { state: true },
    _error: { state: true },
  };

  override connectedCallback(): void {
    super.connectedCallback();
    const s = this.current;
    this._preAlarm = deltaFromUser(DEFAULT_PRE_ALARM[this.unit], this.unit);
    if (!s) return;
    this._step = 3;
    this._food = this.foods.find((f) => f.id === s.food) ?? null;
    this._doneness = this._food?.doneness.find((d) => d.id === s.doneness) ?? null;
    this._target = s.target_c;
    this._preAlarm = s.pre_alarm_c;
    this._rangeOn = s.ambient_min_c !== null && s.ambient_max_c !== null;
    if (s.ambient_min_c !== null) this._rangeMin = s.ambient_min_c;
    if (s.ambient_max_c !== null) this._rangeMax = s.ambient_max_c;
    this._rest = s.rest_minutes;
    this._label = s.label;
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this._hold.stop();
  }

  private _pickFood(food: Food | null): void {
    this._food = food;
    this._doneness = null;
    this._error = "";
    if (!food) {
      this._target = CUSTOM_TARGET_C;
      this._rest = CUSTOM_REST;
      this._step = 3;
    } else if (food.doneness.length === 1) {
      this._pickDoneness(food.doneness[0]);
    } else {
      this._step = 2;
    }
  }

  private _pickDoneness(d: Doneness): void {
    this._doneness = d;
    this._target = d.target_c;
    this._rest = this._food?.rest_minutes ?? CUSTOM_REST;
    this._step = 3;
  }

  private _back(): void {
    this._error = "";
    if (this._step === 3 && this._food && this._food.doneness.length > 1) this._step = 2;
    else this._step = 1;
  }

  /** Moves a temperature in °C by `n` steps of the user unit, on the step grid. */
  private _nudge(c: number, n: number): number {
    return fromUser(roundUser(toUser(c, this.unit), this.unit) + n * step(this.unit), this.unit);
  }

  private async _submit(): Promise<void> {
    const message: StartCook = {
      type: "inkbird_cook/start_cook",
      probe: this.probe,
      target_c: Math.round(this._target * 100) / 100,
      label: this._label.trim(),
      food: this._food?.id ?? "",
      doneness: this._doneness?.id ?? "",
      pre_alarm_c: Math.round(this._preAlarm * 100) / 100,
      rest_minutes: this._rest,
    };
    if (this._rangeOn) {
      message.ambient_min_c = Math.round(this._rangeMin * 100) / 100;
      message.ambient_max_c = Math.round(this._rangeMax * 100) / 100;
    }
    this._busy = true;
    this._error = "";
    try {
      await this.save(message);
    } catch (err) {
      this._error = String(err);
    } finally {
      this._busy = false;
    }
  }

  protected override render(): TemplateResult {
    const titles = { 1: "Choose food", 2: this._food?.name ?? "Doneness", 3: this.current ? "Change cook" : "Settings" };
    const canBack = this._step > 1 && !(this.current && this._step === 3);
    return html`<div class="sheet" style="--c:${probeColor(this.probe)}">
      <div class="top">
        ${canBack
          ? html`<button class="icon-btn" aria-label="Back" @click=${this._back}><ha-icon icon="mdi:arrow-left"></ha-icon></button>`
          : nothing}
        <span class="badge">${this.probe}</span>
        <h2>${titles[this._step]}</h2>
        <button class="icon-btn close" aria-label="Close" @click=${() => this.dispatchEvent(new CustomEvent("close"))}>
          <ha-icon icon="mdi:close"></ha-icon>
        </button>
      </div>
      ${this._step === 1 ? this._foods() : this._step === 2 ? this._donenessStep() : this._settings()}
    </div>`;
  }

  // One dense grid in category order; each button names its category.
  private _foods(): TemplateResult {
    return html`<div class="choices foods">
      ${this.foods.map(
        (f) => html`<button class="choice food" @click=${() => this._pickFood(f)}>
          <span class="cat">${f.category}</span><span>${f.name}</span>
        </button>`,
      )}
      <button class="choice food" @click=${() => this._pickFood(null)}>
        <span class="cat">Other</span><span>Custom</span>
      </button>
    </div>`;
  }

  private _donenessStep(): TemplateResult {
    return html`<div class="choices wide">
      ${this._food!.doneness.map(
        (d) => html`<button class="choice doneness" @click=${() => this._pickDoneness(d)}>
          <span>${d.name}</span><span class="temp num">${formatTemp(d.target_c, this.unit)}°</span>
        </button>`,
      )}
    </div>`;
  }

  private _stepper(label: string, value: string, change: (n: number) => void): TemplateResult {
    const hold = (n: number) => ({
      down: (e: PointerEvent) => {
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
        this._hold.start(() => change(n));
      },
      // A keyboard press is a click with detail 0; a pointer press already stepped.
      click: (e: MouseEvent) => e.detail === 0 && change(n),
    });
    const stop = () => this._hold.stop();
    const minusH = hold(-1);
    const plusH = hold(1);
    return html`<div class="stepper">
      <button class="icon-btn" aria-label=${`Lower ${label}`} @pointerdown=${minusH.down} @pointerup=${stop}
        @pointercancel=${stop} @lostpointercapture=${stop} @click=${minusH.click}><ha-icon icon="mdi:minus"></ha-icon></button>
      <span class="value num" aria-label=${label}>${value}</span>
      <button class="icon-btn" aria-label=${`Raise ${label}`} @pointerdown=${plusH.down} @pointerup=${stop}
        @pointercancel=${stop} @lostpointercapture=${stop} @click=${plusH.click}><ha-icon icon="mdi:plus"></ha-icon></button>
    </div>`;
  }

  private _settings(): TemplateResult {
    const u = this.unit;
    const pre = Math.round(deltaToUser(this._preAlarm, u) * 10) / 10;
    const placeholder = this._food ? (this._doneness && this._food.doneness.length > 1 ? `${this._food.name} · ${this._doneness.name}` : this._food.name) : `Probe ${this.probe}`;
    return html`<div class="settings">
        <div class="col">
          <section class="row target">
            <h3 class="section">Target</h3>
            ${this._stepper("target", `${formatTemp(this._target, u)}°`, (n) => {
              this._target = this._nudge(this._target, n);
            })}
          </section>
          <section class="row">
            <h3 class="section">Pre-alarm</h3>
            <div class="chips">
              ${PRE_ALARMS[u].map(
                (v) => html`<button
                  class="chip ${Math.abs(pre - v) < 0.05 ? "on" : ""}"
                  @click=${() => (this._preAlarm = deltaFromUser(v, u))}
                >
                  ${v === 0 ? "Off" : `${v}°`}
                </button>`,
              )}
            </div>
          </section>
          <section class="row">
            <h3 class="section">Rest</h3>
            ${this._stepper("rest minutes", `${this._rest} min`, (n) => {
              this._rest = Math.min(Math.max(this._rest + n, 0), 240);
            })}
          </section>
        </div>
        <div class="col">
          <section class="row">
            <h3 class="section">Ambient range</h3>
            <div class="chips">
              <button class="chip ${this._rangeOn ? "" : "on"}" @click=${() => (this._rangeOn = false)}>Off</button>
              <button class="chip ${this._rangeOn ? "on" : ""}" @click=${() => (this._rangeOn = true)}>On</button>
            </div>
          </section>
          ${this._rangeOn
            ? html`<section class="row">
                  <h3 class="section">Low</h3>
                  ${this._stepper("ambient low", `${formatTemp(this._rangeMin, u)}°`, (n) => {
                    this._rangeMin = Math.min(this._nudge(this._rangeMin, n), this._nudge(this._rangeMax, -1));
                  })}
                </section>
                <section class="row">
                  <h3 class="section">High</h3>
                  ${this._stepper("ambient high", `${formatTemp(this._rangeMax, u)}°`, (n) => {
                    this._rangeMax = Math.max(this._nudge(this._rangeMax, n), this._nudge(this._rangeMin, 1));
                  })}
                </section>`
            : nothing}
          <section class="row">
            <h3 class="section">Label</h3>
            <input
              type="text"
              maxlength="40"
              .value=${this._label}
              placeholder=${placeholder}
              @input=${(e: Event) => (this._label = (e.target as HTMLInputElement).value)}
            />
          </section>
        </div>
      </div>
      <div class="footer">
        ${this._error ? html`<div class="error" role="alert">${this._error}</div>` : nothing}
        ${this.blocked ? html`<div class="note" role="status">${this.blocked}</div>` : nothing}
        <button class="pill primary go" ?disabled=${this._busy || this.blocked !== ""} @click=${this._submit}>
          ${this._busy ? "Saving…" : this.current ? "Save" : `Start cook · ${formatUser(toUser(this._target, u), u)}°`}
        </button>
      </div>`;
  }

  static override styles = [
    shared,
    css`
      :host {
        display: block;
        container-type: inline-size;
      }
      .sheet {
        padding: 14px 16px 16px;
        border-radius: var(--ic-radius-main);
        background: var(--ic-surface);
        border: 1px solid var(--ic-hairline);
      }
      .top {
        display: flex;
        align-items: center;
        gap: 12px;
        margin-bottom: 12px;
      }
      h2 {
        flex: 1;
        margin: 0;
        font-size: 20px;
        font-weight: 600;
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      h3 {
        margin: 0;
      }
      .choices {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
        gap: 10px;
      }
      .choices.foods {
        grid-template-columns: repeat(auto-fill, minmax(124px, 1fr));
        grid-auto-rows: 1fr;
        gap: 8px;
      }
      .choices.wide {
        grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
      }
      .choice {
        min-height: 64px;
        padding: 8px 14px;
        border-radius: var(--ic-radius-tile);
        border: 1px solid var(--ic-hairline);
        background: var(--ic-raised);
        font-size: 16px;
        font-weight: 600;
        text-align: left;
        cursor: pointer;
        min-width: 0;
      }
      .food {
        display: flex;
        flex-direction: column;
        justify-content: center;
        gap: 2px;
        min-height: 60px;
        font-size: 15px;
        line-height: 1.25;
      }
      .food .cat {
        font-size: 11px;
        font-weight: 600;
        text-transform: uppercase;
        letter-spacing: 0.08em;
        color: var(--ic-text-3);
      }
      .choice:active,
      .chip:active {
        background: var(--ic-press);
      }
      .doneness {
        min-height: 96px;
        display: flex;
        flex-direction: column;
        justify-content: center;
        gap: 4px;
      }
      .doneness .temp {
        font-size: 28px;
        font-weight: 600;
      }
      .settings {
        display: grid;
        grid-template-columns: minmax(0, 1fr);
      }
      .row {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 8px 16px;
        padding: 8px 0;
        border-bottom: 1px solid var(--ic-hairline);
      }
      .row h3 {
        width: 110px;
      }
      .stepper {
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .stepper .value {
        min-width: 110px;
        text-align: center;
        font-size: 24px;
        font-weight: 600;
      }
      .target .stepper .value {
        font-size: 36px;
        min-width: 140px;
      }
      .stepper .icon-btn {
        width: 56px;
        height: 56px;
        touch-action: none;
        user-select: none;
        -webkit-user-select: none;
      }
      .chips {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
      }
      .chip {
        min-width: 64px;
        min-height: 56px;
        padding: 0 16px;
        border-radius: 999px;
        border: 1px solid var(--ic-hairline);
        background: var(--ic-raised);
        color: var(--ic-text-2);
        font-size: 15px;
        font-weight: 600;
        cursor: pointer;
      }
      .chip.on {
        background: var(--ic-accent);
        border-color: var(--ic-accent);
        color: #fff;
      }
      input {
        flex: 1;
        min-width: 180px;
        min-height: 56px;
        padding: 0 16px;
        border-radius: var(--ic-radius-tile);
        border: 1px solid var(--ic-hairline);
        background: var(--ic-bg);
        color: var(--ic-text);
        font: inherit;
        font-size: 16px;
      }
      input::placeholder {
        color: var(--ic-text-3);
      }
      input:focus {
        outline: 2px solid var(--ic-accent);
        outline-offset: -1px;
      }
      /* The main button stays in reach at the bottom of the screen while the
         settings scroll. */
      .footer {
        position: sticky;
        bottom: 0;
        z-index: 1;
        margin: 0 -16px -16px;
        padding: 12px 16px 16px;
        background: var(--ic-surface);
        border-radius: 0 0 var(--ic-radius-main) var(--ic-radius-main);
        box-shadow: 0 -10px 14px -10px rgba(0, 0, 0, 0.8);
      }
      .error {
        margin-bottom: 12px;
        padding: 12px 16px;
        border-radius: 12px;
        background: rgba(255, 75, 75, 0.15);
        color: var(--ic-red);
        font-weight: 600;
      }
      .note {
        margin-bottom: 12px;
        padding: 12px 16px;
        border-radius: 12px;
        background: rgba(255, 176, 32, 0.12);
        color: var(--ic-amber);
        font-weight: 600;
      }
      .go {
        width: 100%;
        min-height: 56px;
        font-size: 17px;
      }
      @container (max-width: 520px) {
        .row h3 {
          width: 100%;
        }
        .target .stepper .value {
          min-width: 0;
          flex: 1;
        }
        .target .stepper,
        .row .stepper {
          flex: 1;
          justify-content: space-between;
        }
        .choices.foods {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }
      }
      @container (min-width: 800px) {
        .settings {
          grid-template-columns: repeat(2, minmax(0, 1fr));
          column-gap: 32px;
        }
      }
      @media (max-height: 760px) {
        .sheet {
          padding: 12px 16px;
        }
        .top {
          margin-bottom: 8px;
        }
        .row {
          padding: 6px 0;
        }
        .footer {
          margin: 0 -16px -12px;
          padding: 10px 16px 12px;
        }
        .go {
          min-height: 56px;
        }
        .choices.foods .food {
          min-height: 56px;
        }
      }
    `,
  ];
}

defineElement("inkbird-cook-setup", SetupSheet);
