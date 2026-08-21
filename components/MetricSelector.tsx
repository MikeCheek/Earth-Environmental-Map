"use client";

import { METRIC_LIST } from "@/lib/data/metrics";
import { MetricKey } from "@/types";

interface MetricSelectorProps {
  value: MetricKey;
  onChange: (key: MetricKey) => void;
}

export default function MetricSelector({ value, onChange }: MetricSelectorProps) {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
      {METRIC_LIST.map((m) => {
        const active = m.key === value;
        return (
          <button
            key={m.key}
            onClick={() => onChange(m.key)}
            title={m.description}
            style={{
              fontFamily: "var(--font-mono)",
              fontSize: 11,
              padding: "6px 10px",
              borderRadius: 999,
              border: `1px solid ${active ? "var(--amber)" : "var(--line)"}`,
              background: active ? "rgba(217,164,65,0.14)" : "transparent",
              color: active ? "var(--amber)" : "var(--ink-dim)",
              cursor: "pointer",
            }}
          >
            {m.label}
          </button>
        );
      })}
    </div>
  );
}
