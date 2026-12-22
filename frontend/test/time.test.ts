import { describe, expect, test } from "bun:test";
import { countdown, duration, etaText } from "../src/time";

describe("duration", () => {
  test("minutes and hours", () => {
    expect(duration(20)).toBe("<1 min");
    expect(duration(42 * 60)).toBe("42 min");
    expect(duration(65 * 60)).toBe("1 h 5 min");
    expect(duration(120 * 60)).toBe("2 h");
  });
});

describe("etaText", () => {
  test("from the estimate", () => {
    expect(etaText(1000 + 42 * 60, 1000)).toBe("Done in 42 min");
    expect(etaText(null, 1000)).toBe("Estimating…");
    expect(etaText(990, 1000)).toBe("Done soon");
  });
});

describe("countdown", () => {
  test("minutes and seconds", () => {
    expect(countdown(452)).toBe("7:32");
    expect(countdown(3725)).toBe("1:02:05");
    expect(countdown(0.4)).toBe("0:01");
    expect(countdown(-30)).toBe("0:00");
  });
});
