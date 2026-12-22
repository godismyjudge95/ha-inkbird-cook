import { describe, expect, test } from "bun:test";
import {
  deltaFromUser,
  deltaToUser,
  formatDelta,
  formatTemp,
  fromUser,
  roundUser,
  toUser,
  unitOf,
} from "../src/units";

describe("conversion", () => {
  test("°C to °F and back", () => {
    expect(toUser(100, "°F")).toBe(212);
    expect(toUser(0, "°F")).toBe(32);
    expect(fromUser(212, "°F")).toBeCloseTo(100);
    expect(toUser(55, "°C")).toBe(55);
  });

  test("deltas have no 32° offset", () => {
    expect(deltaToUser(5, "°F")).toBe(9);
    expect(deltaFromUser(9, "°F")).toBe(5);
    expect(deltaToUser(3, "°C")).toBe(3);
  });

  test("unknown unit is °C", () => {
    expect(unitOf("°F")).toBe("°F");
    expect(unitOf("°C")).toBe("°C");
    expect(unitOf(undefined)).toBe("°C");
  });
});

describe("formatTemp", () => {
  test("whole degrees in °F, one decimal in °C", () => {
    expect(formatTemp(51.6667, "°F")).toBe("125");
    expect(formatTemp(51.6667, "°C")).toBe("51.7");
    expect(formatTemp(55, "°C")).toBe("55.0");
  });

  test("no reading is a dash", () => {
    expect(formatTemp(null, "°F")).toBe("—");
  });

  test("below zero has a minus sign", () => {
    expect(formatTemp(-20, "°C")).toBe("−20.0");
    expect(formatTemp(-17.9, "°F")).toBe("0");
  });
});

describe("steps", () => {
  test("round to 1 °F or 0.5 °C", () => {
    expect(roundUser(130.4, "°F")).toBe(130);
    expect(roundUser(54.7, "°C")).toBe(54.5);
    expect(roundUser(54.8, "°C")).toBe(55);
  });

  test("format deltas", () => {
    expect(formatDelta(5 / 1.8, "°F")).toBe("5°");
    expect(formatDelta(2.5, "°C")).toBe("2.5°");
  });
});
