import { type SVGTemplateResult, nothing, svg } from "lit";
import type { Sample } from "./types";
import { type Unit, formatUser, toUser } from "./units";
import { clock } from "./time";

/** [t, value] */
export type Point = [number, number];

/**
 * The runs of one series (1 food, 2 ambient) without gaps. A null value or more
 * than `maxGap` seconds between samples breaks the line.
 */
export function segments(samples: Sample[], index: 1 | 2, convert: (c: number) => number, maxGap = 120): Point[][] {
  const out: Point[][] = [];
  let run: Point[] = [];
  let last = -Infinity;
  for (const sample of samples) {
    const value = sample[index];
    if (value === null || sample[0] - last > maxGap) {
      if (run.length) out.push(run);
      run = [];
    }
    if (value !== null) run.push([sample[0], convert(value)]);
    last = sample[0];
  }
  if (run.length) out.push(run);
  return out;
}

/**
 * Keeps the lowest and highest point of each of `buckets` equal time slices,
 * in time order, so the line keeps its shape at about one point per pixel.
 */
export function downsample(points: Point[], t0: number, t1: number, buckets: number): Point[] {
  if (points.length <= buckets * 2 || t1 <= t0) return points;
  const out: Point[] = [];
  let bucket = -1;
  let lo: Point | null = null;
  let hi: Point | null = null;
  const flush = () => {
    if (!lo || !hi) return;
    if (lo === hi) out.push(lo);
    else if (lo[0] < hi[0]) out.push(lo, hi);
    else out.push(hi, lo);
  };
  for (const p of points) {
    const b = Math.min(Math.floor(((p[0] - t0) / (t1 - t0)) * buckets), buckets - 1);
    if (b !== bucket) {
      flush();
      bucket = b;
      lo = hi = p;
    } else {
      if (p[1] < lo![1]) lo = p;
      if (p[1] > hi![1]) hi = p;
    }
  }
  flush();
  return out;
}

export function scale(d0: number, d1: number, r0: number, r1: number): (v: number) => number {
  const k = d1 === d0 ? 0 : (r1 - r0) / (d1 - d0);
  return (v) => r0 + (v - d0) * k;
}

/** A tick step of 1, 2 or 5 × 10ⁿ that gives about `count` ticks. */
export function niceStep(range: number, count: number): number {
  const raw = Math.max(range, 1e-9) / Math.max(count, 1);
  const power = 10 ** Math.floor(Math.log10(raw));
  const unit = raw / power;
  return (unit <= 1 ? 1 : unit <= 2 ? 2 : unit <= 5 ? 5 : 10) * power;
}

export function niceTicks(min: number, max: number, s: number): number[] {
  const ticks: number[] = [];
  for (let v = Math.ceil(min / s - 1e-9) * s; v <= max + 1e-9; v += s) ticks.push(Math.round(v * 1e6) / 1e6);
  return ticks;
}

const TIME_STEPS = [60, 120, 300, 600, 900, 1800, 3600, 7200, 10800, 21600, 43200];

/**
 * Times on whole local minutes or hours, at most `count` of them. `offset` is
 * the local time zone in seconds east of UTC.
 */
export function timeTicks(t0: number, t1: number, count: number, offset: number): number[] {
  const s = TIME_STEPS.find((candidate) => (t1 - t0) / candidate <= count) ?? TIME_STEPS.at(-1)!;
  const ticks: number[] = [];
  for (let t = Math.ceil((t0 + offset) / s) * s - offset; t <= t1; t += s) ticks.push(t);
  return ticks;
}

export function pathOf(runs: Point[][], x: (t: number) => number, y: (v: number) => number): string {
  return runs
    .map((run) =>
      run.map((p, i) => `${i ? "L" : "M"}${x(p[0]).toFixed(1)} ${y(p[1]).toFixed(1)}`).join(""),
    )
    .join("");
}

