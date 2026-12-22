import { LitElement, type TemplateResult, css, html, nothing } from "lit";
import { Beeper, alertBanner } from "./alarm";
import "./detail-view";
import type { HomeAssistant } from "./ha-types";
import { isActive, wsError } from "./probe";
import "./setup-sheet";
import { shared, tokens } from "./styles";
import { tile, tileStyles } from "./tile";
import type { AlertView, Food, ProbeView, Sample, Snapshot, StartCook } from "./types";
import { type Unit, unitOf } from "./units";

declare const __CARD_VERSION__: string;

interface CardConfig {
  type: string;
  alarm_sound?: boolean;
}

/** Idle probes log the last 30 minutes. */
const IDLE_WINDOW = 1800;

const now = () => Date.now() / 1000;

class InkbirdCookCard extends LitElement {
  static version = __CARD_VERSION__;
  private _hass?: HomeAssistant;
  private _config: CardConfig = { type: "custom:inkbird-cook-card" };
  private _unsubscribe?: Promise<() => Promise<void>>;
  private _presetsLoaded = false;
  private _snapshot: Snapshot | null = null;
  private _foods: Food[] = [];
  private _unit: Unit = "°C";
  private _history = new Map<number, Sample[]>();
  private _loading = new Set<number>();
  private _startedAt = new Map<number, number | null>();
  private _detail: number | null = null;
  private _sheet: { probe: number; edit: boolean } | null = null;
  private _now = now();
  private _timer?: ReturnType<typeof setInterval>;
  private _period = 0;
  private _notice = "";
  private _noticeTimer?: ReturnType<typeof setTimeout>;
  private _error = "";
  private _beeper = new Beeper();
  private _soundReady = false;
  private _acked = new Set<string>();

  static override properties = {
    _snapshot: { state: true },
    _foods: { state: true },
    _unit: { state: true },
    _history: { state: true },
    _detail: { state: true },
    _sheet: { state: true },
    _now: { state: true },
    _notice: { state: true },
    _error: { state: true },
    _soundReady: { state: true },
  };

  // `hass` changes on every state change in Home Assistant. The card renders
  // from its own subscription, so this only keeps the connection and the unit.
  set hass(hass: HomeAssistant) {
    this._hass = hass;
    this._unit = unitOf(hass.config?.unit_system?.temperature);
    this._subscribe();
    if (!this._presetsLoaded) {
      this._presetsLoaded = true;
      hass
        .callWS<{ foods: Food[] }>({ type: "inkbird_cook/presets" })
        .then((r) => (this._foods = r.foods))
        .catch(() => (this._presetsLoaded = false));
    }
  }

  get hass(): HomeAssistant | undefined {
    return this._hass;
  }

  setConfig(config: CardConfig): void {
    this._config = config;
    this._updateSound();
  }

  getCardSize(): number {
    return 8;
  }

  getGridOptions(): Record<string, unknown> {
    return { columns: "full", min_columns: 12 };
  }

  static getStubConfig(): CardConfig {
    return { type: "custom:inkbird-cook-card" };
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.addEventListener("pointerdown", this._unlockSound);
    this._subscribe();
    this._syncTimer();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.removeEventListener("pointerdown", this._unlockSound);
    this._unsubscribe?.then((unsubscribe) => unsubscribe()).catch(() => undefined);
    this._unsubscribe = undefined;
    clearInterval(this._timer);
    this._timer = undefined;
    this._period = 0;
    this._beeper.playing = false;
  }

  private _subscribe(): void {
    if (!this._hass || !this.isConnected || this._unsubscribe) return;
    this._unsubscribe = this._hass.connection.subscribeMessage<Snapshot>((s) => this._onSnapshot(s), {
      type: "inkbird_cook/subscribe",
    });
    this._unsubscribe.catch((err: unknown) => {
      this._unsubscribe = undefined;
      const e = wsError(err);
      this._error =
        e.code === "not_found" || e.code === "unknown_command"
          ? "Inkbird Cook is not set up. Add it in Settings → Devices & services."
          : e.message;
    });
  }

