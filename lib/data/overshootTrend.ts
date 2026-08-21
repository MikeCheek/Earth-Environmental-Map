import { OVERSHOOT_DAYS } from "./overshootDays";

export interface RegressionCoeffs {
  slope: number; // days-of-year per calendar year (negative = getting worse over time)
  intercept: number;
}

/** Ordinary least-squares fit over the recorded (year, dayOfYear) points. */
function computeRegression(): RegressionCoeffs {
  const pts = OVERSHOOT_DAYS.map((o) => ({ x: o.year, y: o.dayOfYear }));
  const n = pts.length;
  const sumX = pts.reduce((s, p) => s + p.x, 0);
  const sumY = pts.reduce((s, p) => s + p.y, 0);
  const sumXY = pts.reduce((s, p) => s + p.x * p.y, 0);
  const sumXX = pts.reduce((s, p) => s + p.x * p.x, 0);
  const denom = n * sumXX - sumX * sumX;
  const slope = denom === 0 ? 0 : (n * sumXY - sumX * sumY) / denom;
  const intercept = (sumY - slope * sumX) / n;
  return { slope, intercept };
}

const REGRESSION = computeRegression();

const FIRST_RECORDED_YEAR = OVERSHOOT_DAYS[0].year;
const LAST_RECORDED_YEAR = OVERSHOOT_DAYS[OVERSHOOT_DAYS.length - 1].year;

/** Linear interpolation between the two nearest recorded years, or an exact match. */
function interpolateRecorded(year: number): number | null {
  if (year < FIRST_RECORDED_YEAR || year > LAST_RECORDED_YEAR) return null;
  const exact = OVERSHOOT_DAYS.find((o) => o.year === year);
  if (exact) return exact.dayOfYear;
  for (let i = 0; i < OVERSHOOT_DAYS.length - 1; i++) {
    const a = OVERSHOOT_DAYS[i];
    const b = OVERSHOOT_DAYS[i + 1];
    if (year > a.year && year < b.year) {
      const t = (year - a.year) / (b.year - a.year);
      return a.dayOfYear + (b.dayOfYear - a.dayOfYear) * t;
    }
  }
  return null;
}

/**
 * "Business as usual" Overshoot Day (day-of-year) for any calendar year:
 * exact/interpolated real values within the recorded range (1990–2025), and
 * a linear-regression extrapolation of that same historical trend outside
 * it. The extrapolation is a simple trend continuation, not a projection
 * model — flagged as such in the UI for any year outside the recorded range.
 */
export function bauOvershootDay(year: number): number {
  const known = interpolateRecorded(year);
  if (known !== null) return known;
  const predicted = REGRESSION.intercept + REGRESSION.slope * year;
  return Math.max(1, Math.min(365, predicted));
}

export function isWithinRecordedRange(year: number): boolean {
  return year >= FIRST_RECORDED_YEAR && year <= LAST_RECORDED_YEAR;
}

export { FIRST_RECORDED_YEAR, LAST_RECORDED_YEAR };
