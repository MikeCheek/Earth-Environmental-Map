import { StationMetrics } from "@/types";

/**
 * There is no real data for future years — this is a simple, transparent,
 * illustrative linear extrapolation, not a climate model. It exists so a
 * "business as usual" future scenario has *something* to compare selected
 * interventions against, and is labeled as illustrative everywhere it's
 * surfaced in the UI.
 *
 * Rate is a rough, commonly-cited ballpark for recent-decade global mean
 * surface warming (~0.2-0.3°C per decade) applied uniformly to every
 * temperature-like metric at every station — real warming is regionally
 * uneven, so treat this as a stand-in for "things keep trending the way
 * they have been," not a forecast for any specific place.
 */
export const WARMING_TREND_C_PER_YEAR = 0.025;

// Only metrics with a physically direct relationship to a warming trend are
// drifted; everything else (wind, humidity, precipitation, river discharge,
// UV, PM2.5, wave height) is left unchanged since there's no similarly
// simple, defensible single-number trend to apply globally.
const DRIFTED_METRICS: (keyof StationMetrics)[] = [
  "airTemperature",
  "soilTemperature0cm",
  "soilTemperature6cm",
  "soilTempDailyMax",
  "soilTempDailyMin",
  "seaSurfaceTemperature",
];

/** Projects a baseline reading forward (or returns it unchanged if targetYear <= fromYear). */
export function projectFutureMetrics(
  baseline: StationMetrics,
  fromYear: number,
  targetYear: number
): StationMetrics {
  if (targetYear <= fromYear) return baseline;
  const deltaYears = targetYear - fromYear;
  const drift = WARMING_TREND_C_PER_YEAR * deltaYears;
  const projected: StationMetrics = { ...baseline };

  for (const key of DRIFTED_METRICS) {
    const v = baseline[key];
    if (typeof v === "number") {
      (projected as any)[key] = round2(v + drift);
    }
  }
  return projected;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}
