// ---------------------------------------------------------------------------
// Core domain types
// ---------------------------------------------------------------------------

export type StationKind = "land" | "coastal" | "ocean" | "river";

/** A fixed point on the globe we pull live data for. */
export interface Station {
  id: string;
  name: string;
  country: string;
  lat: number;
  lon: number;
  kind: StationKind;
  /** true if this point has a nearby river/flood gauge worth querying */
  hasRiver?: boolean;
}

/** Raw metrics fetched from Open-Meteo for a single station. */
export interface StationMetrics {
  stationId: string;
  fetchedAt: string;
  airTemperature: number | null; // deg C, current
  soilTemperature0cm: number | null; // deg C, current, surface
  soilTemperature6cm: number | null; // deg C, current
  soilTempDailyMax: number | null; // deg C, today
  soilTempDailyMin: number | null; // deg C, today
  seaSurfaceTemperature: number | null; // deg C, marine API (null if not coastal/ocean)
  waveHeight: number | null; // meters (null if not coastal/ocean)
  riverDischarge: number | null; // m^3/s (null if no gauge)
  precipitation: number | null; // mm, current hour
  windSpeed10m: number | null; // km/h, current
  relativeHumidity: number | null; // %, current
  uvIndex: number | null; // 0-11+ index, current hour
  pm25: number | null; // µg/m³, current (land/coastal only)
  error?: string;
}

export type MetricKey =
  | "airTemperature"
  | "soilTemperature0cm"
  | "soilTempDailyMax"
  | "soilTempDailyMin"
  | "seaSurfaceTemperature"
  | "waveHeight"
  | "riverDischarge"
  | "precipitation"
  | "windSpeed10m"
  | "relativeHumidity"
  | "uvIndex"
  | "pm25";

export interface MetricDefinition {
  key: MetricKey;
  label: string;
  unit: string;
  /** which station kinds can possibly have this metric */
  appliesTo: StationKind[];
  /** color scale endpoints for the marker legend */
  colorScale: { min: number; max: number; minColor: string; maxColor: string };
  description: string;
}

// ---------------------------------------------------------------------------
// Earth Overshoot Day
// ---------------------------------------------------------------------------

export interface OvershootYearEntry {
  year: number;
  /** ISO month-day, e.g. "07-29" */
  date: string;
  /** day-of-year number, precomputed */
  dayOfYear: number;
}

// ---------------------------------------------------------------------------
// Intervention / "what the world would look like" simulation
// ---------------------------------------------------------------------------

export interface InterventionEffect {
  /** multiplicative or additive adjustment applied per metric */
  metric: MetricKey;
  /** "add" shifts the value by `amount`; "scaleAnomaly" scales the value's distance from a neutral baseline */
  mode: "add" | "scaleAnomaly";
  amount: number;
  /** neutral baseline used only for scaleAnomaly mode */
  baseline?: number;
}

export interface Intervention {
  id: string;
  title: string;
  category: "energy" | "waste" | "land" | "water" | "biodiversity" | "consumption" | "air";
  summary: string;
  /** the assumed, illustrative effects if this action were fully adopted globally */
  effects: InterventionEffect[];
  /** how many days later Earth Overshoot Day would fall, if adopted (illustrative) */
  overshootDayShiftDays: number;
}
