// Measures the card in the preview page: the cost of one snapshot and of one
// clock tick with 4 cooks of 12 h (2880 samples each), in the grid and the
// detail view, with the CPU slowed 4× as on a wall tablet; the first render;
// the bundle size; and how long a tap shows nothing when a command takes
// 150 ms to answer.
//
//   bun run sim:perf
import { gzipSync } from "bun";
import { Page, closeBrowser, serve } from "./browser";

const RUNS = Number(process.env.RUNS ?? 40);
const TAPS = Number(process.env.TAPS ?? 5);
const THROTTLE = 4;

function stats(xs: number[]): string {
  const s = [...xs].sort((a, b) => a - b);
  const q = (p: number) => s[Math.min(s.length - 1, Math.floor(p * s.length))];
  return `median ${q(0.5).toFixed(2)} ms, p90 ${q(0.9).toFixed(2)}, min ${s[0].toFixed(2)}, max ${s.at(-1)!.toFixed(2)} (n=${s.length})`;
}

// One change, then the card and the detail view rendered and laid out.
const MEASURE = `async (n, step) => {
  const out = [];
  for (let i = 0; i < n; i++) {
    await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));
    const t0 = performance.now();
    step();
    await sim.card.updateComplete;
    const detail = sim.card.shadowRoot.querySelector("inkbird-cook-detail");
    if (detail) await detail.updateComplete;
    sim.card.shadowRoot.querySelector(".card").getBoundingClientRect();
    out.push(performance.now() - t0);
  }
  return out;
}`;

async function renderCost(page: Page, base: string): Promise<void> {
  await page.viewport(1280, 800);
  await page.load(base, "perf=1&latency=20");
  await page.until("sim.card.shadowRoot.querySelectorAll('.tile').length === 4 && sim.calls.filter((c) => c.message.type === 'inkbird_cook/history' && c.answeredAt).length === 4", 10000);
  await page.throttle(THROTTLE);
  const run = (step: string) => page.eval<number[]>(`(${MEASURE})(${RUNS}, () => { ${step} })`);
  console.log(`Render cost, CPU ×${THROTTLE}, 4 cooks × 2880 samples`);
  console.log(`  grid, snapshot      ${stats(await run("sim.tick()"))}`);
  console.log(`  grid, clock tick    ${stats(await run("sim.card._now = Date.now() / 1000"))}`);
  await page.throttle(1);
  await page.click(".tile", "Probe 1 details");
  await page.until("sim.card.shadowRoot.querySelector('inkbird-cook-detail')?.shadowRoot.querySelector('svg.chart path')");
  await page.throttle(THROTTLE);
  await page.send("Profiler.enable");
  await page.send("Profiler.setSamplingInterval", { interval: 100 });
  await page.send("Profiler.start");
  console.log(`  detail, snapshot    ${stats(await run("sim.tick()"))}`);
  const { profile } = (await page.send("Profiler.stop")) as { profile: Profile };
  console.log(`  detail, clock tick  ${stats(await run("sim.card._now = Date.now() / 1000"))}`);
  // Samples are 15 s apart, snapshots 2-5 s: most snapshots bring no new sample.
  console.log(`  detail, snapshot without a new sample  ${stats(await run("sim.publish()"))}`);
  console.log("  where the detail snapshot time goes (self time):");
  for (const [name, share] of topSelf(profile, 8)) console.log(`    ${(share * 100).toFixed(1).padStart(5)}%  ${name}`);
  await page.throttle(1);
}

interface Profile {
  nodes: { id: number; callFrame: { functionName: string; url: string; lineNumber: number } }[];
  samples: number[];
}

function topSelf(profile: Profile, n: number): [string, number][] {
  const byId = new Map(profile.nodes.map((node) => [node.id, node]));
  const counts = new Map<string, number>();
  let total = 0;
  for (const id of profile.samples) {
    const f = byId.get(id)!.callFrame;
    if (f.functionName === "(idle)" || f.functionName === "(program)") continue;
    const name = `${f.functionName || "(anonymous)"} ${f.url.split("/").at(-1)}:${f.lineNumber + 1}`;
    counts.set(name, (counts.get(name) ?? 0) + 1);
    total++;
  }
  return [...counts].sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => [k, v / total]);
}

async function firstRender(page: Page, base: string): Promise<void> {
  await page.viewport(1280, 800);
  await page.load(base, "perf=1&latency=20");
  await page.until("sim.calls.filter((c) => c.message.type === 'inkbird_cook/history' && c.answeredAt).length === 4", 10000);
  await page.throttle(THROTTLE);
  // A second card with the snapshot and the logs at hand: its first full render.
  const times = await page.eval<number[]>(`(async () => {
    const out = [];
    for (let i = 0; i < 10; i++) {
      const el = document.createElement("inkbird-cook-card");
      el.setConfig({ type: "custom:inkbird-cook-card" });
      el._history = new Map(sim.card._history);
      el._startedAt = new Map(sim.card._startedAt);
      el._foods = sim.card._foods;
      const t0 = performance.now();
      document.body.append(el);
      el._onSnapshot(sim.snapshot());
      await el.updateComplete;
      el.shadowRoot.querySelector(".card").getBoundingClientRect();
      out.push(performance.now() - t0);
      el.remove();
    }
    return out;
  })()`);
  await page.throttle(1);
  console.log(`First render of a card, CPU ×${THROTTLE}: ${stats(times)}`);
}

