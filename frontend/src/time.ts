// Times are Unix seconds.

/** "42 min", "1 h 5 min", "<1 min" */
export function duration(seconds: number): string {
  const minutes = Math.round(seconds / 60);
  if (minutes < 1) return "<1 min";
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m === 0 ? `${h} h` : `${h} h ${m} min`;
}

/** "Done in 42 min", "Estimating…" without an estimate, "Done soon" when the estimate has passed. */
export function etaText(eta: number | null, now: number): string {
  if (eta === null) return "Estimating…";
  if (eta - now < 30) return "Done soon";
  return `Done in ${duration(eta - now)}`;
}

/** A countdown: "7:32", "1:02:05", "0:00" when it has passed. */
export function countdown(secondsLeft: number): string {
  const total = Math.max(0, Math.ceil(secondsLeft));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const ss = s.toString().padStart(2, "0");
  return h > 0 ? `${h}:${m.toString().padStart(2, "0")}:${ss}` : `${m}:${ss}`;
}

// One formatter: toLocaleTimeString with options builds a new one on every call.
const CLOCK = new Intl.DateTimeFormat([], { hour: "numeric", minute: "2-digit" });

/** The local clock time: "3:45 PM" or "15:45", as the browser formats it. */
export function clock(t: number): string {
  return CLOCK.format(t * 1000);
}
