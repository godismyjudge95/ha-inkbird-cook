import { type SVGTemplateResult, nothing, svg } from "lit";

// A 270° arc open at the bottom. Angles are in degrees, clockwise from +x, as
// in SVG, where y points down: the arc starts at 135° (bottom left) and ends
// at 405° (bottom right).
export const START = 135;
export const SWEEP = 270;

export interface Point {
  x: number;
  y: number;
}

export function polar(cx: number, cy: number, r: number, degrees: number): Point {
  const a = (degrees * Math.PI) / 180;
  return { x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) };
}

/** An SVG path of the arc from `from` to `to` degrees, clockwise. */
export function arcPath(cx: number, cy: number, r: number, from: number, to: number): string {
  const sweep = Math.min(Math.max(to - from, 0), 359.99);
  const a = polar(cx, cy, r, from);
  const b = polar(cx, cy, r, from + sweep);
  const large = sweep > 180 ? 1 : 0;
  return `M ${a.x.toFixed(2)} ${a.y.toFixed(2)} A ${r} ${r} 0 ${large} 1 ${b.x.toFixed(2)} ${b.y.toFixed(2)}`;
}

/** How far `value` is from `start` to `target`, from 0 to 1. */
export function fraction(value: number | null, start: number, target: number): number {
  if (value === null) return 0;
  if (target <= start) return value >= target ? 1 : 0;
  return Math.min(Math.max((value - start) / (target - start), 0), 1);
}

export function angleAt(f: number): number {
  return START + SWEEP * f;
}

export interface GaugeProps {
  color: string;
  /** Food temperature, start and target in °C; null target when there is no cook. */
  value: number | null;
  start: number;
  target: number | null;
  preAlarm: number;
  /** Large text in the centre and the line under it. */
  main: string;
  sub: string;
  pulse?: boolean;
}

const C = 100;
const R = 84;

export function gauge(p: GaugeProps): SVGTemplateResult {
  const f = p.target === null ? 0 : fraction(p.value, p.start, p.target);
  const end = START + SWEEP;
  const tick =
    p.target !== null && p.preAlarm > 0 && p.target - p.preAlarm > p.start
      ? angleAt(fraction(p.target - p.preAlarm, p.start, p.target))
      : null;
  const inner = tick === null ? null : polar(C, C, R - 13, tick);
  const outer = tick === null ? null : polar(C, C, R + 13, tick);
  return svg`<svg class="gauge" viewBox="0 0 200 200" role="img" aria-label=${`${p.main} ${p.sub}`}>
    ${p.pulse ? svg`<circle class="pulse" cx=${C} cy=${C} r=${R} fill="none" stroke=${p.color} stroke-width="12"></circle>` : nothing}
    <path d=${arcPath(C, C, R, START, end)} fill="none" stroke="var(--ic-track)" stroke-width="14" stroke-linecap="round"></path>
    ${f > 0 ? svg`<path d=${arcPath(C, C, R, START, angleAt(f))} fill="none" stroke=${p.color} stroke-width="14" stroke-linecap="round"></path>` : nothing}
    ${inner && outer ? svg`<line x1=${inner.x} y1=${inner.y} x2=${outer.x} y2=${outer.y} stroke="var(--ic-fg)" stroke-width="3" stroke-linecap="round"></line>` : nothing}
    <text x=${C} y="108" text-anchor="middle" class="g-main">${p.main}</text>
    <text x=${C} y="140" text-anchor="middle" class="g-sub">${p.sub}</text>
  </svg>`;
}