async function bundle(): Promise<void> {
  const file = Bun.file(`${import.meta.dir}/../../custom_components/inkbird_cook/frontend/inkbird-cook-card.js`);
  const bytes = new Uint8Array(await file.arrayBuffer());
  console.log(`Bundle (last bun run build): ${(bytes.length / 1024).toFixed(1)} KiB, ${(gzipSync(bytes).length / 1024).toFixed(1)} KiB gzip`);
}

// How long after a tap the card first shows a change on the control, and
// when the control is gone (the result), with a 150 ms round trip.
const WATCH = `(sel, text) => {
  const el = t.find(sel, text);
  const w = { el, text: el.textContent, disabled: el.disabled, busy: el.getAttribute("aria-busy") };
  window.__w = w;
  addEventListener("click", () => (w.at = performance.now()), { capture: true, once: true });
  return true;
}`;
const RESPONSE = `new Promise((resolve) => {
  const w = window.__w;
  let feedback;
  const gone = () => !w.el.isConnected || !w.el.getClientRects().length;
  const check = () => {
    if (w.at !== undefined) {
      const changed = gone() || w.el.disabled !== w.disabled || w.el.getAttribute("aria-busy") !== w.busy || w.el.textContent !== w.text;
      if (changed && feedback === undefined) feedback = performance.now() - w.at;
      if (gone()) return resolve([feedback, performance.now() - w.at]);
    }
    requestAnimationFrame(check);
  };
  check();
})`;

interface Tap {
  name: string;
  query?: string;
  before?: [string, string?][];
  push?: string;
  control: [string, string?];
}

const TAP_LIST: Tap[] = [
  { name: "tile → detail (local)", control: [".tile", "Probe 1 details"] },
  { name: "alert Dismiss", control: [".alert .pill", "Dismiss"] },
  { name: "alert Start rest", control: [".alert .pill", "Start rest"] },
  {
    name: "Dismiss all",
    push: `sim.alerts = [{ id: "x1", probe: 1, kind: "pre_alarm", at: 0, temp_c: 50, message: "x" }, ...sim.alerts]`,
    control: [".alert-all .pill", "Dismiss all"],
  },
  { name: "detail Start rest", before: [[".tile", "Probe 1 details"]], control: [".actions .pill", "Start rest"] },
  { name: "confirm Stop cook", before: [[".tile", "Probe 1 details"], [".actions .pill", "Stop cook"]], control: [".actions .pill.danger"] },
  { name: "Start cook (Go)", before: [['.tile[aria-label="Probe 4 details"] .set'], [".choice.food", "Custom"]], control: [".go"] },
];

async function responseTimes(page: Page, base: string): Promise<void> {
  console.log(`Tap response, 150 ms round trip, CPU ×1, ${TAPS} runs each: first change on the control / result`);
  await page.viewport(1280, 800);
  for (const tap of TAP_LIST) {
    const first: number[] = [];
    const done: number[] = [];
    for (let i = 0; i < TAPS; i++) {
      await page.load(base, tap.query ?? "latency=150");
      if (tap.push) await page.eval(`(() => { ${tap.push}; sim.publish(); })()`);
      for (const [sel, text] of tap.before ?? []) {
        await page.click(sel, text);
        await page.settle();
      }
      await page.eval(`(${WATCH})(${JSON.stringify(tap.control[0])}, ${JSON.stringify(tap.control[1] ?? null)})`);
      await page.click(tap.control[0], tap.control[1]);
      const [feedback, result] = await page.eval<[number, number]>(RESPONSE);
      first.push(feedback);
      done.push(result);
    }
    const med = (xs: number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];
    const range = (xs: number[]) => `${Math.min(...xs).toFixed(0)}–${Math.max(...xs).toFixed(0)}`;
    console.log(`  ${tap.name.padEnd(24)} first change ${med(first).toFixed(0).padStart(4)} ms (${range(first)})   result ${med(done).toFixed(0).padStart(4)} ms (${range(done)})`);
  }
}

const server = serve();
const page = await Page.open();
try {
  const only = process.argv[2];
  if (!only || only === "render") await renderCost(page, server.url);
  if (!only || only === "first") await firstRender(page, server.url);
  if (!only || only === "bundle") await bundle();
  if (!only || only === "taps") await responseTimes(page, server.url);
} finally {
  page.close();
  server.stop();
  await closeBrowser();
}
