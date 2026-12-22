import { describe, expect, test } from "bun:test";
import { START, SWEEP, angleAt, arcPath, fraction, polar } from "../src/gauge";

describe("fraction", () => {
  test("from start to target, clamped", () => {
    expect(fraction(30, 10, 50)).toBe(0.5);
    expect(fraction(5, 10, 50)).toBe(0);
    expect(fraction(60, 10, 50)).toBe(1);
    expect(fraction(null, 10, 50)).toBe(0);
  });

  test("a start above the target is full once the target is reached", () => {
    expect(fraction(50, 55, 50)).toBe(1);
    expect(fraction(40, 55, 50)).toBe(0);
  });
});

describe("geometry", () => {
  test("the arc runs from bottom left to bottom right", () => {
    expect(START).toBe(135);
    expect(angleAt(0)).toBe(135);
    expect(angleAt(1)).toBe(135 + SWEEP);
    const a = polar(100, 100, 80, angleAt(0));
    const b = polar(100, 100, 80, angleAt(1));
    expect(a.x).toBeCloseTo(100 - 80 * Math.SQRT1_2);
    expect(a.y).toBeCloseTo(100 + 80 * Math.SQRT1_2);
    expect(b.x).toBeCloseTo(100 + 80 * Math.SQRT1_2);
    expect(b.y).toBeCloseTo(a.y);
    expect(polar(100, 100, 80, angleAt(0.5)).y).toBeCloseTo(20);
  });

  test("large-arc flag past 180°", () => {
    expect(arcPath(100, 100, 80, 135, 405)).toContain(" 0 1 1 ");
    expect(arcPath(100, 100, 80, 135, 200)).toContain(" 0 0 1 ");
  });

  test("an empty arc does not go backwards", () => {
    const path = arcPath(100, 100, 80, 200, 150);
    const [, x1, y1, , , , , , , x2, y2] = path.split(" ");
    expect(x1).toBe(x2);
    expect(y1).toBe(y2);
  });
});