  private _onSnapshot(snapshot: Snapshot): void {
    this._snapshot = snapshot;
    this._error = "";
    this._now = now();
    let changed = false;
    for (const p of snapshot.probes) {
      const started = this._startedAt.get(p.probe);
      this._startedAt.set(p.probe, p.started_at);
      const cached = this._history.get(p.probe);
      if (started !== undefined && started !== p.started_at) {
        // A new cook or a stopped one: its log is different.
        this._history.delete(p.probe);
        changed = true;
      } else if (cached && p.sample && p.sample[0] > (cached.at(-1)?.[0] ?? -Infinity)) {
        cached.push(p.sample);
        if (p.phase === "idle") {
          const from = p.sample[0] - IDLE_WINDOW;
          while (cached.length && cached[0][0] < from) cached.shift();
        }
        changed = true;
      }
      // The gauge of a cook starts at the first logged temperature.
      if ((isActive(p) || p.probe === this._detail) && !this._history.has(p.probe)) void this._loadHistory(p.probe);
    }
    if (changed) this._history = new Map(this._history);
    for (const id of this._acked) if (!snapshot.alerts.some((a) => a.id === id)) this._acked.delete(id);
    this._updateSound();
    this._syncTimer();
  }

  private async _loadHistory(probe: number): Promise<void> {
    if (!this._hass || this._loading.has(probe)) return;
    this._loading.add(probe);
    try {
      const { samples } = await this._hass.callWS<{ samples: Sample[] }>({ type: "inkbird_cook/history", probe });
      const latest = this._snapshot?.probes.find((p) => p.probe === probe)?.sample;
      if (latest && latest[0] > (samples.at(-1)?.[0] ?? -Infinity)) samples.push(latest);
      this._history = new Map(this._history).set(probe, samples);
    } catch {
      // The tile keeps a default start; the detail view shows no graph.
    } finally {
      this._loading.delete(probe);
    }
  }

  // A 1 s tick while a rest counts down; a slow one for "Done in" and elapsed times.
  private _syncTimer(): void {
    const probes = this._snapshot?.probes ?? [];
    const period = !this.isConnected
      ? 0
      : probes.some((p) => p.phase === "resting")
        ? 1000
        : probes.some(isActive)
          ? 15000
          : 0;
    if (period === this._period) return;
    clearInterval(this._timer);
    this._timer = period ? setInterval(() => (this._now = now()), period) : undefined;
    this._period = period;
  }

  private _unlockSound = (): void => {
    if (this._config.alarm_sound === false || this._soundReady) return;
    void this._beeper.unlock().then(() => {
      this._soundReady = this._beeper.ready;
      this._updateSound();
    });
  };

  private _updateSound(): void {
    const alerts = this._snapshot?.alerts ?? [];
    this._beeper.playing =
      this._config.alarm_sound !== false &&
      this._soundReady &&
      this.isConnected &&
      alerts.some((a) => !this._acked.has(a.id));
  }

  private _showNotice(text: string): void {
    this._notice = text;
    clearTimeout(this._noticeTimer);
    this._noticeTimer = setTimeout(() => (this._notice = ""), 6000);
  }

  private async _call(message: Record<string, unknown>): Promise<boolean> {
    if (!this._hass) return false;
    try {
      await this._hass.callWS(message);
      return true;
    } catch (err) {
      const e = wsError(err);
      this._showNotice(e.message);
      // station_alarm: the change is saved; only the station's alarm failed.
      return e.code === "station_alarm";
    }
  }

  private _ack(alerts: AlertView[]): void {
    for (const a of alerts) this._acked.add(a.id);
    this._updateSound();
  }

  private _dismiss = (alert: AlertView): void => {
    this._ack([alert]);
    void this._call({ type: "inkbird_cook/dismiss_alert", alert_id: alert.id });
  };

  private _restFromAlert = async (alert: AlertView): Promise<void> => {
    this._ack([alert]);
    if (await this._call({ type: "inkbird_cook/start_rest", probe: alert.probe })) {
      await this._call({ type: "inkbird_cook/dismiss_alert", alert_id: alert.id });
    }
  };

  private _dismissAll = (): void => {
    this._ack(this._snapshot?.alerts ?? []);
    void this._call({ type: "inkbird_cook/dismiss_alert" });
  };

