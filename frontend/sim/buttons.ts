// Presses every control of the card in the preview page with real mouse,
// touch and key input, and checks the exact command it sends and what it
// shows after. Fails when a binding in src/ has no scenario.
//
//   bun run sim:buttons            all scenarios, tablet and phone
//   bun run sim:buttons -- alerts  scenarios whose name has "alerts"
import { type Binding, bindings } from "./bindings";
import { Page, closeBrowser, serve } from "./browser";
import presets from "./presets.json";
import { GESTURE_MS } from "../src/tap-guard";
import { type Unit, formatTemp, formatUser, fromUser } from "../src/units";

// Which control each binding in src/ belongs to. A binding missing here, or a
// control never pressed in a passing scenario, fails the run.
const CONTROLS: Record<string, string> = {
  "alarm.ts @click () => actions.dismiss(alert)": "alert.dismiss",
  "alarm.ts @click () => actions.startRest(alert)": "alert.startRest",
  "alarm.ts @click actions.dismissAll": "alert.dismissAll",
  "card.ts @click this._unlockSound": "header.enableSound",
  "card.ts @back () => (this._detail = null)": "detail.back",
  "card.ts @close () => (this._sheet = null)": "sheet.close",
  "card.ts @edit () => this._openSheet(detail, detail.settings !== null)": "detail.changeTarget",
  "card.ts @rest () => void this._once(`rest:${n}`, () => this._call({ type: \"inkbird_cook/start_rest\", probe: n }))": "detail.startRest",
  "card.ts @stop () => void this._once(`stop:${n}`, () => this._call({ type: \"inkbird_cook/stop_cook\", probe: n }))": "detail.confirmStop",
  "detail-view.ts @click () => (this._confirmStop = false)": "detail.keepCooking",
  "detail-view.ts @click () => (this._confirmStop = true)": "detail.stop",
  "detail-view.ts @click () => this._emit(\"back\")": "detail.back",
  "detail-view.ts @click () => this._emit(\"edit\")": "detail.setCook",
  "detail-view.ts @click () => this._emit(\"edit\") #2": "detail.changeTarget",
  "detail-view.ts @click () => this._emit(\"rest\")": "detail.startRest",
  "detail-view.ts @click () => this._emit(\"stop\")": "detail.confirmStop",
  "setup-sheet.ts @click () => (this._preAlarm = deltaFromUser(v, u))": "sheet.preAlarm",
  "setup-sheet.ts @click () => (this._rangeOn = false)": "sheet.rangeOff",
  "setup-sheet.ts @click () => (this._rangeOn = true)": "sheet.rangeOn",
  "setup-sheet.ts @click () => this._pickDoneness(d)": "sheet.doneness",
  "setup-sheet.ts @click () => this._pickFood(f)": "sheet.food",
  "setup-sheet.ts @click () => this._pickFood(null)": "sheet.custom",
  "setup-sheet.ts @click () => this.dispatchEvent(new CustomEvent(\"close\"))": "sheet.close",
  "setup-sheet.ts @click minusH.click": "stepper.minus.key",
  "setup-sheet.ts @click plusH.click": "stepper.plus.key",
  "setup-sheet.ts @click this._back": "sheet.back",
  "setup-sheet.ts @click this._submit": "sheet.go",
  "setup-sheet.ts @input (e: Event) => (this._label = (e.target as HTMLInputElement).value)": "sheet.label",
  "setup-sheet.ts @lostpointercapture stop": "stepper.minus.hold",
  "setup-sheet.ts @lostpointercapture stop #2": "stepper.plus.hold",
  "setup-sheet.ts @pointercancel stop": "stepper.cancel",
  "setup-sheet.ts @pointercancel stop #2": "stepper.cancel",
  "setup-sheet.ts @pointerdown minusH.down": "stepper.minus.hold",
  "setup-sheet.ts @pointerdown plusH.down": "stepper.plus.hold",
  "setup-sheet.ts @pointerup stop": "stepper.minus.hold",
  "setup-sheet.ts @pointerup stop #2": "stepper.plus.hold",
  "tile.ts @click (e: Event) => { e.stopPropagation(); ctx.setCook(p.probe); }": "tile.setCook",
  "tile.ts @click open": "tile.open",
  "tile.ts @keydown key": "tile.key",
};

type Message = Record<string, unknown>;
const round2 = (v: number) => Math.round(v * 100) / 100;
const f = (v: number) => fromUser(v, "°F");
const sleep = (ms: number) => Bun.sleep(ms);

class Check extends Error {}
function eq(actual: unknown, expected: unknown, what: string): void {
  const a = JSON.stringify(actual);
  const e = JSON.stringify(expected);
  if (a !== e) throw new Check(`${what}\n      expected ${e}\n      got      ${a}`);
}
function ok(value: unknown, what: string): void {
  if (!value) throw new Check(what);
}

