import { Intervention } from "@/types";

// IMPORTANT: The numeric effects below are illustrative, not scientific
// projections. They exist to make the "projected world" view interactive and
// directionally sensible (more adopted action => milder anomalies, later
// Overshoot Day), not to model climate physics precisely. This is stated
// in the UI wherever these values are shown.
export const INTERVENTIONS: Intervention[] = [
  {
    id: "renewable-energy",
    title: "Full transition to renewable energy",
    category: "energy",
    summary: "Replace fossil fuels with solar, wind, and other renewables for electricity and heating.",
    effects: [
      { metric: "airTemperature", mode: "scaleAnomaly", amount: 0.55, baseline: 14 },
      { metric: "soilTempDailyMax", mode: "scaleAnomaly", amount: 0.6, baseline: 15 },
    ],
    overshootDayShiftDays: 21,
  },
  {
    id: "stop-deforestation",
    title: "End deforestation & restore forests",
    category: "land",
    summary: "Halt net forest loss and actively reforest degraded land to restore carbon sinks.",
    effects: [
      { metric: "airTemperature", mode: "scaleAnomaly", amount: 0.75, baseline: 14 },
      { metric: "soilTemperature0cm", mode: "scaleAnomaly", amount: 0.7, baseline: 15 },
    ],
    overshootDayShiftDays: 13,
  },
  {
    id: "universal-recycling",
    title: "Universal recycling & circular waste systems",
    category: "waste",
    summary: "All recyclable/compostable material is diverted from landfill and reused in a circular economy.",
    effects: [
      { metric: "pm25", mode: "scaleAnomaly", amount: 0.2, baseline: 10 },
      { metric: "riverDischarge", mode: "scaleAnomaly", amount: 0.1, baseline: 800 },
    ],
    overshootDayShiftDays: 8,
  },
  {
    id: "sustainable-fishing",
    title: "Sustainable fishing quotas everywhere",
    category: "biodiversity",
    summary: "Global fishing limited to scientifically sustainable quotas, ending overfishing.",
    effects: [{ metric: "seaSurfaceTemperature", mode: "scaleAnomaly", amount: 0.4, baseline: 17 }],
    overshootDayShiftDays: 6,
  },
  {
    id: "ocean-plastic-cleanup",
    title: "Stop ocean plastic & chemical pollution",
    category: "water",
    summary: "Eliminate plastic and industrial chemical runoff into rivers and oceans.",
    effects: [
      { metric: "riverDischarge", mode: "scaleAnomaly", amount: 0.3, baseline: 800 },
      { metric: "seaSurfaceTemperature", mode: "scaleAnomaly", amount: 0.1, baseline: 17 },
    ],
    overshootDayShiftDays: 5,
  },
  {
    id: "water-conservation",
    title: "Aggressive freshwater conservation",
    category: "water",
    summary: "Reduce agricultural and industrial overuse of rivers and aquifers, restoring natural flow levels.",
    effects: [{ metric: "riverDischarge", mode: "scaleAnomaly", amount: 0.5, baseline: 800 }],
    overshootDayShiftDays: 7,
  },
  {
    id: "regenerative-agriculture",
    title: "Regenerative & low-emission agriculture",
    category: "land",
    summary: "Shift farming to regenerative practices that rebuild soil health and cut methane/fertilizer emissions.",
    effects: [
      { metric: "soilTemperature0cm", mode: "scaleAnomaly", amount: 0.35, baseline: 15 },
      { metric: "soilTempDailyMin", mode: "scaleAnomaly", amount: 0.3, baseline: 8 },
    ],
    overshootDayShiftDays: 11,
  },
  {
    id: "reduced-consumption",
    title: "Reduced overconsumption & food waste",
    category: "consumption",
    summary: "Cut per-capita resource consumption and food waste in high-consuming economies.",
    effects: [{ metric: "airTemperature", mode: "scaleAnomaly", amount: 0.2, baseline: 14 }],
    overshootDayShiftDays: 16,
  },
  {
    id: "protected-biodiversity",
    title: "Expand protected natural habitats",
    category: "biodiversity",
    summary: "Protect a much larger share of land and ocean area from extraction and development.",
    effects: [{ metric: "seaSurfaceTemperature", mode: "scaleAnomaly", amount: 0.25, baseline: 17 }],
    overshootDayShiftDays: 9,
  },
  {
    id: "phase-out-coal",
    title: "Phase out coal-fired power plants",
    category: "air",
    summary: "Retire coal power generation worldwide in favor of cleaner sources.",
    effects: [
      { metric: "pm25", mode: "scaleAnomaly", amount: 0.6, baseline: 10 },
      { metric: "airTemperature", mode: "scaleAnomaly", amount: 0.15, baseline: 14 },
    ],
    overshootDayShiftDays: 14,
  },
  {
    id: "electrify-transport",
    title: "Electrify transportation & phase out combustion engines",
    category: "air",
    summary: "Replace fossil-fueled cars, trucks, and buses with electric fleets powered by clean energy.",
    effects: [{ metric: "pm25", mode: "scaleAnomaly", amount: 0.5, baseline: 10 }],
    overshootDayShiftDays: 12,
  },
  {
    id: "clean-cooking-access",
    title: "Universal access to clean cooking & household energy",
    category: "air",
    summary: "Replace wood, charcoal, and kerosene cooking/heating with clean electric or gas alternatives worldwide.",
    effects: [{ metric: "pm25", mode: "scaleAnomaly", amount: 0.3, baseline: 10 }],
    overshootDayShiftDays: 6,
  },
  {
    id: "restore-ozone-layer",
    title: "Eliminate remaining ozone-depleting substances",
    category: "air",
    summary: "Finish phasing out CFCs and related chemicals so the stratospheric ozone layer fully recovers.",
    effects: [{ metric: "uvIndex", mode: "scaleAnomaly", amount: 0.25, baseline: 5 }],
    overshootDayShiftDays: 4,
  },
  {
    id: "industrial-emissions-standards",
    title: "Strict industrial emissions standards worldwide",
    category: "air",
    summary: "Require best-available pollution controls at factories, refineries, and heavy industry globally.",
    effects: [
      { metric: "pm25", mode: "scaleAnomaly", amount: 0.35, baseline: 10 },
      { metric: "airTemperature", mode: "scaleAnomaly", amount: 0.1, baseline: 14 },
    ],
    overshootDayShiftDays: 10,
  },
];

export function totalOvershootShift(selectedIds: Set<string>): number {
  // Diminishing returns rather than naive sum, since actions overlap in effect.
  const shifts = INTERVENTIONS.filter((i) => selectedIds.has(i.id)).map((i) => i.overshootDayShiftDays);
  const sorted = [...shifts].sort((a, b) => b - a);
  return Math.round(sorted.reduce((total, shift, idx) => total + shift * Math.pow(0.85, idx), 0));
}
