// The websocket API of the integration: docs/websocket.md.

export type Phase = "idle" | "cooking" | "almost" | "ready" | "resting" | "done";

/** [t, food_c, ambient_c] */
export type Sample = [number, number | null, number | null];

export interface CookSettings {
  target_c: number;
  label: string;
  food: string;
  doneness: string;
  pre_alarm_c: number;
  ambient_min_c: number | null;
  ambient_max_c: number | null;
  rest_minutes: number;
}

export interface ProbeView {
  probe: number;
  food_c: number | null;
  ambient_c: number | null;
  connected: boolean;
  charging: boolean;
  battery: number | null;
  phase: Phase;
  settings: CookSettings | null;
  started_at: number | null;
  ready_at: number | null;
  rest_started_at: number | null;
  rest_ends_at: number | null;
  peak_c: number | null;
  eta: number | null;
  sample: Sample | null;
}

export type AlertKind = "pre_alarm" | "target" | "ambient_high" | "ambient_low" | "probe_lost" | "rest_done";

export interface AlertView {
  id: string;
  probe: number;
  kind: AlertKind;
  at: number;
  temp_c: number | null;
  message: string;
}

export interface Snapshot {
  connected: boolean;
  station_battery: number | null;
  probes: ProbeView[];
  alerts: AlertView[];
}

export interface Doneness {
  id: string;
  name: string;
  target_c: number;
}

export interface Food {
  id: string;
  name: string;
  category: string;
  rest_minutes: number;
  doneness: Doneness[];
}

export interface StartCook {
  type: "inkbird_cook/start_cook";
  probe: number;
  target_c: number;
  label?: string;
  food?: string;
  doneness?: string;
  pre_alarm_c?: number;
  ambient_min_c?: number;
  ambient_max_c?: number;
  rest_minutes?: number;
}