const pressed = new Set<string>();

/** One scenario's view of the page: presses controls and reads the result. */
class Card {
  private mark = 0;
  private lastTap = 0;
  constructor(
    readonly page: Page,
    readonly unit: Unit,
  ) {}

  /** A person reads the screen before the next tap: wait out the card's double-tap window. */
  private async pace(): Promise<void> {
    const wait = this.lastTap + GESTURE_MS + 50 - Date.now();
    if (wait > 0) await sleep(wait);
  }

  /** Clicks a control with the mouse and records it as pressed. */
  async press(control: string, selector: string, text?: string, clickCount = 1): Promise<void> {
    await this.pace();
    await this.page.click(selector, text, clickCount);
    this.lastTap = Date.now();
    pressed.add(control);
    await this.page.settle();
  }

  /**
   * Two taps on the same spot 80 ms apart. With the default 200 ms round trip the
   * first command is still on its way; with a short one its answer has already
   * changed what is under the finger.
   */
  async doubleTap(control: string, selector: string, text?: string, roundTrip = 200): Promise<void> {
    const { x, y } = await this.page.point(selector, text);
    const latency = await this.page.eval<number>("sim.latency");
    await this.page.eval(`sim.latency = ${roundTrip}`);
    await this.pace();
    for (const n of [1, 2]) {
      await this.page.mouse("mousePressed", x, y, n);
      await this.page.mouse("mouseReleased", x, y, n);
      if (n === 1) await sleep(80);
    }
    this.lastTap = Date.now();
    pressed.add(control);
    await this.idle();
    await this.page.eval(`sim.latency = ${latency}`);
  }

  async keyOn(control: string, selector: string, text: string | undefined, key: "Enter" | " "): Promise<void> {
    await this.page.eval(`t.focus(${JSON.stringify(selector)}, ${JSON.stringify(text ?? null)})`);
    await this.page.key(key);
    pressed.add(control);
    await this.page.settle();
  }

  /** Holds the mouse on a control for `ms`, optionally sliding off it first. */
  async hold(control: string, selector: string, text: string, ms: number, slideOff = false): Promise<void> {
    await this.pace();
    const { x, y } = await this.page.point(selector, text);
    await this.page.mouse("mouseMoved", x, y);
    await this.page.mouse("mousePressed", x, y);
    if (slideOff) await this.page.mouse("mouseMoved", x + 300, y - 200);
    await sleep(ms);
    await this.page.mouse("mouseReleased", slideOff ? x + 300 : x, slideOff ? y - 200 : y);
    this.lastTap = Date.now();
    pressed.add(control);
    await this.page.settle();
  }

  /** A finger on a control that the browser takes over (a scroll starting): pointercancel. */
  async touchCancel(control: string, selector: string, text: string, ms: number): Promise<void> {
    const { x, y } = await this.page.point(selector, text);
    await this.page.touch("touchStart", x, y);
    await sleep(ms);
    await this.page.touch("touchCancel", x, y);
    pressed.add(control);
    await this.page.settle();
  }

  /** Every command answered and rendered. */
  async idle(): Promise<void> {
    await this.page.until("sim.calls.every((c) => c.answeredAt)", 5000);
    await this.page.settle();
  }

  /** The commands since the last call, without presets and history loads. */
  async commands(): Promise<Message[]> {
    await this.idle();
    const all = await this.page.eval<Message[]>("sim.calls.map((c) => c.message)");
    const out = all.slice(this.mark).filter((m) => m.type !== "inkbird_cook/presets" && m.type !== "inkbird_cook/history");
    this.mark = all.length;
    return out;
  }

  async expectCommands(expected: Message[], what: string): Promise<void> {
    eq(await this.commands(), expected, `${what}: commands sent`);
  }

  has(selector: string, text?: string): Promise<boolean> {
    return this.page.eval(`t.has(${JSON.stringify(selector)}, ${JSON.stringify(text ?? null)})`);
  }
  text(selector: string): Promise<string> {
    return this.page.eval(`t.text(${JSON.stringify(selector)})`);
  }
  texts(selector: string): Promise<string[]> {
    return this.page.eval(`t.texts(${JSON.stringify(selector)})`);
  }
  async expectText(selector: string, expected: string, what: string): Promise<void> {
    eq(await this.text(selector), expected, what);
  }
  async expectShown(selector: string, text: string | undefined, shown: boolean, what: string): Promise<void> {
    eq(await this.has(selector, text), shown, what);
  }
  async disabled(selector: string, text?: string): Promise<boolean> {
    return this.page.eval(`!!t.find(${JSON.stringify(selector)}, ${JSON.stringify(text ?? null)})?.disabled`);
  }

