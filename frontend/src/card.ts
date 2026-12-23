import { LitElement, type TemplateResult, css, html, nothing } from "lit";
import { Beeper, alertBanner, alertStyles } from "./alarm";
import { defineElement } from "./define";
import "./detail-view";
import { trackHeaderHeight } from "./ha-header";
import type { HomeAssistant } from "./ha-types";
import { batteryIcon, canStart, isActive, wsError } from "./probe";
import "./setup-sheet";
import { guardTaps } from "./tap-guard";
import { shared, tokens } from "./styles";
import { tile, tileStyles } from "./tile";
import type { AlertView, Food, ProbeView, Sample, Snapshot, StartCook } from "./types";
import { type Unit, unitOf } from "./units";

declare const __CARD_VERSION__: string;

interface CardConfig {
  type: string;
  alarm_sound?: boolean;
}

/** How soon to ask again when the integration is not loaded yet (Home Assistant starting). */
const RETRY_MS = 5000;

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
  /** `startedAt`: the cook a change sheet edits. */
  private _sheet: { probe: number; edit: boolean; startedAt: number | null } | null = null;
  /** Commands on their way, by what they act on: "alert:<id>", "alerts", "rest:<probe>", "stop:<probe>". */
  private _pending: ReadonlySet<string> = new Set();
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
    _pending: { state: true },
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

  private _stopHeaderTracking?: () => void;
  private _stopTapGuard?: () => void;
  private _retryTimer?: ReturnType<typeof setTimeout>;
  private _listening?: HomeAssistant["connection"];

  // Home Assistant sets this on the card of a panel view: the card then fills
  // the height under the header, as the Camera Hub card does.
  set isPanel(panel: boolean) {
    this.toggleAttribute("panel", panel);
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this._stopHeaderTracking = trackHeaderHeight(this);
    this._stopTapGuard = guardTaps(this);
    this.addEventListener("pointerdown", this._unlockSound);
    this._subscribe();
    this._syncTimer();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this._stopHeaderTracking?.();
    this._stopTapGuard?.();
    this.removeEventListener("pointerdown", this._unlockSound);
    this._unsubscribe?.then((unsubscribe) => unsubscribe()).catch(() => undefined);
    this._unsubscribe = undefined;
    clearTimeout(this._retryTimer);
    this._listening?.removeEventListener("ready", this._onReconnect);
    this._listening = undefined;
    clearInterval(this._timer);
    this._timer = undefined;
    this._period = 0;
    this._beeper.playing = false;
  }

  // The card subscribes again itself after a reconnect: the library's own
  // resubscribe drops its error, and after a Home Assistant restart the
  // integration may not be loaded yet, so the card would stop updating.
  private _subscribe(): void {
    if (!this._hass || !this.isConnected || this._unsubscribe) return;
    const connection = this._hass.connection;
    if (this._listening !== connection) {
      this._listening?.removeEventListener("ready", this._onReconnect);
      connection.addEventListener("ready", this._onReconnect);
      this._listening = connection;
    }
    clearTimeout(this._retryTimer);
    const subscription = connection.subscribeMessage<Snapshot>((s) => this._onSnapshot(s), { type: "inkbird_cook/subscribe" }, { resubscribe: false });
    this._unsubscribe = subscription;
    subscription.catch((err: unknown) => {
      if (this._unsubscribe !== subscription) return;
      this._unsubscribe = undefined;
      const e = wsError(err);
      const notLoaded = e.code === "not_found" || e.code === "unknown_command";
      this._error = notLoaded ? "Inkbird Cook is not set up. Add it in Settings → Devices & services." : e.message;
      if (notLoaded && this.isConnected) this._retryTimer = setTimeout(() => this._subscribe(), RETRY_MS);
    });
  }

  /** The socket is back: the old subscription is gone, and readings were missed. */
  private _onReconnect = (): void => {
    this._unsubscribe = undefined;
    this._history = new Map();
    this._startedAt.clear();
    this._subscribe();
  };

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
        // A new array for a new sample: the graph redraws only when its log changes.
        const log = [...cached, p.sample];
        if (p.phase === "idle") {
          const from = p.sample[0] - IDLE_WINDOW;
          this._history.set(p.probe, log.slice(log.findIndex((s) => s[0] >= from)));
        } else {
          this._history.set(p.probe, log);
        }
        changed = true;
      }
      if (this._sheet?.edit && this._sheet.probe === p.probe && p.started_at !== this._sheet.startedAt) {
        this._sheet = null;
        this._showNotice(`The cook on probe ${p.probe} was stopped on another screen.`);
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

  /** Sends a command; true when its change is saved. `done` codes mean the change is already there. */
  private async _call(message: Record<string, unknown>, done: string[] = []): Promise<boolean> {
    if (!this._hass) return false;
    try {
      await this._hass.callWS(message);
      return true;
    } catch (err) {
      const e = wsError(err);
      if (done.includes(e.code)) return true;
      this._showNotice(e.message);
      // station_alarm: the change is saved; only the station's alarm failed.
      return e.code === "station_alarm";
    }
  }

  /**
   * Runs a task once at a time per key. Its buttons show they wait until Home
   * Assistant answers, so a second tap does not send it again.
   */
  private async _once(key: string, task: () => Promise<unknown>): Promise<void> {
    if (this._pending.has(key)) return;
    this._pending = new Set(this._pending).add(key);
    try {
      await task();
    } finally {
      const pending = new Set(this._pending);
      pending.delete(key);
      this._pending = pending;
    }
  }

  private _ack(alerts: AlertView[]): void {
    for (const a of alerts) this._acked.add(a.id);
    this._updateSound();
  }

  // not_found: another screen dismissed it first.
  private _dismissAlert(alert: AlertView): Promise<boolean> {
    return this._call({ type: "inkbird_cook/dismiss_alert", alert_id: alert.id }, ["not_found"]);
  }

  private _dismiss = (alert: AlertView): void => {
    this._ack([alert]);
    void this._once(`alert:${alert.id}`, () => this._dismissAlert(alert));
  };

  private _restFromAlert = (alert: AlertView): void => {
    this._ack([alert]);
    void this._once(`alert:${alert.id}`, async () => {
      if (await this._call({ type: "inkbird_cook/start_rest", probe: alert.probe })) await this._dismissAlert(alert);
    });
  };

  private _dismissAll = (): void => {
    this._ack(this._snapshot?.alerts ?? []);
    void this._once("alerts", () => this._call({ type: "inkbird_cook/dismiss_alert" }));
  };

  private _alertBusy = (alert: AlertView | null): boolean =>
    this._pending.has("alerts") || (alert !== null && this._pending.has(`alert:${alert.id}`));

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

  private _openSheet(probe: ProbeView, edit: boolean): void {
    this._sheet = { probe: probe.probe, edit, startedAt: probe.started_at };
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
        ? alertBanner(s.alerts, {
            dismiss: this._dismiss,
            startRest: this._restFromAlert,
            dismissAll: this._dismissAll,
            busy: this._alertBusy,
          })
        : nothing}
      ${s && !s.connected
        ? html`<div class="notice"><ha-icon icon="mdi:sleep"></ha-icon>Station asleep. Press its button to wake it.</div>`
        : nothing}
      ${this._notice
        ? html`<div class="notice warn" role="status"><ha-icon icon="mdi:alert-circle-outline"></ha-icon>${this._notice}</div>`
        : nothing}
      ${this._error
        ? html`<div class="msg">${this._error}</div>`
        : !s
          ? html`<div class="msg">Loading…</div>`
          : this._body(s)}
    </div>`;
  }

  // One quiet row, as Camera Hub's section heads: a label on the left, the
  // station's state on the right.
  private _header(s: Snapshot | null): TemplateResult {
    const soundOff = this._config.alarm_sound !== false && !this._soundReady;
    return html`<header>
      <span class="section">Probes</span>
      ${s
        ? html`<span class="stat ${s.connected ? "" : "off"}">
              <ha-icon icon=${s.connected ? "mdi:wifi" : "mdi:wifi-off"}></ha-icon>${s.connected ? "Station" : "Offline"}
            </span>
            ${s.station_battery !== null
              ? html`<span class="stat num" title="Station battery">
                  <ha-icon icon=${batteryIcon(s.station_battery, false)}></ha-icon>${s.station_battery}%
                </span>`
              : nothing}`
        : nothing}
      ${soundOff
        ? html`<button class="chip" @click=${this._unlockSound}>
            <ha-icon icon="mdi:volume-off"></ha-icon>Enable sound
          </button>`
        : nothing}
    </header>`;
  }

  private _body(s: Snapshot): TemplateResult {
    const probe = (n: number): ProbeView | undefined => s.probes.find((p) => p.probe === n);
    const sheetProbe = this._sheet ? probe(this._sheet.probe) : undefined;
    if (this._sheet && sheetProbe) {
      const n = sheetProbe.probe;
      const blocked = this._sheet.edit || canStart(sheetProbe)
        ? ""
        : sheetProbe.charging
          ? `Probe ${n} is in the dock. Take it out to start the cook.`
          : `No signal from probe ${n}. Bring it in range of the station.`;
      return html`<inkbird-cook-setup
        .foods=${this._foods}
        .unit=${this._unit}
        .probe=${n}
        .current=${this._sheet.edit ? sheetProbe.settings : null}
        .blocked=${blocked}
        .save=${this._save}
        @close=${() => (this._sheet = null)}
      ></inkbird-cook-setup>`;
    }
    const detail = this._detail === null ? undefined : probe(this._detail);
    if (detail) {
      const n = detail.probe;
      return html`<inkbird-cook-detail
        .probe=${detail}
        .foods=${this._foods}
        .history=${this._history.get(n)}
        .unit=${this._unit}
        .now=${this._now}
        .busy=${{ rest: this._pending.has(`rest:${n}`), stop: this._pending.has(`stop:${n}`) }}
        @back=${() => (this._detail = null)}
        @edit=${() => this._openSheet(detail, detail.settings !== null)}
        @rest=${() => void this._once(`rest:${n}`, () => this._call({ type: "inkbird_cook/start_rest", probe: n }))}
        @stop=${() => void this._once(`stop:${n}`, () => this._call({ type: "inkbird_cook/stop_cook", probe: n }))}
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
          setCook: () => this._openSheet(p, false),
        }),
      )}
    </div>`;
  }

  static override styles = [
    tokens,
    shared,
    tileStyles,
    alertStyles,
    css`
      :host {
        --ic-header: calc(var(--header-height, 56px) + var(--safe-area-inset-top, 0px));
        container-type: inline-size;
      }
      .card {
        display: flex;
        flex-direction: column;
        gap: var(--ic-gap);
        padding: var(--ic-gap);
        border-radius: var(--ic-radius-main);
        background: var(--ic-bg);
      }
      :host([panel]) .card {
        min-height: calc(100dvh - var(--ic-header));
      }
      header {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 8px 16px;
        min-height: 36px;
        padding: 0 2px;
      }
      header .section {
        margin-right: auto;
      }
      .stat {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        font-size: 13px;
        font-weight: 600;
        color: var(--ic-text-2);
        --mdc-icon-size: 18px;
      }
      .chip {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        min-height: 36px;
        padding: 0 14px;
        border: 1px solid var(--ic-hairline);
        border-radius: 999px;
        background: var(--ic-surface);
        color: var(--ic-text-2);
        font-size: 13px;
        font-weight: 600;
        white-space: nowrap;
        cursor: pointer;
        --mdc-icon-size: 18px;
      }
      /* The tiles share the height of the panel, up to a sensible size. */
      .grid {
        flex: 1;
        display: grid;
        gap: var(--ic-gap);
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
      @container (min-width: 880px) {
        .grid {
          grid-template-columns: repeat(4, minmax(0, 420px));
        }
      }
      @container (min-width: 1400px) {
        .grid {
          --gauge-max: 320px;
        }
      }
      .msg {
        padding: 48px 16px;
        text-align: center;
        color: var(--ic-text-2);
        font-size: 16px;
      }
      .notice {
        display: flex;
        align-items: center;
        gap: 10px;
        min-height: 44px;
        padding: 8px 14px;
        border-radius: var(--ic-radius-tile);
        border: 1px solid var(--ic-hairline);
        background: var(--ic-surface);
        color: var(--ic-text-2);
        font-size: 14px;
        font-weight: 500;
        --mdc-icon-size: 20px;
      }
      .notice.warn {
        color: var(--ic-amber);
        border-color: rgba(255, 176, 32, 0.3);
      }
      /* Short landscape screens: the wall tablet shows the card in about 672 px. */
      @media (max-height: 760px) {
        .card {
          gap: 8px;
          padding: 8px;
        }
        header {
          min-height: 32px;
        }
        .alert {
          padding: 8px 8px 8px 10px;
        }
      }
    `,
  ];
}

defineElement("inkbird-cook-card", InkbirdCookCard);

const windowWithCards = window as Window & {
  customCards?: { type: string; name: string; description: string }[];
};
windowWithCards.customCards = windowWithCards.customCards ?? [];
windowWithCards.customCards.push({
  type: "inkbird-cook-card",
  name: "Inkbird Cook",
  description: "Probe temperatures, cook setup and alarms for the Inkbird meat thermometer.",
});