  /** For the setup sheet: rejects with a message to keep it open. */
  private _save = async (message: StartCook): Promise<void> => {
    if (!this._hass) throw new Error("Home Assistant is offline.");
    try {
      await this._hass.callWS({ ...message });
    } catch (err) {
      const e = wsError(err);
      if (e.code !== "station_alarm") throw e.message;
      this._showNotice(e.message);
    }
    this._sheet = null;
  };

  private _openDetail(probe: number): void {
    this._detail = probe;
    void this._loadHistory(probe);
    this._toTop();
  }

  private _openSheet(probe: number, edit: boolean): void {
    this._sheet = { probe, edit };
    this._toTop();
  }

  // Opening a view on a phone, far down the page, starts it at its top.
  private _toTop(): void {
    if (this.getBoundingClientRect().top < 0) this.scrollIntoView({ block: "start" });
  }

  protected override render(): TemplateResult {
    const s = this._snapshot;
    return html`<div class="card">
      ${this._header(s)}
      ${s
        ? alertBanner(s.alerts, { dismiss: this._dismiss, startRest: this._restFromAlert, dismissAll: this._dismissAll })
        : nothing}
      ${this._notice ? html`<div class="notice" role="status">${this._notice}</div>` : nothing}
      ${this._error
        ? html`<div class="msg">${this._error}</div>`
        : !s
          ? html`<div class="msg">Loading…</div>`
          : this._body(s)}
    </div>`;
  }

  private _header(s: Snapshot | null): TemplateResult {
    const soundHint = this._config.alarm_sound !== false && !this._soundReady;
    return html`<header>
      <h1>Cook</h1>
      ${s
        ? html`<span class="link ${s.connected ? "on" : "off"}"><i></i>${s.connected ? "Connected" : "Offline"}</span>
            ${s.station_battery !== null
              ? html`<span class="station num">Station ${s.station_battery}%</span>`
              : nothing}`
        : nothing}
      ${soundHint ? html`<span class="hint">Tap to enable alarm sound</span>` : nothing}
    </header>`;
  }

  private _body(s: Snapshot): TemplateResult {
    const probe = (n: number): ProbeView | undefined => s.probes.find((p) => p.probe === n);
    const sheetProbe = this._sheet ? probe(this._sheet.probe) : undefined;
    if (this._sheet && sheetProbe) {
      return html`<inkbird-cook-setup
        .foods=${this._foods}
        .unit=${this._unit}
        .probe=${sheetProbe.probe}
        .current=${this._sheet.edit ? sheetProbe.settings : null}
        .save=${this._save}
        @close=${() => (this._sheet = null)}
      ></inkbird-cook-setup>`;
    }
    const detail = this._detail === null ? undefined : probe(this._detail);
    if (detail) {
      return html`<inkbird-cook-detail
        .probe=${detail}
        .foods=${this._foods}
        .history=${this._history.get(detail.probe)}
        .unit=${this._unit}
        .now=${this._now}
        @back=${() => (this._detail = null)}
        @edit=${() => this._openSheet(detail.probe, detail.settings !== null)}
        @rest=${() => void this._call({ type: "inkbird_cook/start_rest", probe: detail.probe })}
        @stop=${() => void this._call({ type: "inkbird_cook/stop_cook", probe: detail.probe })}
      ></inkbird-cook-detail>`;
    }
    return html`<div class="grid">
      ${s.probes.map((p) =>
        tile(p, {
          unit: this._unit,
          foods: this._foods,
          history: this._history.get(p.probe),
          now: this._now,
          open: (n) => this._openDetail(n),
          setCook: (n) => this._openSheet(n, false),
        }),
      )}
    </div>`;
  }