  /** Changes the station in the fake server and pushes a snapshot. */
  async push(js: string): Promise<void> {
    await this.page.eval(`(() => { ${js}; sim.publish(); })()`);
    await this.page.settle();
  }

  deg(c: number): string {
    return `${formatTemp(c, this.unit)}°`;
  }
  async title(): Promise<string> {
    return this.text("h2");
  }
}

const TILE = (n: number) => `.tile[aria-label="Probe ${n} details"]`;
const SET = (n: number) => `${TILE(n)} .set`;
const ACTION = ".actions .pill";
const SHEET_BACK = ".sheet .top .icon-btn";
const DETAIL_BACK = ".detail .top .icon-btn";
const VALUE = (name: string) => `.stepper .value[aria-label="${name}"]`;
const PRE = ".col:first-child .chips .chip";
const RANGE = ".col:last-child .chips .chip";

async function backToGrid(c: Card): Promise<void> {
  await c.press("detail.back", DETAIL_BACK, "Back");
  eq((await c.texts(".tile")).length, 4, "back from the detail view shows the grid");
}

interface Scenario {
  name: string;
  query: string;
  run(c: Card): Promise<void>;
}

const station = "Saved, but the station did not take the alarm. It may be asleep.";

const scenarios: Scenario[] = [
  {
    name: "alerts",
    query: "latency=20",
    async run(c) {
      await c.commands();
      await c.press("header.enableSound", "header .chip", "Enable sound");
      await c.page.until("!t.has('header .chip')");

      await c.press("alert.startRest", ".alert .pill", "Start rest");
      await c.expectCommands(
        [
          { type: "inkbird_cook/start_rest", probe: 2 },
          { type: "inkbird_cook/dismiss_alert", alert_id: "a1" },
        ],
        "Start rest on a target alert",
      );
      await c.expectShown(".alert", undefined, false, "the alert is gone after Start rest");

      const alert = (id: string, probe: number, kind: string) =>
        `{ id: "${id}", probe: ${probe}, kind: "${kind}", at: Math.floor(Date.now() / 1000), temp_c: 50, message: "${id} message" }`;
      await c.push(`sim.alerts = [${alert("a2", 1, "pre_alarm")}, ${alert("a3", 1, "ambient_high")}]`);
      await c.expectShown(".alert-all .pill", "Dismiss all", true, "Dismiss all shows with two alerts");
      await c.press("alert.dismiss", ".alert .pill", "Dismiss");
      await c.expectCommands([{ type: "inkbird_cook/dismiss_alert", alert_id: "a2" }], "Dismiss");
      eq(await c.texts(".alert-msg"), ["a3 message"], "the other alert stays");
      await c.expectShown(".alert-all .pill", "Dismiss all", false, "no Dismiss all for one alert");

      await c.push(`sim.alerts = [${alert("a4", 2, "rest_done")}, ...sim.alerts]`);
      await c.press("alert.dismissAll", ".alert-all .pill", "Dismiss all");
      await c.expectCommands([{ type: "inkbird_cook/dismiss_alert" }], "Dismiss all");
      await c.expectShown(".alert", undefined, false, "no alerts after Dismiss all");

      await c.push(`sim.alerts = [${alert("a5", 1, "probe_lost")}]`);
      await c.doubleTap("alert.dismiss", ".alert .pill", "Dismiss");
      await c.expectCommands([{ type: "inkbird_cook/dismiss_alert", alert_id: "a5" }], "a double tap on Dismiss");
      await c.expectShown(".notice.warn", undefined, false, "a double tap on Dismiss shows no error");

      await c.push(`sim.alerts = [${alert("a6", 1, "target")}]`);
      await c.doubleTap("alert.startRest", ".alert .pill", "Start rest");
      await c.expectCommands(
        [
          { type: "inkbird_cook/start_rest", probe: 1 },
          { type: "inkbird_cook/dismiss_alert", alert_id: "a6" },
        ],
        "a double tap on Start rest",
      );
      await c.expectShown(".notice.warn", undefined, false, "a double tap on Start rest shows no error");

      // The next alert moves up under the finger: the second tap must not dismiss it.
      await c.push(`sim.alerts = [${alert("a8", 1, "pre_alarm")}, ${alert("a9", 2, "ambient_high")}]`);
      await c.doubleTap("alert.dismiss", ".alert .pill", "Dismiss", 10);
      await c.expectCommands([{ type: "inkbird_cook/dismiss_alert", alert_id: "a8" }], "a fast double tap on Dismiss");
      eq(await c.texts(".alert-msg"), ["a9 message"], "a fast double tap on Dismiss keeps the next alert");
      await c.push(`sim.alerts = []`);

      // Another screen dismissed it first.
      await c.push(`sim.alerts = [${alert("a7", 1, "pre_alarm")}]`);
      await c.page.eval(`sim.alerts = []`);
      await c.press("alert.dismiss", ".alert .pill", "Dismiss");
      await c.expectCommands([{ type: "inkbird_cook/dismiss_alert", alert_id: "a7" }], "Dismiss of an alert already gone");
      await c.expectShown(".notice.warn", undefined, false, "Dismiss of an alert already gone shows no error");
    },
  },
  {
    name: "tiles",
    query: "latency=20",
    async run(c) {
      await c.commands();
      await c.press("tile.open", TILE(1));
      eq(await c.title(), "Steak · Medium rare", "a tap on tile 1 opens its detail view");
      await backToGrid(c);

      for (const [key, probe, title] of [["Enter", 2, "Brisket"], [" ", 4, "No cook"]] as const) {
        await c.keyOn("tile.key", TILE(probe), undefined, key);
        eq(await c.title(), title, `${JSON.stringify(key)} on tile ${probe} opens its detail view`);
        eq(await c.page.eval("t.keys.at(-1)"), { key, prevented: true }, `${JSON.stringify(key)} on a tile does not also scroll the page`);
        await backToGrid(c);
      }

      for (const key of ["Enter", " "] as const) {
        await c.keyOn("tile.setCook", SET(4), undefined, key);
        eq(await c.title(), "Choose food", `${JSON.stringify(key)} on Set cook opens the setup`);
        await c.press("sheet.close", ".sheet .close", "Close");
        eq((await c.texts(".tile")).length, 4, `Close after ${JSON.stringify(key)} on Set cook goes back to the grid`);
      }

      await c.press("tile.setCook", SET(4));
      eq(await c.title(), "Choose food", "Set cook opens the setup");
      await c.press("sheet.close", ".sheet .close", "Close");

      await c.expectShown(SET(3), undefined, false, "no Set cook for a probe in the dock");
      await c.press("tile.open", TILE(3));
      ok(await c.disabled(ACTION, "Set cook"), "Set cook is disabled in the detail view of a docked probe");
      await backToGrid(c);

      await c.push("Object.assign(sim.probes[3], { connected: false })");
      await c.expectShown(SET(4), undefined, false, "no Set cook for a probe with no signal");
      await c.press("tile.open", TILE(4));
      ok(await c.disabled(ACTION, "Set cook"), "Set cook is disabled in the detail view of a probe with no signal");
      await c.page.click(ACTION, "Set cook").catch(() => undefined);
      await c.page.settle();
      eq(await c.title(), "No probe", "a tap on a disabled Set cook does nothing");
      await backToGrid(c);
      await c.expectCommands([], "the tiles");
    },
  },
  {
    name: "setup",
    query: "latency=20",
    async run(c) {
      await c.press("tile.setCook", SET(4));
      eq(await c.title(), "Choose food", "the setup starts at the food");
      const steak = presets.foods.find((food) => food.doneness.length > 1)!;
      await c.doubleTap("sheet.food", ".choice.food", steak.name);
      eq(await c.title(), steak.name, "a double tap on a food stops at its doneness");
      await c.press("sheet.back", SHEET_BACK, "Back");
      for (const food of presets.foods) {
        await c.press("sheet.food", ".choice.food", food.name);
        const many = food.doneness.length > 1;
        for (const d of food.doneness) {
          if (many) {
            eq(await c.title(), food.name, `${food.name} asks for the doneness`);
            await c.press("sheet.doneness", ".choice.doneness", d.name);
          }
          eq(await c.title(), "Settings", `${food.name} ${d.name} goes to the settings`);
          await c.expectText(VALUE("target"), c.deg(d.target_c), `${food.name} ${d.name} target`);
          await c.expectText(VALUE("rest minutes"), `${food.rest_minutes} min`, `${food.name} rest`);
          await c.expectText(".go", `Start cook · ${c.deg(d.target_c)}`, `${food.name} ${d.name} Go`);
          await c.press("sheet.back", SHEET_BACK, "Back");
        }
        if (many) await c.press("sheet.back", SHEET_BACK, "Back");
        eq(await c.title(), "Choose food", `Back from ${food.name} goes to the foods`);
      }

      await c.press("sheet.custom", ".choice.food", "Custom");
      await c.expectText(VALUE("target"), "160°", "Custom starts at 160°");
      await c.press("stepper.plus.hold", ".stepper .icon-btn", "Raise target");
      await c.expectText(VALUE("target"), "161°", "a tap on + raises the target by 1°");
      await c.press("stepper.minus.hold", ".stepper .icon-btn", "Lower target");
      await c.press("stepper.minus.hold", ".stepper .icon-btn", "Lower target");
      await c.expectText(VALUE("target"), "159°", "two taps on − lower it by 2°");
      await c.keyOn("stepper.plus.key", ".stepper .icon-btn", "Raise target", "Enter");
      await c.keyOn("stepper.plus.key", ".stepper .icon-btn", "Raise target", " ");
      await c.keyOn("stepper.minus.key", ".stepper .icon-btn", "Lower target", "Enter");
      await c.expectText(VALUE("target"), "160°", "Enter and Space on the steppers step once each");

      await c.hold("stepper.plus.hold", ".stepper .icon-btn", "Raise target", 1500);
      const held = Number.parseInt(await c.text(VALUE("target")));
      ok(held >= 165 && held <= 172, `holding + for 1.5 s repeats (160° → ${held}°)`);
      await sleep(600);
      eq(Number.parseInt(await c.text(VALUE("target"))), held, "the repeat stops on release");
      await c.hold("stepper.minus.hold", ".stepper .icon-btn", "Lower target", 900, true);
      const slid = Number.parseInt(await c.text(VALUE("target")));
      ok(slid < held, "holding − lowers the target, also after the finger slides off");
      await sleep(600);
      eq(Number.parseInt(await c.text(VALUE("target"))), slid, "the repeat stops on release off the button");
      await c.touchCancel("stepper.cancel", ".stepper .icon-btn", "Raise target", 700);
      const cancelled = Number.parseInt(await c.text(VALUE("target")));
      await sleep(600);
      eq(Number.parseInt(await c.text(VALUE("target"))), cancelled, "the repeat stops when the browser cancels the touch");
      ok(cancelled > slid, "a touch on + raises the target");
      const target = cancelled;

      await c.press("sheet.preAlarm", PRE, "Off");
      eq(await c.texts(`${PRE}.on`), ["Off"], "pre-alarm Off");
      await c.press("sheet.preAlarm", PRE, "10°");
      eq(await c.texts(`${PRE}.on`), ["10°"], "pre-alarm 10°");

      await c.press("sheet.rangeOn", RANGE, "On");
      await c.expectText(VALUE("ambient low"), "225°", "ambient low starts at 225°");
      await c.expectText(VALUE("ambient high"), "275°", "ambient high starts at 275°");
      await c.hold("stepper.plus.hold", ".stepper .icon-btn", "Raise ambient low", 4500);
      await c.expectText(VALUE("ambient low"), "274°", "ambient low stops 1° under high");
      await c.press("stepper.minus.hold", ".stepper .icon-btn", "Lower ambient high");
      await c.expectText(VALUE("ambient high"), "275°", "ambient high stays 1° over low");
      await c.press("stepper.minus.hold", ".stepper .icon-btn", "Lower ambient low");
      await c.press("stepper.minus.hold", ".stepper .icon-btn", "Lower ambient high");
      await c.expectText(VALUE("ambient low"), "273°", "ambient low −");
      await c.expectText(VALUE("ambient high"), "274°", "ambient high −");
      await c.press("sheet.rangeOff", RANGE, "Off");
      await c.expectShown(VALUE("ambient low"), undefined, false, "ambient range Off hides the limits");
      await c.press("sheet.rangeOn", RANGE, "On");
      await c.expectText(VALUE("ambient low"), "273°", "ambient range On keeps the limits");

      for (let i = 0; i < 6; i++) await c.press("stepper.minus.hold", ".stepper .icon-btn", "Lower rest minutes");
      await c.expectText(VALUE("rest minutes"), "0 min", "rest stops at 0 min");
      await c.press("stepper.plus.hold", ".stepper .icon-btn", "Raise rest minutes");
      await c.press("stepper.plus.hold", ".stepper .icon-btn", "Raise rest minutes");
      await c.expectText(VALUE("rest minutes"), "2 min", "rest +");

      await c.press("sheet.label", "input");
      await c.page.insertText("  Ribeye  ");
      await c.page.settle();
      await c.commands();
      await c.doubleTap("sheet.go", ".go");
      await c.expectCommands(
        [
          {
            type: "inkbird_cook/start_cook",
            probe: 4,
            target_c: round2(f(target)),
            label: "Ribeye",
            food: "",
            doneness: "",
            pre_alarm_c: round2(10 / 1.8),
            rest_minutes: 2,
            ambient_min_c: round2(f(273)),
            ambient_max_c: round2(f(274)),
          },
        ],
        "a double tap on Start cook",
      );
      eq((await c.texts(".tile")).length, 4, "Start cook goes back to the grid");
      await c.expectText(`${TILE(4)} .title`, "Ribeye", "tile 4 shows the label");
    },
  },
  {
    name: "edit",
    query: "latency=20",
    async run(c) {
      await c.press("tile.open", TILE(1));
      await c.press("detail.changeTarget", ACTION, "Change target");
      eq(await c.title(), "Change cook", "Change target opens the settings of the cook");
      await c.expectShown(SHEET_BACK, "Back", false, "no Back when changing a cook");
      await c.expectText(VALUE("target"), "135°", "the target of the cook");
      await c.expectText(".go", "Save", "the button says Save");
      await c.commands();
      await c.press("sheet.go", ".go");
      await c.expectCommands(
        [
          {
            type: "inkbird_cook/start_cook",
            probe: 1,
            target_c: 57.22,
            label: "",
            food: "beef_steak",
            doneness: "medium_rare",
            pre_alarm_c: round2(f(37)),
            rest_minutes: 10,
            ambient_min_c: round2(f(225)),
            ambient_max_c: round2(f(275)),
          },
        ],
        "Save without changes sends the cook as it is",
      );
      eq(await c.title(), "Steak · Medium rare", "Save goes back to the detail view");

      await c.press("detail.changeTarget", ACTION, "Change target");
      await c.page.eval(`sim.failNext.set("inkbird_cook/start_cook", { code: "invalid", message: "The ambient minimum must be below the maximum" })`);
      await c.press("sheet.go", ".go");
      await c.idle();
      await c.expectText(".error", "The ambient minimum must be below the maximum", "an error keeps the sheet open with the message");
      ok(!(await c.disabled(".go")), "Save works again after an error");
      await c.press("sheet.close", ".sheet .close", "Close");
      eq(await c.title(), "Steak · Medium rare", "Close goes back to the detail view");
    },
  },
  {
    name: "detail",
    query: "latency=20",
    async run(c) {
      await c.press("tile.open", TILE(1));
      await c.commands();
      await c.press("detail.stop", ACTION, "Stop cook");
      await c.expectText(".confirm", "Stop this cook?", "Stop cook asks first");
      await c.press("detail.keepCooking", ACTION, "Keep cooking");
      await c.expectShown(".confirm", undefined, false, "Keep cooking closes the question");
      await c.expectCommands([], "Stop cook, Keep cooking");

      await c.doubleTap("detail.startRest", ACTION, "Start rest");
      await c.expectCommands([{ type: "inkbird_cook/start_rest", probe: 1 }], "a double tap on Start rest");
      ok((await c.text(".detail .status")).startsWith("Resting"), "the detail view shows the rest");
      await c.expectShown(ACTION, "Start rest", false, "no Start rest while resting");

      // The confirm Stop cook appears under the finger: a double tap must still ask.
      await c.doubleTap("detail.stop", ACTION, "Stop cook", 10);
      await c.expectCommands([], "a double tap on Stop cook sends nothing");
      await c.expectText(".confirm", "Stop this cook?", "a double tap on Stop cook still asks");
      // The answer comes back before the second tap, so Set cook is under the finger.
      await c.doubleTap("detail.confirmStop", `${ACTION}.danger`, undefined, 10);
      await c.expectCommands([{ type: "inkbird_cook/stop_cook", probe: 1 }], "a double tap on the confirm Stop cook");
      await c.expectShown(ACTION, "Set cook", true, "a stopped probe offers Set cook");
      eq(await c.title(), "No cook", "a double tap on the confirm Stop cook does not open Set cook");
      ok(!(await c.disabled(ACTION, "Set cook")), "Set cook is enabled for a probe out of the dock");
      await c.press("detail.setCook", ACTION, "Set cook");
      eq(await c.title(), "Choose food", "Set cook in the detail view starts a new cook");
      await c.press("sheet.close", ".sheet .close", "Close");
      eq(await c.title(), "No cook", "Close goes back to the detail view");
      await backToGrid(c);

      await c.press("tile.open", TILE(2));
      await c.expectShown(ACTION, "Start rest", false, "no Start rest while resting");
      await c.expectShown(ACTION, "Change target", true, "Change target while resting");
      await c.push(`Object.assign(sim.probes[1], { phase: "done" })`);
      await c.expectShown(ACTION, "Change target", false, "no Change target when the rest is done");
      await c.expectShown(ACTION, "Stop cook", true, "Stop cook when the rest is done");

      await c.page.eval(`sim.failNext.set("inkbird_cook/stop_cook", { code: "station_alarm", message: ${JSON.stringify(station)} })`);
      await c.press("detail.stop", ACTION, "Stop cook");
      await c.press("detail.confirmStop", `${ACTION}.danger`);
      await c.expectCommands([{ type: "inkbird_cook/stop_cook", probe: 2 }], "Stop cook with a station failure");
      await c.expectText(".notice.warn", station, "the station failure shows as a notice");
      await c.expectShown(ACTION, "Set cook", true, "the cook is stopped all the same");
    },
  },
  {
    name: "remote",
    query: "latency=20",
    async run(c) {
      // The probe goes back in the dock while its setup is open.
      await c.press("tile.setCook", SET(4));
      await c.press("sheet.custom", ".choice.food", "Custom");
      await c.push("Object.assign(sim.probes[3], { charging: true })");
      ok(await c.disabled(".go"), "Start cook is disabled while the probe is in the dock");
      await c.expectText(".sheet .note", "Probe 4 is in the dock. Take it out to start the cook.", "the sheet says why");
      await c.push("Object.assign(sim.probes[3], { charging: false, connected: false })");
      ok(await c.disabled(".go"), "Start cook is disabled while the probe has no signal");
      await c.push("Object.assign(sim.probes[3], { connected: true })");
      ok(!(await c.disabled(".go")), "Start cook works again when the probe is back");
      await c.expectShown(".sheet .note", undefined, false, "no note when the probe is back");
      await c.press("sheet.close", ".sheet .close", "Close");

      // The cook is stopped on another screen while its settings are open here.
      await c.press("tile.open", TILE(1));
      await c.press("detail.changeTarget", ACTION, "Change target");
      await c.commands();
      await c.push(`Object.assign(sim.probes[0], { phase: "idle", settings: null, started_at: null, eta: null })`);
      eq(await c.title(), "No cook", "the change sheet closes when its cook is stopped elsewhere");
      await c.expectText(".notice.warn", "The cook on probe 1 was stopped on another screen.", "the card says why");
      await c.expectCommands([], "a cook stopped elsewhere");

      // The stop question is open while the cook ends elsewhere, or a new one starts.
      await backToGrid(c);
      await c.press("tile.open", TILE(2));
      await c.press("detail.stop", ACTION, "Stop cook");
      await c.push(`Object.assign(sim.probes[1], { phase: "idle", settings: null, started_at: null })`);
      await c.expectShown(".confirm", undefined, false, "the stop question closes when the cook ends elsewhere");
      await c.push(`Object.assign(sim.probes[1], { phase: "cooking", settings: { ...sim.probes[3].settings ?? {}, target_c: 60, label: "Other", food: "", doneness: "", pre_alarm_c: 0, ambient_min_c: null, ambient_max_c: null, rest_minutes: 5 }, started_at: Math.floor(Date.now() / 1000) })`);
      await c.press("detail.stop", ACTION, "Stop cook");
      await c.push(`Object.assign(sim.probes[1], { started_at: Math.floor(Date.now() / 1000) + 5, settings: { ...sim.probes[1].settings, label: "Newer" } })`);
      await c.expectShown(".confirm", undefined, false, "the stop question closes when another cook takes the probe");
    },
  },
  {
    name: "station-alarm",
    query: "latency=20&stationfail=1",
    async run(c) {
      await c.press("tile.setCook", SET(4));
      await c.press("sheet.custom", ".choice.food", "Custom");
      await c.commands();
      await c.press("sheet.go", ".go");
      const sent = await c.commands();
      eq(sent.map((m) => m.type), ["inkbird_cook/start_cook"], "Start cook with a station failure");
      eq((await c.texts(".tile")).length, 4, "the sheet closes: the cook is saved");
      await c.expectText(".notice.warn", station, "the station failure shows as a notice");
      await c.expectText(`${TILE(4)} .title`, "Custom cook", "tile 4 shows the cook");
    },
  },
  {
    name: "offline",
    query: "latency=20&offline=1",
    async run(c) {
      await c.expectText(".notice", "Station asleep. Press its button to wake it.", "the asleep notice");
      await c.expectText("header .stat", "Offline", "the header says Offline");
      eq(await c.page.eval("t.all('.tile .set').length"), 0, "no Set cook while asleep");
      await c.press("tile.open", TILE(1));
      ok(await c.disabled(ACTION, "Set cook"), "Set cook is disabled in the detail view while asleep");
      await backToGrid(c);
      await c.expectCommands([], "the asleep station");
    },
  },
  {
    name: "reconnect",
    query: "latency=20",
    async run(c) {
      // The socket comes back and the integration is loaded: one subscription, live again.
      await c.page.eval("sim.reconnect()");
      await c.page.until("sim.subscribers === 1", 2000);
      await c.push(`Object.assign(sim.probes[0], { food_c: 50 })`);
      await c.expectText(`${TILE(1)} .g-main`, c.deg(50), "readings show after a reconnect");

      // Home Assistant restarted and the integration is still loading.
      await c.page.eval("sim.reconnect(1)");
      await c.page.until("sim.subscribers === 0 && sim.card.shadowRoot.querySelector('.msg')", 2000);
      await c.page.until("sim.subscribers === 1", 8000);
      await c.push(`Object.assign(sim.probes[0], { food_c: 55 })`);
      await c.expectText(`${TILE(1)} .g-main`, c.deg(55), "the card subscribes again once the integration is loaded");
      eq(await c.page.eval("sim.subscribers"), 1, "one subscription, not two");
      await c.expectCommands([], "a reconnect");
    },
  },
  {
    name: "celsius",
    query: "latency=20&unit=C",
    async run(c) {
      await c.press("tile.setCook", SET(4));
      await c.press("sheet.food", ".choice.food", "Steak");
      await c.press("sheet.doneness", ".choice.doneness", "Medium rare");
      await c.expectText(VALUE("target"), "57.2°", "a preset target in °C");
      await c.press("sheet.back", SHEET_BACK, "Back");
      await c.press("sheet.back", SHEET_BACK, "Back");
      await c.press("sheet.custom", ".choice.food", "Custom");
      await c.expectText(VALUE("target"), "71.1°", "Custom in °C");
      await c.press("stepper.plus.hold", ".stepper .icon-btn", "Raise target");
      await c.expectText(VALUE("target"), "71.5°", "+ in °C snaps to 0.5°");
      eq(await c.texts(PRE), ["Off", "2°", "3°", "5°"], "pre-alarm choices in °C");
      eq(await c.texts(`${PRE}.on`), ["3°"], "pre-alarm default 3 °C");
      await c.press("sheet.preAlarm", PRE, "5°");
      await c.press("sheet.rangeOn", RANGE, "On");
      await c.expectText(VALUE("ambient low"), "107.2°", "ambient low in °C");
      await c.press("stepper.plus.hold", ".stepper .icon-btn", "Raise ambient low");
      await c.expectText(VALUE("ambient low"), "107.5°", "ambient low + in °C");
      await c.commands();
      await c.press("sheet.go", ".go");
      await c.expectCommands(
        [
          {
            type: "inkbird_cook/start_cook",
            probe: 4,
            target_c: 71.5,
            label: "",
            food: "",
            doneness: "",
            pre_alarm_c: 5,
            rest_minutes: 5,
            ambient_min_c: 107.5,
            ambient_max_c: 135,
          },
        ],
        "Start cook in °C",
      );
      await c.expectText(`${TILE(4)} .g-sub`, `Target ${formatUser(71.5, "°C")}°`, "tile 4 shows the target in °C");
    },
  },
];