export interface ChartProps {
  width: number;
  height: number;
  samples: Sample[];
  unit: Unit;
  color: string;
  /** In °C. */
  target: number | null;
  rangeMin: number | null;
  rangeMax: number | null;
}

const M = { left: 44, right: 12, top: 12, bottom: 28 };

export function chart(p: ChartProps): SVGTemplateResult {
  const convert = (c: number) => toUser(c, p.unit);
  const w = Math.max(p.width, 120);
  const h = p.height;
  const plotW = w - M.left - M.right;
  const food = segments(p.samples, 1, convert);
  const ambient = segments(p.samples, 2, convert);
  const target = p.target === null ? null : convert(p.target);
  const rMin = p.rangeMin === null ? null : convert(p.rangeMin);
  const rMax = p.rangeMax === null ? null : convert(p.rangeMax);

  const t0 = p.samples.length ? p.samples[0][0] : Date.now() / 1000 - 1800;
  const t1 = Math.max(p.samples.length ? p.samples.at(-1)![0] : t0, t0 + 600);

  const values = [...food.flat(), ...ambient.flat()].map((pt) => pt[1]);
  for (const v of [target, rMin, rMax]) if (v !== null) values.push(v);
  let lo = values.length ? Math.min(...values) : convert(0);
  let hi = values.length ? Math.max(...values) : convert(100);
  if (hi - lo < 10) hi = lo + 10;
  const ySteps = Math.max(2, Math.floor((h - M.top - M.bottom) / 40));
  const yStep = niceStep(hi - lo, ySteps);
  lo = Math.floor(lo / yStep) * yStep;
  hi = Math.ceil(hi / yStep) * yStep;

  const x = scale(t0, t1, M.left, w - M.right);
  const y = scale(lo, hi, h - M.bottom, M.top);
  const buckets = Math.max(Math.round(plotW), 10);
  const thin = (runs: Point[][]) => runs.map((run) => downsample(run, t0, t1, buckets));
  const offset = -new Date().getTimezoneOffset() * 60;
  // Labels are about 60 px wide and centred: keep them inside the plot.
  const xTicks = timeTicks(t0, t1, Math.max(2, Math.floor(plotW / 90)), offset).filter(
    (t) => x(t) >= M.left + 24 && x(t) <= w - M.right - 30,
  );

  return svg`<svg class="chart" viewBox="0 0 ${w} ${h}" width=${w} height=${h} role="img" aria-label="Temperature graph">
    ${rMin !== null && rMax !== null
      ? svg`<rect x=${M.left} width=${plotW} y=${y(rMax)} height=${Math.max(y(rMin) - y(rMax), 0)} fill="var(--ic-amber)" opacity="0.1"></rect>`
      : nothing}
    ${niceTicks(lo, hi, yStep).map(
      (v) => svg`<line x1=${M.left} x2=${w - M.right} y1=${y(v)} y2=${y(v)} stroke="var(--ic-grid)"></line>
        <text x=${M.left - 8} y=${y(v) + 4} text-anchor="end" class="axis">${formatUser(v, p.unit)}°</text>`,
    )}
    ${xTicks.map(
      (t) => svg`<text x=${x(t)} y=${h - 8} text-anchor="middle" class="axis">${clock(t)}</text>`,
    )}
    ${target !== null
      ? svg`<line x1=${M.left} x2=${w - M.right} y1=${y(target)} y2=${y(target)} stroke="var(--ic-text)" stroke-width="1.5" stroke-dasharray="6 5" opacity="0.7"></line>`
      : nothing}
    <path d=${pathOf(thin(ambient), x, y)} fill="none" stroke=${p.color} stroke-width="1.5" opacity="0.45" stroke-linejoin="round"></path>
    <path d=${pathOf(thin(food), x, y)} fill="none" stroke=${p.color} stroke-width="3" stroke-linejoin="round" stroke-linecap="round"></path>
  </svg>`;
}
