import { describe, expect, test } from "bun:test";
import { batteryIcon, probeTitle, startTemp } from "../src/probe";
import { ambientState, status } from "../src/tile";
import type { Food, ProbeView } from "../src/types";

const base: ProbeView = {
  probe: 1,
  food_c: 40,
  ambient_c: 120,
  connected: true,
  charging: false,
  battery: 80,
  phase: "cooking",
  settings: {
    target_c: 54,
    label: "",
    food: "beef_steak",
    doneness: "medium_rare",
    pre_alarm_c: 3,
    ambient_min_c: 107,
    ambient_max_c: 135,
    rest_minutes: 10,
  },
  started_at: 1000,
  ready_at: null,
  rest_started_at: null,
  rest_ends_at: null,
  peak_c: null,
  eta: 1000 + 42 * 60,
  sample: null,
};

const foods: Food[] = [
  {
    id: "beef_steak",
    name: "Steak",
    category: "Beef",
    rest_minutes: 10,
    doneness: [
      { id: "rare", name: "Rare", target_c: 51.7 },
      { id: "medium_rare", name: "Medium rare", target_c: 57.2 },
    ],
  },
];

describe("status", () => {
  test("by phase", () => {
    expect(status(base, 1000, "°F").text).toBe("Done in 42 min");
    expect(status({ ...base, phase: "ready" }, 1000, "°F").text).toBe("Ready — take it off");
    expect(status({ ...base, phase: "resting", rest_ends_at: 1452, peak_c: 57.2 }, 1000, "°F")).toEqual({
      text: "Resting 7:32",
      tone: "",
      note: "Peak 135°",
    });
    expect(status({ ...base, charging: true }, 1000, "°F").text).toBe("In dock");
    expect(status({ ...base, connected: false }, 1000, "°F").tone).toBe("red");
    expect(status({ ...base, connected: false, phase: "idle" }, 1000, "°F").text).toBe("No probe");
  });
});

describe("ambientState", () => {
  test("outside the ambient range", () => {
    expect(ambientState(base)).toBe("");
    expect(ambientState({ ...base, ambient_c: 140 })).toBe("high");
    expect(ambientState({ ...base, ambient_c: 90 })).toBe("low");
  });
});

describe("probeTitle", () => {
  test("label, else food and doneness, else the probe state", () => {
    expect(probeTitle(base, foods)).toBe("Steak · Medium rare");
    expect(probeTitle({ ...base, settings: { ...base.settings!, label: "Ribeye" } }, foods)).toBe("Ribeye");
    expect(probeTitle({ ...base, settings: { ...base.settings!, food: "" } }, foods)).toBe("Custom cook");
    const idle = { ...base, settings: null, phase: "idle" as const };
    expect(probeTitle(idle, foods)).toBe("No cook");
    expect(probeTitle({ ...idle, charging: true }, foods)).toBe("In dock");
    expect(probeTitle({ ...idle, connected: false }, foods)).toBe("No probe");
  });
});

describe("batteryIcon", () => {
  test("steps of 10 %", () => {
    expect(batteryIcon(100, false)).toBe("mdi:battery");
    expect(batteryIcon(64, false)).toBe("mdi:battery-60");
    expect(batteryIcon(3, false)).toBe("mdi:battery-outline");
    expect(batteryIcon(97, true)).toBe("mdi:battery-charging-100");
    expect(batteryIcon(42, true)).toBe("mdi:battery-charging-40");
    expect(batteryIcon(0, true)).toBe("mdi:battery-charging-outline");
  });
});

describe("startTemp", () => {
  test("first logged food temperature of the cook", () => {
    expect(
      startTemp(base, [
        [900, 2, null],
        [1000, null, 100],
        [1015, 5, 101],
      ]),
    ).toBe(5);
  });

  test("cold meat without a log", () => {
    expect(startTemp(base, undefined)).toBe(4);
    expect(startTemp({ ...base, food_c: 1 }, undefined)).toBe(1);
  });
});