const VIEWPORTS = [
  { name: "tablet 1280×800", width: 1280, height: 800, mobile: false },
  { name: "phone 390×844", width: 390, height: 844, mobile: true },
];

async function main(): Promise<number> {
  const filter = process.argv[2];
  const found: Binding[] = await bindings(`${import.meta.dir}/../src`);
  const server = serve();
  const page = await Page.open();
  const failures: string[] = [];
  try {
    for (const vp of VIEWPORTS) {
      await page.viewport(vp.width, vp.height, vp.mobile);
      for (const s of scenarios) {
        if (filter && !s.name.includes(filter)) continue;
        const label = `${s.name} @ ${vp.name}`;
        const started = performance.now();
        try {
          await page.load(server.url, s.query);
          await s.run(new Card(page, s.query.includes("unit=C") ? "°C" : "°F"));
          console.log(`ok    ${label}  ${Math.round(performance.now() - started)} ms`);
        } catch (err) {
          const text = err instanceof Check ? err.message : String((err as Error).stack ?? err);
          failures.push(`${label}: ${text}`);
          console.log(`FAIL  ${label}\n      ${text}`);
        }
      }
    }
  } finally {
    page.close();
    server.stop();
    await closeBrowser();
  }

  // Coverage: every binding has a control, every control was pressed.
  const keys = new Set(found.map((b) => b.key));
  for (const b of found) if (!CONTROLS[b.key]) failures.push(`uncovered: ${b.key} (src line ${b.line}); add a scenario and a CONTROLS entry`);
  for (const key of Object.keys(CONTROLS)) if (!keys.has(key)) failures.push(`stale CONTROLS entry: ${key}`);
  if (!filter) {
    for (const control of new Set(Object.values(CONTROLS))) if (!pressed.has(control)) failures.push(`never pressed: ${control}`);
  }
  console.log(`\n${found.length} bindings, ${new Set(Object.values(CONTROLS)).size} controls, ${pressed.size} pressed`);
  if (failures.length) {
    console.log(`\n${failures.length} failure(s):\n${failures.map((x) => `- ${x}`).join("\n")}`);
    return 1;
  }
  console.log("All controls pass.");
  return 0;
}

process.exit(await main());
