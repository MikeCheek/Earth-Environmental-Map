"use client";

import { INTERVENTIONS } from "@/lib/data/interventions";
import { Intervention } from "@/types";

interface InterventionsPanelProps {
  selected: Set<string>;
  onToggle: (id: string) => void;
  onSelectAll: () => void;
  onDeselectAll: () => void;
}

const CATEGORY_LABEL: Record<Intervention["category"], string> = {
  energy: "Energy",
  waste: "Waste",
  land: "Land & Forests",
  water: "Water",
  biodiversity: "Biodiversity",
  consumption: "Consumption",
  air: "Air Quality",
};

export default function InterventionsPanel({ selected, onToggle, onSelectAll, onDeselectAll }: InterventionsPanelProps) {
  const byCategory = new Map<string, Intervention[]>();
  for (const item of INTERVENTIONS) {
    const list = byCategory.get(item.category) ?? [];
    list.push(item);
    byCategory.set(item.category, list);
  }

  const allSelected = selected.size === INTERVENTIONS.length;
  const noneSelected = selected.size === 0;

  return (
    <div>
      <div style={{ fontFamily: "var(--font-display)", fontSize: 18, marginBottom: 4 }}>
        If we actually did it
      </div>
      <p style={{ fontSize: 12, color: "var(--ink-faint)", marginBottom: 10, lineHeight: 1.5 }}>
        Select the environmental protection measures to apply to the projected map and timeline. Effects are
        illustrative estimates of full global adoption, not scientific projections.
      </p>

      <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
        <button
          onClick={onSelectAll}
          disabled={allSelected}
          style={{
            flex: 1,
            fontFamily: "var(--font-mono)",
            fontSize: 11,
            padding: "7px 8px",
            borderRadius: 6,
            border: "1px solid var(--living)",
            background: allSelected ? "rgba(95,160,127,0.08)" : "rgba(95,160,127,0.16)",
            color: "var(--living)",
            cursor: allSelected ? "default" : "pointer",
            opacity: allSelected ? 0.5 : 1,
          }}
        >
          Select all ({INTERVENTIONS.length})
        </button>
        <button
          onClick={onDeselectAll}
          disabled={noneSelected}
          style={{
            flex: 1,
            fontFamily: "var(--font-mono)",
            fontSize: 11,
            padding: "7px 8px",
            borderRadius: 6,
            border: "1px solid var(--line)",
            background: "transparent",
            color: "var(--ink-dim)",
            cursor: noneSelected ? "default" : "pointer",
            opacity: noneSelected ? 0.5 : 1,
          }}
        >
          Clear
        </button>
      </div>

      {Array.from(byCategory.entries()).map(([category, items]) => (
        <div key={category} style={{ marginBottom: 16 }}>
          <div
            style={{
              fontFamily: "var(--font-mono)",
              fontSize: 10,
              letterSpacing: "0.1em",
              textTransform: "uppercase",
              color: "var(--amber)",
              marginBottom: 6,
            }}
          >
            {CATEGORY_LABEL[category as Intervention["category"]]}
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            {items.map((item) => {
              const isOn = selected.has(item.id);
              return (
                <button
                  key={item.id}
                  onClick={() => onToggle(item.id)}
                  aria-pressed={isOn}
                  style={{
                    textAlign: "left",
                    display: "flex",
                    alignItems: "flex-start",
                    gap: 10,
                    padding: "8px 10px",
                    borderRadius: 8,
                    border: `1px solid ${isOn ? "var(--living)" : "var(--line)"}`,
                    background: isOn ? "rgba(95,160,127,0.12)" : "var(--bg-panel)",
                    cursor: "pointer",
                    transition: "border-color 120ms ease, background 120ms ease",
                  }}
                >
                  <span
                    aria-hidden
                    style={{
                      marginTop: 2,
                      width: 14,
                      height: 14,
                      flexShrink: 0,
                      borderRadius: 4,
                      border: `1px solid ${isOn ? "var(--living)" : "var(--ink-faint)"}`,
                      background: isOn ? "var(--living)" : "transparent",
                    }}
                  />
                  <span>
                    <span style={{ display: "block", fontSize: 13, color: "var(--ink)" }}>{item.title}</span>
                    <span style={{ display: "block", fontSize: 11.5, color: "var(--ink-faint)", marginTop: 2, lineHeight: 1.4 }}>
                      {item.summary}
                    </span>
                    <span style={{ display: "block", fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--living)", marginTop: 4 }}>
                      +{item.overshootDayShiftDays}d overshoot day (modeled)
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
