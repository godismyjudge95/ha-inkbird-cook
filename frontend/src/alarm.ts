import { type TemplateResult, html, nothing } from "lit";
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
}

export function alertBanner(alerts: AlertView[], actions: BannerActions): TemplateResult | typeof nothing {
  if (!alerts.length) return nothing;
  return html`<section class="alerts" role="alert">
    ${alerts.map(
      (alert) => html`<div class="alert ${alertTone(alert.kind)}">
        <span class="badge" style="--c:${probeColor(alert.probe)}">${alert.probe}</span>
        <span class="alert-msg">${alert.message}</span>
        <span class="alert-actions">
          ${alert.kind === "target"
            ? html`<button class="btn solid" @click=${() => actions.startRest(alert)}>Start rest</button>`
            : nothing}
          <button class="btn" @click=${() => actions.dismiss(alert)}>Dismiss</button>
        </span>
      </div>`,
    )}
    ${alerts.length > 1
      ? html`<div class="alert-all"><button class="btn" @click=${actions.dismissAll}>Dismiss all</button></div>`
      : nothing}
  </section>`;
}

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
