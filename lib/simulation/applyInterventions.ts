import { INTERVENTIONS } from "@/lib/data/interventions";
import { Intervention, InterventionEffect, MetricKey, StationMetrics } from "@/types";

/**
 * Produces a "projected" copy of a station's metrics as if the selected
 * interventions were fully, globally adopted. This is an illustrative model:
 * effects are combined with diminishing returns per metric (not simple
 * addition) so that stacking many actions doesn't produce absurd values.
 */
export function applyInterventions(
  metrics: StationMetrics,
  selectedIds: Set<string>
): StationMetrics {
  if (selectedIds.size === 0) return metrics;

  const active: Intervention[] = INTERVENTIONS.filter((i) => selectedIds.has(i.id));
  const projected: StationMetrics = { ...metrics };

  const byMetric = new Map<MetricKey, InterventionEffect[]>();
  for (const intervention of active) {
    for (const effect of intervention.effects) {
      const list = byMetric.get(effect.metric) ?? [];
      list.push(effect);
      byMetric.set(effect.metric, list);
    }
  }

  for (const [metric, effects] of byMetric.entries()) {
    const current = metrics[metric] as number | null;
    if (current === null) continue;

    // Sort strongest first, apply with diminishing returns (each subsequent
    // effect on the same metric contributes less), then clamp.
    const sorted = [...effects].sort((a, b) => Math.abs(b.amount) - Math.abs(a.amount));
    let value = current;
    sorted.forEach((effect, idx) => {
      const damp = Math.pow(0.7, idx);
      if (effect.mode === "add") {
        value += effect.amount * damp;
      } else {
        const baseline = effect.baseline ?? 0;
        const anomaly = value - baseline;
        value = baseline + anomaly * (1 - effect.amount * damp);
      }
    });

    (projected as any)[metric] = round2(value);
  }

  return projected;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}
