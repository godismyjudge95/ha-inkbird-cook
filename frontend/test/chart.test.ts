import { describe, expect, test } from "bun:test";
import { type Point, downsample, niceStep, niceTicks, pathOf, scale, segments, timeTicks } from "../src/chart";
import type { Sample } from "../src/types";

const id = (v: number) => v;

describe("segments", () => {
  test("a null value breaks the line", () => {
    const samples: Sample[] = [
      [0, 10, 100],
      [15, 11, null],
      [30, null, 102],
      [45, 13, 103],
    ];
    expect(segments(samples, 1, id)).toEqual([
      [
        [0, 10],
        [15, 11],
      ],
      [[45, 13]],
    ]);
    expect(segments(samples, 2, id)).toEqual([[[0, 100]], [[30, 102], [45, 103]]]);
  });

  test("a long time without samples breaks the line", () => {
    const samples: Sample[] = [
      [0, 10, null],
      [15, 11, null],
      [600, 20, null],
    ];
    expect(segments(samples, 1, id)).toHaveLength(2);
  });

  test("converts the values", () => {
    expect(segments([[0, 100, null]], 1, (c) => c * 1.8 + 32)).toEqual([[[0, 212]]]);
  });
});

describe("downsample", () => {
  const points: Point[] = Array.from({ length: 3000 }, (_, i) => [i * 15, Math.sin(i / 50) * 10 + i / 100]);

  test("keeps at most two points per bucket, in time order", () => {
    const out = downsample(points, 0, 2999 * 15, 300);
    expect(out.length).toBeLessThanOrEqual(600);
    expect(out.length).toBeGreaterThan(300);
    for (let i = 1; i < out.length; i++) expect(out[i][0]).toBeGreaterThan(out[i - 1][0]);
  });

  test("keeps the extremes", () => {
    const spike: Point[] = points.map((p, i) => (i === 1234 ? [p[0], 999] : p));
    const out = downsample(spike, 0, 2999 * 15, 100);
    expect(out.some((p) => p[1] === 999)).toBe(true);
  });

  test("short series are unchanged", () => {
    const few = points.slice(0, 50);
    expect(downsample(few, 0, 1000, 100)).toBe(few);
  });
});

describe("scales and ticks", () => {
  test("linear scale", () => {
    const y = scale(0, 100, 200, 0);
    expect(y(0)).toBe(200);
    expect(y(50)).toBe(100);
    expect(y(100)).toBe(0);
  });

  test("nice steps", () => {
    expect(niceStep(100, 5)).toBe(20);
    expect(niceStep(37, 4)).toBe(10);
    expect(niceStep(7, 3)).toBe(5);
    expect(niceTicks(32, 101, 20)).toEqual([40, 60, 80, 100]);
  });

  test("time ticks on whole local minutes", () => {
    const offset = 3600;
    const t0 = 1_000_000_020;
    const ticks = timeTicks(t0, t0 + 40 * 60, 6, offset);
    expect(ticks.length).toBeLessThanOrEqual(6);
    expect(ticks.length).toBeGreaterThanOrEqual(3);
    for (const t of ticks) expect((t + offset) % 600).toBe(0);
  });

  test("time ticks honour half-hour time zones", () => {
    const offset = 5.5 * 3600;
    const ticks = timeTicks(1_000_000_000, 1_000_000_000 + 6 * 3600, 6, offset);
    for (const t of ticks) expect((t + offset) % 3600).toBe(0);
  });
});

describe("pathOf", () => {
  test("a move for each run", () => {
    const d = pathOf(
      [
        [
          [0, 0],
          [1, 1],
        ],
        [[3, 3]],
      ],
      (t) => t * 10,
      (v) => 100 - v,
    );
    expect(d).toBe("M0.0 100.0L10.0 99.0M30.0 97.0");
  });
});
