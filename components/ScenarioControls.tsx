"use client";

import { getCurrentYear } from "@/lib/data/currentYear";

export interface Scenario {
  yearA: number;
  yearB: number;
  applyActionsA: boolean;
  applyActionsB: boolean;
}

interface ScenarioControlsProps {
  scenario: Scenario;
  onChange: (next: Scenario) => void;
}

const MIN_YEAR = 1950;
const MAX_YEAR = 2150;

const PRESETS: { label: string; build: (now: number) => Scenario }[] = [
  {
    label: "2010 → 2050, actions from 2010",
    build: () => ({ yearA: 2010, yearB: 2050, applyActionsA: false, applyActionsB: true }),
  },
  {
    label: "1980 → now",
    build: (now) => ({ yearA: 1980, yearB: now, applyActionsA: false, applyActionsB: false }),
  },
  {
    label: "Now → 2100",
    build: (now) => ({ yearA: now, yearB: 2100, applyActionsA: false, applyActionsB: true }),
  },
  {
    label: "Now, with vs. without actions",
    build: (now) => ({ yearA: now, yearB: now, applyActionsA: false, applyActionsB: true }),
  },
];

export default function ScenarioControls({ scenario, onChange }: ScenarioControlsProps) {
  const now = getCurrentYear();

  function clampYear(y: number): number {
    if (Number.isNaN(y)) return now;
    return Math.min(MAX_YEAR, Math.max(MIN_YEAR, Math.round(y)));
  }

  return (
    <div>
      <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", marginBottom: 10, flexWrap: "wrap", gap: 8 }}>
        <div style={{ fontFamily: "var(--font-display)", fontSize: 20 }}>Compare two moments in time</div>
        <div style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--ink-faint)" }}>
          past years use real historical data · future years use an illustrative trend
        </div>
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 14 }}>
        {PRESETS.map((preset) => (
          <button
            key={preset.label}
            onClick={() => onChange(preset.build(now))}
            style={{
              fontFamily: "var(--font-mono)",
              fontSize: 11,
              padding: "6px 10px",
              borderRadius: 999,
              border: "1px solid var(--line)",
              background: "transparent",
              color: "var(--ink-dim)",
              cursor: "pointer",
            }}
          >
            {preset.label}
          </button>
        ))}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }} className="scenario-year-grid">
        <YearSide
          label="Year A"
          accent="var(--rust)"
          year={scenario.yearA}
          applyActions={scenario.applyActionsA}
          now={now}
          onYearChange={(y) => onChange({ ...scenario, yearA: clampYear(y) })}
          onToggleActions={(v) => onChange({ ...scenario, applyActionsA: v })}
        />
        <YearSide
          label="Year B"
          accent="var(--living)"
          year={scenario.yearB}
          applyActions={scenario.applyActionsB}
          now={now}
          onYearChange={(y) => onChange({ ...scenario, yearB: clampYear(y) })}
          onToggleActions={(v) => onChange({ ...scenario, applyActionsB: v })}
        />
      </div>

      <style jsx>{`
        @media (max-width: 640px) {
          .scenario-year-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </div>
  );
}

function YearSide({
  label,
  accent,
  year,
  applyActions,
  now,
  onYearChange,
  onToggleActions,
}: {
  label: string;
  accent: string;
  year: number;
  applyActions: boolean;
  now: number;
  onYearChange: (y: number) => void;
  onToggleActions: (v: boolean) => void;
}) {
  const nature = year < now ? "actual (historical data)" : year === now ? "actual (live data)" : "illustrative trend";

  return (
    <div style={{ border: `1px solid ${accent}`, borderRadius: 10, padding: 12 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
        <span style={{ fontFamily: "var(--font-mono)", fontSize: 11, letterSpacing: "0.08em", textTransform: "uppercase", color: accent }}>
          {label}
        </span>
        <span style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--ink-faint)" }}>{nature}</span>
      </div>
      <input
        type="number"
        min={MIN_YEAR}
        max={MAX_YEAR}
        value={year}
        onChange={(e) => onYearChange(Number(e.target.value))}
        style={{
          width: "100%",
          fontFamily: "var(--font-mono)",
          fontSize: 22,
          background: "var(--bg)",
          border: "1px solid var(--line)",
          borderRadius: 6,
          color: "var(--ink)",
          padding: "6px 8px",
          marginBottom: 10,
        }}
        aria-label={`${label} year`}
      />
      <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12, color: "var(--ink-dim)", cursor: "pointer" }}>
        <input type="checkbox" checked={applyActions} onChange={(e) => onToggleActions(e.target.checked)} />
        Apply selected actions to this side
      </label>
    </div>
  );
}
