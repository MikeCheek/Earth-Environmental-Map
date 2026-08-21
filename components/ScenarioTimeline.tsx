"use client";

import { OVERSHOOT_DAYS } from "@/lib/data/overshootDays";
import { bauOvershootDay, FIRST_RECORDED_YEAR, LAST_RECORDED_YEAR } from "@/lib/data/overshootTrend";
import { totalOvershootShift } from "@/lib/data/interventions";

interface ScenarioTimelineProps {
  yearA: number;
  yearB: number;
  applyActionsA: boolean;
  applyActionsB: boolean;
  selected: Set<string>;
}

const WIDTH = 720;
const HEIGHT = 220;
const MARGIN = { top: 26, right: 16, bottom: 34, left: 16 };
const PLOT_W = WIDTH - MARGIN.left - MARGIN.right;
const PLOT_H = HEIGHT - MARGIN.top - MARGIN.bottom;
const SAMPLE_COUNT = 90;

function dateLabel(dayOfYear: number): string {
  // Reference year is arbitrary (non-leap) — only month/day is used.
  const d = new Date(Date.UTC(2023, 0, Math.round(dayOfYear)));
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
}

export default function ScenarioTimeline({ yearA, yearB, applyActionsA, applyActionsB, selected }: ScenarioTimelineProps) {
  const rawMin = Math.min(yearA, yearB);
  const rawMax = Math.max(yearA, yearB);
  const span = Math.max(30, rawMax - rawMin);
  const pad = Math.max(8, Math.round(span * 0.18));
  let domainMin = Math.max(1900, rawMin - pad);
  let domainMax = Math.min(2200, rawMax + pad);
  if (domainMax - domainMin < 20) domainMax = domainMin + 20;

  const actionsStartYear = rawMin;
  const shift = totalOvershootShift(selected);

  function withActionsDay(year: number): number {
    const bau = bauOvershootDay(year);
    if (year < actionsStartYear) return bau;
    return Math.min(365, bau + shift);
  }

  function x(year: number): number {
    return MARGIN.left + ((year - domainMin) / (domainMax - domainMin)) * PLOT_W;
  }
  function y(day: number): number {
    return MARGIN.top + (1 - day / 365) * PLOT_H;
  }

  const samples: number[] = [];
  for (let i = 0; i <= SAMPLE_COUNT; i++) {
    samples.push(domainMin + (i / SAMPLE_COUNT) * (domainMax - domainMin));
  }

  const bauPath = samples.map((yr, i) => `${i === 0 ? "M" : "L"} ${x(yr).toFixed(1)} ${y(bauOvershootDay(yr)).toFixed(1)}`).join(" ");
  const actionsPath = samples.map((yr, i) => `${i === 0 ? "M" : "L"} ${x(yr).toFixed(1)} ${y(withActionsDay(yr)).toFixed(1)}`).join(" ");

  const recordedDots = OVERSHOOT_DAYS.filter((o) => o.year >= domainMin && o.year <= domainMax);

  const dayA = applyActionsA ? withActionsDay(yearA) : bauOvershootDay(yearA);
  const dayB = applyActionsB ? withActionsDay(yearB) : bauOvershootDay(yearB);

  return (
    <div>
      <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", marginBottom: 8, flexWrap: "wrap", gap: 8 }}>
        <div style={{ fontFamily: "var(--font-display)", fontSize: 20 }}>Earth Overshoot Day over time</div>
        <div style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--ink-faint)" }}>
          solid dots = recorded ({FIRST_RECORDED_YEAR}–{LAST_RECORDED_YEAR}) · dashed = illustrative trend
        </div>
      </div>

      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} style={{ width: "100%", height: "auto", display: "block" }} role="img" aria-label="Earth Overshoot Day over time">
        {/* recorded-range background band */}
        <rect
          x={x(Math.max(domainMin, FIRST_RECORDED_YEAR))}
          y={MARGIN.top}
          width={Math.max(0, x(Math.min(domainMax, LAST_RECORDED_YEAR)) - x(Math.max(domainMin, FIRST_RECORDED_YEAR)))}
          height={PLOT_H}
          fill="var(--bg-panel-raised)"
          opacity={0.5}
        />

        {/* axis line */}
        <line x1={MARGIN.left} y1={MARGIN.top + PLOT_H} x2={WIDTH - MARGIN.right} y2={MARGIN.top + PLOT_H} stroke="var(--line)" strokeWidth={1} />

        {/* BAU trend line */}
        <path d={bauPath} fill="none" stroke="var(--rust)" strokeWidth={1.75} opacity={0.85} />

        {/* With-selected-actions trend line (only meaningfully diverges from actionsStartYear on) */}
        {shift > 0 && (
          <path d={actionsPath} fill="none" stroke="var(--living)" strokeWidth={1.75} strokeDasharray="5 4" opacity={0.9} />
        )}

        {/* recorded real data points */}
        {recordedDots.map((o) => (
          <circle key={o.year} cx={x(o.year)} cy={y(o.dayOfYear)} r={2.2} fill="var(--amber)" />
        ))}

        {/* year A/B guide lines + markers */}
        <Marker year={yearA} day={dayA} xFn={x} yFn={y} plotBottom={MARGIN.top + PLOT_H} color={applyActionsA ? "var(--living)" : "var(--rust)"} label={`A · ${yearA}`} align="top" />
        <Marker year={yearB} day={dayB} xFn={x} yFn={y} plotBottom={MARGIN.top + PLOT_H} color={applyActionsB ? "var(--living)" : "var(--rust)"} label={`B · ${yearB}`} align="bottom" />

        {/* x-axis labels */}
        <text x={MARGIN.left} y={HEIGHT - 8} fontSize={10} fontFamily="var(--font-mono)" fill="var(--ink-faint)">
          {Math.round(domainMin)}
        </text>
        <text x={WIDTH - MARGIN.right} y={HEIGHT - 8} fontSize={10} fontFamily="var(--font-mono)" fill="var(--ink-faint)" textAnchor="end">
          {Math.round(domainMax)}
        </text>
      </svg>

      <p style={{ fontSize: 12, color: "var(--ink-dim)", marginTop: 6, lineHeight: 1.5 }}>
        <strong style={{ color: applyActionsA ? "var(--living)" : "var(--rust)" }}>Year A ({yearA})</strong>:{" "}
        {yearA < FIRST_RECORDED_YEAR || yearA > LAST_RECORDED_YEAR ? "an estimated" : "the recorded"} Overshoot Day
        lands around <strong>{dateLabel(dayA)}</strong>
        {applyActionsA ? " with your selected actions applied" : ""}.{" "}
        <strong style={{ color: applyActionsB ? "var(--living)" : "var(--rust)" }}>Year B ({yearB})</strong>:{" "}
        {yearB < FIRST_RECORDED_YEAR || yearB > LAST_RECORDED_YEAR ? "an estimated" : "the recorded"} Overshoot Day
        lands around <strong>{dateLabel(dayB)}</strong>
        {applyActionsB ? " with your selected actions applied" : ""}. Years inside{" "}
        {FIRST_RECORDED_YEAR}–{LAST_RECORDED_YEAR} use the Global Footprint Network&apos;s actual published dates;
        years outside that range are a simple trend extrapolation, and the &quot;with actions&quot; line is an
        illustrative estimate of full global adoption starting in {actionsStartYear} — none of this is a scientific
        forecast.
      </p>
    </div>
  );
}

function Marker({
  year,
  day,
  xFn,
  yFn,
  plotBottom,
  color,
  label,
  align,
}: {
  year: number;
  day: number;
  xFn: (y: number) => number;
  yFn: (d: number) => number;
  plotBottom: number;
  color: string;
  label: string;
  align: "top" | "bottom";
}) {
  const cx = xFn(year);
  const cy = yFn(day);
  const labelY = align === "top" ? cy - 10 : cy + 18;
  return (
    <g>
      <line x1={cx} y1={cy} x2={cx} y2={plotBottom} stroke={color} strokeWidth={1} strokeDasharray="3 3" opacity={0.55} />
      <circle cx={cx} cy={cy} r={5} fill={color} stroke="var(--bg)" strokeWidth={1.5} />
      <text x={cx} y={labelY} fontSize={11} fontFamily="var(--font-mono)" fill={color} textAnchor="middle">
        {label}
      </text>
    </g>
  );
}
