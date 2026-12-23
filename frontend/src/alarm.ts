import { type TemplateResult, css, html, nothing } from "lit";
import { repeat } from "lit/directives/repeat.js";
import type { AlertKind, AlertView } from "./types";
import { probeColor } from "./probe";

export type Tone = "red" | "amber" | "green";

export function alertTone(kind: AlertKind): Tone {
  if (kind === "pre_alarm") return "amber";
  if (kind === "rest_done") return "green";
  return "red";
}

export interface BannerActions {
  dismiss(alert: AlertView): void;
  startRest(alert: AlertView): void;
  dismissAll(): void;
  /** A command for this alert is on its way: its buttons wait. */
  busy(alert: AlertView | null): boolean;
}

const KINDS: Record<AlertKind, { title: string; icon: string }> = {
  target: { title: "Target reached", icon: "mdi:thermometer-check" },
  pre_alarm: { title: "Almost at target", icon: "mdi:thermometer-chevron-up" },
  ambient_high: { title: "Ambient too hot", icon: "mdi:fire-alert" },
  ambient_low: { title: "Ambient too cool", icon: "mdi:snowflake-thermometer" },
  probe_lost: { title: "Probe signal lost", icon: "mdi:access-point-off" },
  rest_done: { title: "Rest done", icon: "mdi:timer-check-outline" },
};

export function alertBanner(alerts: AlertView[], actions: BannerActions): TemplateResult | typeof nothing {
  if (!alerts.length) return nothing;
  return html`<section class="alerts" role="alert">
    ${repeat(alerts, (alert) => alert.id, (alert) => {
      const busy = actions.busy(alert);
      return html`<div class="alert ${alertTone(alert.kind)}">
        <span class="alert-icon"><ha-icon icon=${KINDS[alert.kind].icon}></ha-icon></span>
        <div class="alert-text">
          <div class="alert-title">
            <span class="badge" style="--c:${probeColor(alert.probe)}">${alert.probe}</span>${KINDS[alert.kind].title}
          </div>
          <div class="alert-msg">${alert.message}</div>
        </div>
        <span class="alert-actions">
          ${alert.kind === "target"
            ? html`<button class="pill primary" ?disabled=${busy} @click=${() => actions.startRest(alert)}>
                <ha-icon icon="mdi:timer-sand"></ha-icon>Start rest
              </button>`
            : nothing}
          <button class="pill" ?disabled=${busy} @click=${() => actions.dismiss(alert)}>Dismiss</button>
        </span>
      </div>`;
    })}
    ${alerts.length > 1
      ? html`<div class="alert-all">
          <button class="pill" ?disabled=${actions.busy(null)} @click=${actions.dismissAll}>Dismiss all</button>
        </div>`
      : nothing}
  </section>`;
}

export const alertStyles = css`
  .alerts {
    position: sticky;
    top: var(--ic-header, 0px);
    z-index: 2;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .alert {
    --tone: var(--ic-red);
    --tone-rgb: 255, 69, 58;
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 10px 14px;
    padding: 10px 10px 10px 12px;
    border-radius: var(--ic-radius-tile);
    border: 1px solid rgba(var(--tone-rgb), 0.45);
    background:
      linear-gradient(rgba(var(--tone-rgb), 0.16), rgba(var(--tone-rgb), 0.16)),
      var(--ic-surface);
    box-shadow: 0 6px 24px rgba(0, 0, 0, 0.35);
    animation: glow 1.6s ease-in-out infinite alternate;
  }
  .alert.amber {
    --tone: var(--ic-amber);
    --tone-rgb: 255, 176, 32;
  }
  .alert.green {
    --tone: var(--ic-green);
    --tone-rgb: 50, 215, 75;
    animation: none;
  }
  @keyframes glow {
    from {
      border-color: rgba(var(--tone-rgb), 0.3);
    }
    to {
      border-color: rgba(var(--tone-rgb), 0.95);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .alert {
      animation: none;
    }
  }
  .alert-icon {
    display: grid;
    place-items: center;
    flex: none;
    width: 40px;
    height: 40px;
    border-radius: 50%;
    background: var(--tone);
    color: #0b0d10;
    --mdc-icon-size: 22px;
  }
  .alert-text {
    flex: 1 1 200px;
    min-width: 0;
  }
  .alert-title {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 16px;
    font-weight: 600;
  }
  .alert-title .badge {
    width: 20px;
    height: 20px;
    font-size: 12px;
  }
  .alert-msg {
    margin-top: 2px;
    font-size: 14px;
    color: var(--ic-text-2);
  }
  .alert-actions {
    display: flex;
    gap: 8px;
    margin-left: auto;
  }
  .alert-all {
    display: flex;
    justify-content: flex-end;
  }
`;

/**
 * A repeating beep with the Web Audio API. Browsers start an AudioContext only
 * after a user gesture, so `unlock` must run in a pointer event first.
 */
export class Beeper {
  private ctx?: AudioContext;
  private timer?: ReturnType<typeof setInterval>;

  get ready(): boolean {
    return this.ctx?.state === "running";
  }

  /** Returns a promise that settles when the browser allows sound. */
  unlock(): Promise<void> {
    if (!this.ctx) {
      const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return Promise.resolve();
      this.ctx = new Ctx();
    }
    return this.ctx.state === "running" ? Promise.resolve() : this.ctx.resume().catch(() => undefined);
  }

  set playing(on: boolean) {
    if (on && !this.timer) {
      this.pattern();
      this.timer = setInterval(() => this.pattern(), 1800);
    } else if (!on && this.timer) {
      clearInterval(this.timer);
      this.timer = undefined;
    }
  }

  // Three short beeps.
  private pattern(): void {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== "running") return;
    const t = ctx.currentTime;
    for (const offset of [0, 0.22, 0.44]) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "square";
      osc.frequency.value = 2200;
      gain.gain.setValueAtTime(0, t + offset);
      gain.gain.linearRampToValueAtTime(0.18, t + offset + 0.01);
      gain.gain.setValueAtTime(0.18, t + offset + 0.13);
      gain.gain.linearRampToValueAtTime(0, t + offset + 0.15);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t + offset);
      osc.stop(t + offset + 0.16);
    }
  }
}
