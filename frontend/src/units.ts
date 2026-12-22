// Temperatures arrive in °C. The card shows them in the unit of Home Assistant.

export type Unit = "°F" | "°C";

export function unitOf(temperature: string | undefined): Unit {
  return temperature === "°F" ? "°F" : "°C";
}

export function toUser(c: number, unit: Unit): number {
  return unit === "°F" ? c * 1.8 + 32 : c;
}

export function fromUser(value: number, unit: Unit): number {
  return unit === "°F" ? (value - 32) / 1.8 : value;
}

/** A difference of temperatures: no 32° offset. */
export function deltaToUser(c: number, unit: Unit): number {
  return unit === "°F" ? c * 1.8 : c;
}

export function deltaFromUser(value: number, unit: Unit): number {
  return unit === "°F" ? value / 1.8 : value;
}

/** The step of the steppers: 1 °F or 0.5 °C. */
export function step(unit: Unit): number {
  return unit === "°F" ? 1 : 0.5;
}

/** Rounds a value in the user unit to the precision the card shows. */
export function roundUser(value: number, unit: Unit): number {
  const s = step(unit);
  return Math.round(value / s) * s;
}

/** "131" in °F, "55.0" in °C, "—" when there is no reading. */
export function formatTemp(c: number | null | undefined, unit: Unit): string {
  if (c === null || c === undefined) return "—";
  return formatUser(toUser(c, unit), unit);
}

export function formatUser(value: number, unit: Unit): string {
  const text = unit === "°F" ? Math.round(value).toString() : (Math.round(value * 10) / 10).toFixed(1);
  return text === "-0" ? "0" : text.replace("-", "−");
}

/** A delta in the user unit with the degree sign: "5°". Whole degrees, or one decimal in °C when needed. */
export function formatDelta(c: number, unit: Unit): string {
  const value = Math.round(deltaToUser(c, unit) * 10) / 10;
  return `${Number.isInteger(value) ? value : value.toFixed(1)}°`;
}