  static override styles = [
    tokens,
    shared,
    tileStyles,
    css`
      :host {
        container-type: inline-size;
      }
      .card {
        display: flex;
        flex-direction: column;
        gap: 12px;
        padding: 12px;
        border-radius: var(--ha-card-border-radius, 12px);
        background: var(--ic-bg);
      }
      header {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 6px 16px;
        padding: 2px 6px;
        min-height: 40px;
      }
      h1 {
        margin: 0 auto 0 0;
        font-size: 26px;
        font-weight: 750;
      }
      .link {
        display: flex;
        align-items: center;
        gap: 8px;
        font-size: 15px;
        font-weight: 600;
      }
      .link i {
        width: 10px;
        height: 10px;
        border-radius: 50%;
      }
      .link.on i {
        background: var(--ic-green);
      }
      .link.off {
        color: var(--ic-red);
      }
      .link.off i {
        background: var(--ic-red);
      }
      .station {
        font-size: 15px;
        color: var(--ic-muted);
      }
      .hint {
        order: 5;
        flex-basis: 100%;
        font-size: 14px;
        color: var(--ic-amber);
      }
      .grid {
        display: grid;
        gap: 12px;
        grid-template-columns: minmax(0, 420px);
        justify-content: center;
      }
      inkbird-cook-setup {
        width: 100%;
        max-width: 960px;
        align-self: center;
      }
      @container (min-width: 500px) {
        .grid {
          grid-template-columns: repeat(2, minmax(0, 420px));
        }
      }
      @container (min-width: 760px) {
        .hint {
          order: 0;
          flex-basis: auto;
        }
      }
      @container (min-width: 880px) {
        .grid {
          grid-template-columns: repeat(4, minmax(0, 420px));
        }
      }
      @container (min-width: 1400px) {
        .grid {
          --gauge-max: 270px;
        }
      }
      .msg {
        padding: 48px 16px;
        text-align: center;
        color: var(--ic-muted);
        font-size: 18px;
      }
      .notice {
        padding: 12px 16px;
        border-radius: 12px;
        background: rgba(255, 176, 32, 0.14);
        color: var(--ic-amber);
        font-weight: 600;
      }
      .alerts {
        position: sticky;
        top: var(--header-height, 0px);
        z-index: 2;
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .alert {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 12px 14px;
        padding: 12px 14px 12px 16px;
        border-radius: 16px;
        color: #fff;
        animation: flash 1.4s ease-in-out infinite alternate;
      }
      .alert.red {
        --tone: #d92d2d;
        --tone-2: #a51d1d;
      }
      .alert.amber {
        --tone: #d98a00;
        --tone-2: #a86a00;
      }
      .alert.green {
        --tone: #1f9d55;
        --tone-2: #157a40;
      }
      @keyframes flash {
        from {
          background: var(--tone);
        }
        to {
          background: var(--tone-2);
        }
      }
      @media (prefers-reduced-motion: reduce) {
        .alert {
          animation: none;
          background: var(--tone);
        }
      }
      .alert .badge {
        box-shadow: 0 0 0 3px rgba(255, 255, 255, 0.9);
      }
      .alert-msg {
        flex: 1 1 200px;
        font-size: 20px;
        font-weight: 700;
      }
      .alert-actions {
        display: flex;
        gap: 8px;
        margin-left: auto;
      }
      .alert .btn {
        background: rgba(0, 0, 0, 0.25);
        border-color: rgba(255, 255, 255, 0.35);
        color: #fff;
      }
      .alert .btn.solid {
        background: #fff;
        color: #111;
      }
      .alert-all {
        display: flex;
        justify-content: flex-end;
      }
      .alert-all .btn {
        background: var(--ic-raised);
      }
      /* Short landscape screens: the wall tablet shows the card in about 672 px. */
      @media (max-height: 760px) {
        .card {
          gap: 8px;
          padding: 8px;
        }
        header {
          min-height: 36px;
        }
        h1 {
          font-size: 22px;
        }
        .alert {
          padding: 8px 10px 8px 14px;
        }
        .alert-msg {
          font-size: 18px;
        }
      }
    `,
  ];
}

customElements.define("inkbird-cook-card", InkbirdCookCard);

const windowWithCards = window as Window & {
  customCards?: { type: string; name: string; description: string }[];
};
windowWithCards.customCards = windowWithCards.customCards ?? [];
windowWithCards.customCards.push({
  type: "inkbird-cook-card",
  name: "Inkbird Cook",
  description: "Probe temperatures, cook setup and alarms for the Inkbird meat thermometer.",
});
