# WebSocket API

The card talks to the integration over these commands. Temperatures are °C, times are Unix seconds. The card converts to the unit system of Home Assistant.

## `inkbird_cook/subscribe`

A subscription. The first event and every later one is a full snapshot:

```ts
interface Snapshot {
  connected: boolean;              // the Wi-Fi link to the station is up
  station_battery: number | null;  // %
  probes: ProbeView[];             // always 4, probe 1 first
  alerts: AlertView[];             // active alerts, newest first
}

type Phase = "idle" | "cooking" | "almost" | "ready" | "resting" | "done";

interface ProbeView {
  probe: number;                   // 1-4
  food_c: number | null;           // tip
  ambient_c: number | null;        // handle: grill or oven air
  connected: boolean;
  charging: boolean;               // in the station's dock
  battery: number | null;          // %
  phase: Phase;
  settings: CookSettings | null;   // null when idle
  started_at: number | null;
  ready_at: number | null;         // when the target was reached
  rest_started_at: number | null;
  rest_ends_at: number | null;
  peak_c: number | null;           // highest reading while resting (carry-over)
  eta: number | null;              // estimated time the target is reached
  sample: [number, number | null, number | null] | null; // newest logged [t, food_c, ambient_c]
}

interface CookSettings {
  target_c: number;
  label: string;                   // free text, "" when not set
  food: string;                    // preset food id, "" for custom
  doneness: string;                // preset doneness id, "" for custom
  pre_alarm_c: number;             // alert this many °C before the target; 0 is off
  ambient_min_c: number | null;
  ambient_max_c: number | null;
  rest_minutes: number;
}

type AlertKind = "pre_alarm" | "target" | "ambient_high" | "ambient_low" | "probe_lost" | "rest_done";

interface AlertView {
  id: string;
  probe: number;
  kind: AlertKind;
  at: number;
  temp_c: number | null;
  message: string;                 // ready to show, in the user's unit
}
```

The integration logs one sample per probe every 15 seconds. A new `sample` time means a new point for the graph.

## Commands

Each answers with a result. An error has one of these codes:

- `not_found`: no such alert, or the integration is not set up.
- `invalid`: bad values.
- `station_alarm`: from `start_cook` and `stop_cook` only. The cook change is saved and a snapshot with it is sent, but writing the alarm to the station failed (for example, the station is asleep). The integration writes the alarm when the station connects again. Show the message; do not retry the cook change.

| Command | Fields | Result |
| --- | --- | --- |
| `inkbird_cook/presets` | none | `{foods: Food[]}` |
| `inkbird_cook/history` | `probe` | `{samples: [t, food_c, ambient_c][]}` since the cook started, or the last 30 minutes when idle |
| `inkbird_cook/start_cook` | `probe`, `target_c`, and optional `label`, `food`, `doneness`, `pre_alarm_c`, `ambient_min_c`, `ambient_max_c`, `rest_minutes` | `{}`. Starts a cook, or changes the settings of the running one without resetting its log. The settings are replaced as a whole: a field not sent gets its default (`null` grill limits mean no limit) |
| `inkbird_cook/stop_cook` | `probe` | `{}` |
| `inkbird_cook/start_rest` | `probe` | `{}`. The meat is off the heat: start the rest timer |
| `inkbird_cook/dismiss_alert` | optional `alert_id` | `{}`. Without `alert_id`, dismisses all |

```ts
interface Food {
  id: string;
  name: string;                    // "Steak"
  category: string;                // "Beef", "Pork", "Poultry", "Lamb", "Fish"
  rest_minutes: number;
  doneness: { id: string; name: string; target_c: number }[];
}
```
