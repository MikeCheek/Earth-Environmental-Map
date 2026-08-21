"use client";

import { LATEST_OVERSHOOT, OVERSHOOT_DAYS, getOvershootForYear } from "@/lib/data/overshootDays";

interface OvershootTimelineProps {
  year: number;
  onYearChange: (year: number) => void;
  projectedShiftDays: number;
}

const DAYS_IN_YEAR = 365;

function dateLabel(dayOfYear: number, year: number): string {
  const d = new Date(Date.UTC(year, 0, dayOfYear));
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
}

export default function OvershootTimeline({ year, onYearChange, projectedShiftDays }: OvershootTimelineProps) {
  const entry = getOvershootForYear(year);
  const actualDay = entry?.dayOfYear ?? DAYS_IN_YEAR;
  const projectedDay = Math.min(DAYS_IN_YEAR, actualDay + projectedShiftDays);
  const actualPct = (actualDay / DAYS_IN_YEAR) * 100;
  const projectedPct = (projectedDay / DAYS_IN_YEAR) * 100;

  const minYear = OVERSHOOT_DAYS[0].year;
  const maxYear = LATEST_OVERSHOOT.year;

  return (
    <div>
      <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", marginBottom: 10 }}>
        <div style={{ fontFamily: "var(--font-display)", fontSize: 20 }}>
          Earth Overshoot Day — {year}
        </div>
        <div style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--ink-faint)" }}>
          humanity&apos;s demand vs. what Earth regenerates in a year
        </div>
      </div>

      {/* ruler track */}
      <div style={{ position: "relative", padding: "28px 4px 22px" }}>
        <div
          style={{
            position: "relative",
            height: 10,
            borderRadius: 6,
            background: `linear-gradient(90deg, var(--living-dim) 0%, var(--living-dim) ${actualPct}%, var(--line) ${actualPct}%, var(--line) 100%)`,
            border: "1px solid var(--line)",
          }}
        >
          {/* tick marks every ~30 days */}
          {Array.from({ length: 13 }).map((_, i) => {
            const pct = (i / 12) * 100;
            return (
              <div
                key={i}
                style={{
                  position: "absolute",
                  left: `${pct}%`,
                  top: -4,
                  width: 1,
                  height: 18,
                  background: "var(--ink-faint)",
                  opacity: 0.35,
                }}
              />
            );
          })}

          {/* actual overshoot marker */}
          <Marker pct={actualPct} color="var(--rust)" label={`Actual: ${dateLabel(actualDay, year)}`} align="top" />

          {/* projected marker */}
          {projectedShiftDays > 0 && (
            <Marker
              pct={projectedPct}
              color="var(--living)"
              label={`Projected: ${dateLabel(projectedDay, year)}`}
              align="bottom"
            />
          )}
        </div>
      </div>

      <input
        type="range"
        min={minYear}
        max={maxYear}
        step={1}
        value={Math.min(Math.max(year, minYear), maxYear)}
        onChange={(e) => onYearChange(Number(e.target.value))}
        style={{ width: "100%", accentColor: "var(--amber)" }}
        aria-label="Select year"
      />
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: "var(--ink-faint)", fontFamily: "var(--font-mono)" }}>
        <span>{minYear}</span>
        <span>{maxYear}</span>
      </div>

      <p style={{ fontSize: 12, color: "var(--ink-dim)", marginTop: 14, lineHeight: 1.5 }}>
        In {year}, humanity&apos;s actual footprint used up a year&apos;s worth of ecological resources by{" "}
        <strong style={{ color: "var(--rust)" }}>{dateLabel(actualDay, year)}</strong>.
        {projectedShiftDays > 0 && (
          <>
            {" "}
            With the interventions you&apos;ve selected fully adopted, that date is modeled to move to{" "}
            <strong style={{ color: "var(--living)" }}>{dateLabel(projectedDay, year)}</strong> — {projectedShiftDays} days
            later. This shift is an illustrative estimate, not a scientific forecast.
          </>
        )}
      </p>
    </div>
  );
}

function Marker({ pct, color, label, align }: { pct: number; color: string; label: string; align: "top" | "bottom" }) {
  return (
    <div
      style={{
        position: "absolute",
        left: `${pct}%`,
        transform: "translateX(-50%)",
        top: align === "top" ? -22 : 12,
        display: "flex",
        flexDirection: align === "top" ? "column" : "column-reverse",
        alignItems: "center",
        gap: 2,
      }}
    >
      {align === "top" && (
        <span
          style={{
            fontFamily: "var(--font-mono)",
            fontSize: 10,
            color,
            whiteSpace: "nowrap",
            background: "var(--bg-panel)",
            padding: "1px 4px",
            borderRadius: 4,
          }}
        >
          {label}
        </span>
      )}
      <div style={{ width: 2, height: 14, background: color }} />
      {align === "bottom" && (
        <span
          style={{
            fontFamily: "var(--font-mono)",
            fontSize: 10,
            color,
            whiteSpace: "nowrap",
            background: "var(--bg-panel)",
            padding: "1px 4px",
            borderRadius: 4,
          }}
        >
          {label}
        </span>
      )}
    </div>
  );
}
