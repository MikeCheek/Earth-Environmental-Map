"use client";

import { MetricKey } from "@/types";
import { METRICS } from "@/lib/data/metrics";

export default function Legend({ metricKey }: { metricKey: MetricKey }) {
  const def = METRICS[metricKey];
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8, fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--ink-faint)" }}>
      <span>{def.colorScale.min}{def.unit}</span>
      <div
        style={{
          width: 90,
          height: 8,
          borderRadius: 4,
          background: `linear-gradient(90deg, ${def.colorScale.minColor}, ${def.colorScale.maxColor})`,
          border: "1px solid var(--line)",
        }}
      />
      <span>{def.colorScale.max}{def.unit}</span>
    </div>
  );
}
