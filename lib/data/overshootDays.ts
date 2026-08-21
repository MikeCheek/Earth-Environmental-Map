import { OvershootYearEntry } from "@/types";

// Source: Global Footprint Network (publicly reported annual dates).
// These are historical facts, not live-fetched — GFN does not expose a public API.
// "MM-DD" is month-day of the overshoot date for that year.
const RAW: { year: number; date: string }[] = [
  { year: 1990, date: "12-07" },
  { year: 1995, date: "11-21" },
  { year: 2000, date: "11-01" },
  { year: 2005, date: "10-20" },
  { year: 2010, date: "08-21" },
  { year: 2012, date: "08-15" },
  { year: 2014, date: "08-19" },
  { year: 2016, date: "08-08" },
  { year: 2017, date: "08-02" },
  { year: 2018, date: "08-01" },
  { year: 2019, date: "07-29" },
  { year: 2020, date: "08-22" }, // pandemic dip
  { year: 2021, date: "07-29" },
  { year: 2022, date: "07-28" },
  { year: 2023, date: "08-02" },
  { year: 2024, date: "08-01" },
  { year: 2025, date: "07-24" },
];

function dayOfYear(year: number, mmdd: string): number {
  const [m, d] = mmdd.split("-").map(Number);
  const start = Date.UTC(year, 0, 1);
  const target = Date.UTC(year, m - 1, d);
  return Math.round((target - start) / 86400000) + 1;
}

export const OVERSHOOT_DAYS: OvershootYearEntry[] = RAW.map((r) => ({
  year: r.year,
  date: r.date,
  dayOfYear: dayOfYear(r.year, r.date),
}));

export function getOvershootForYear(year: number): OvershootYearEntry | null {
  // exact match, else nearest earlier known year
  const exact = OVERSHOOT_DAYS.find((o) => o.year === year);
  if (exact) return exact;
  const earlier = [...OVERSHOOT_DAYS].reverse().find((o) => o.year <= year);
  return earlier ?? OVERSHOOT_DAYS[0];
}

export const LATEST_OVERSHOOT = OVERSHOOT_DAYS[OVERSHOOT_DAYS.length - 1];
