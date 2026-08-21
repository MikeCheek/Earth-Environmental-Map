"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useRef, useState } from "react";
import MetricSelector from "./MetricSelector";
import Legend from "./Legend";
import ScenarioTimeline from "./ScenarioTimeline";
import ScenarioControls, { Scenario } from "./ScenarioControls";
import InterventionsPanel from "./InterventionsPanel";
import { STATIONS } from "@/lib/data/stations";
import { getCurrentYear } from "@/lib/data/currentYear";
import { INTERVENTIONS } from "@/lib/data/interventions";
import { applyInterventions } from "@/lib/simulation/applyInterventions";
import { projectFutureMetrics } from "@/lib/simulation/trendProjection";
import { MetricKey, Station, StationMetrics } from "@/types";

const MapView = dynamic(() => import("./MapView"), { ssr: false, loading: () => <MapLoading /> });

function MapLoading() {
  return (
    <div style={{ height: "100%", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--ink-faint)", fontFamily: "var(--font-mono)", fontSize: 12 }}>
      Loading map…
    </div>
  );
}

type FetchStatus = "loading" | "ready" | "error";
interface DataEntry {
  status: FetchStatus;
  metrics?: StationMetrics[];
  fetchedAt?: string;
  error?: string;
}

const LIVE_KEY = "live";
const historicalKey = (year: number) => `hist:${year}`;

export default function Dashboard() {
  const now = getCurrentYear();
  const [metricKey, setMetricKey] = useState<MetricKey>("airTemperature");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [scenario, setScenario] = useState<Scenario>({ yearA: now, yearB: now, applyActionsA: false, applyActionsB: true });
  const [store, setStore] = useState<Record<string, DataEntry>>({});
  const requestedRef = useRef<Set<string>>(new Set());

  // Fetch whatever real datasets the current scenario needs: "live" is
  // always needed (it's also the baseline future years trend off of), plus
  // one historical fetch per past year referenced by either side.
  useEffect(() => {
    const neededKeys = new Set<string>([LIVE_KEY]);
    [scenario.yearA, scenario.yearB].forEach((y) => {
      if (y < now) neededKeys.add(historicalKey(y));
    });

    neededKeys.forEach((key) => {
      if (requestedRef.current.has(key)) return;
      requestedRef.current.add(key);
      const year = key.startsWith("hist:") ? Number(key.slice(5)) : undefined;
      loadDescriptor(key, year);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scenario.yearA, scenario.yearB]);

  async function loadDescriptor(key: string, year?: number) {
    setStore((prev) => ({ ...prev, [key]: { status: "loading" } }));
    try {
      const url = year !== undefined ? `/api/stations?year=${year}` : "/api/stations";
      const res = await fetch(url);
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error ?? "Failed to load data");
      setStore((prev) => ({ ...prev, [key]: { status: "ready", metrics: data.metrics, fetchedAt: data.fetchedAt } }));
    } catch (err: any) {
      setStore((prev) => ({ ...prev, [key]: { status: "error", error: err?.message ?? "Failed to load data" } }));
    }
  }

  function entryForYear(year: number): DataEntry | undefined {
    if (year === now) return store[LIVE_KEY];
    if (year < now) return store[historicalKey(year)];
    return store[LIVE_KEY]; // future years derive from the live baseline
  }

  function metricsArrayForYear(year: number): StationMetrics[] | null {
    const entry = entryForYear(year);
    if (!entry || entry.status !== "ready" || !entry.metrics) return null;
    if (year > now) return entry.metrics.map((m) => projectFutureMetrics(m, now, year));
    return entry.metrics;
  }

  function sideData(year: number, applyActions: boolean): Map<string, StationMetrics> | null {
    const arr = metricsArrayForYear(year);
    if (!arr) return null;
    const map = new Map(arr.map((m) => [m.stationId, m]));
    if (!applyActions) return map;
    const out = new Map<string, StationMetrics>();
    map.forEach((v, k) => out.set(k, applyInterventions(v, selected)));
    return out;
  }

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const dataA = useMemo(() => sideData(scenario.yearA, scenario.applyActionsA), [store, scenario.yearA, scenario.applyActionsA, selected, now]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const dataB = useMemo(() => sideData(scenario.yearB, scenario.applyActionsB), [store, scenario.yearB, scenario.applyActionsB, selected, now]);

  const liveEntry = store[LIVE_KEY];

  function toggleIntervention(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function selectAllInterventions() {
    setSelected(new Set(INTERVENTIONS.map((i) => i.id)));
  }

  function deselectAllInterventions() {
    setSelected(new Set());
  }

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      <Header liveEntry={liveEntry} stationCount={STATIONS.length} />

      <main style={{ flex: 1, display: "grid", gridTemplateColumns: "300px 1fr", gap: 0 }} className="dashboard-grid">
        <aside
          style={{
            borderRight: "1px solid var(--line)",
            padding: "18px 16px",
            background: "var(--bg-panel)",
            overflowY: "auto",
            maxHeight: "calc(100vh - 60px)",
          }}
        >
          <InterventionsPanel
            selected={selected}
            onToggle={toggleIntervention}
            onSelectAll={selectAllInterventions}
            onDeselectAll={deselectAllInterventions}
          />
        </aside>

        <section style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ padding: "14px 18px", borderBottom: "1px solid var(--line)" }}>
            <MetricSelector value={metricKey} onChange={setMetricKey} />
            <div style={{ marginTop: 10 }}>
              <Legend metricKey={metricKey} />
            </div>
          </div>

          {liveEntry?.status === "error" && (
            <div style={{ padding: "10px 18px", background: "rgba(194,84,45,0.12)", color: "var(--rust)", fontSize: 12, borderBottom: "1px solid var(--line)" }}>
              Couldn&apos;t load live data: {liveEntry.error}. The public weather API may be temporarily unavailable —
              try refreshing.
            </div>
          )}

          <div style={{ flex: 1, display: "grid", gridTemplateColumns: "1fr 1fr", minHeight: 420 }} className="maps-grid">
            <div style={{ borderRight: "1px solid var(--line)", position: "relative" }}>
              <MapView
                stations={STATIONS}
                metricsById={dataA ?? new Map()}
                metricKey={metricKey}
                label={sideLabel(scenario.yearA, scenario.applyActionsA, now)}
                accent={scenario.applyActionsA ? "var(--living)" : "var(--rust)"}
                loading={dataA === null}
                loadingLabel={loadingLabelFor(entryForYear(scenario.yearA), scenario.yearA)}
              />
            </div>
            <div style={{ position: "relative" }}>
              <MapView
                stations={STATIONS}
                metricsById={dataB ?? new Map()}
                metricKey={metricKey}
                label={sideLabel(scenario.yearB, scenario.applyActionsB, now)}
                accent={scenario.applyActionsB ? "var(--living)" : "var(--rust)"}
                loading={dataB === null}
                loadingLabel={loadingLabelFor(entryForYear(scenario.yearB), scenario.yearB)}
              />
            </div>
          </div>

          <div style={{ borderTop: "1px solid var(--line)", padding: "18px", background: "var(--bg-panel)" }}>
            <ScenarioControls scenario={scenario} onChange={setScenario} />
            <div style={{ height: 1, background: "var(--line)", margin: "18px 0" }} />
            <ScenarioTimeline
              yearA={scenario.yearA}
              yearB={scenario.yearB}
              applyActionsA={scenario.applyActionsA}
              applyActionsB={scenario.applyActionsB}
              selected={selected}
            />
          </div>
        </section>
      </main>

      <style jsx>{`
        @media (max-width: 900px) {
          .dashboard-grid {
            grid-template-columns: 1fr !important;
          }
          .maps-grid {
            grid-template-columns: 1fr !important;
            grid-template-rows: 320px 320px;
          }
        }
      `}</style>
    </div>
  );
}

function sideLabel(year: number, applyActions: boolean, now: number): string {
  const heading = year === now ? "Now" : year < now ? `${year}` : `${year} (trend)`;
  if (applyActions) return `${heading} · with actions`;
  return year > now ? `${heading} · no actions` : `${heading} · actual`;
}

function loadingLabelFor(entry: DataEntry | undefined, year: number): string {
  if (entry?.status === "error") return `Couldn't load data for ${year}: ${entry.error ?? "unknown error"}`;
  return `Loading data for ${year}…`;
}

function Header({ liveEntry, stationCount }: { liveEntry: DataEntry | undefined; stationCount: number }) {
  const state: FetchStatus = liveEntry?.status ?? "loading";
  return (
    <header
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "12px 20px",
        borderBottom: "1px solid var(--line)",
        background: "var(--bg-panel)",
      }}
    >
      <div style={{ display: "flex", alignItems: "baseline", gap: 10 }}>
        <span style={{ fontFamily: "var(--font-display)", fontSize: 20, letterSpacing: "0.01em" }}>Living Earth</span>
        <span style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--ink-faint)" }}>
          environmental data explorer
        </span>
      </div>
      <div style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--ink-faint)", display: "flex", alignItems: "center", gap: 14 }}>
        <span>{stationCount} monitoring points</span>
        <StatusDot state={state} />
        <span>
          {state === "loading" && "fetching live data…"}
          {state === "ready" && liveEntry?.fetchedAt && `updated ${new Date(liveEntry.fetchedAt).toLocaleTimeString()}`}
          {state === "error" && "live fetch failed"}
        </span>
      </div>
    </header>
  );
}

function StatusDot({ state }: { state: FetchStatus }) {
  const color = state === "ready" ? "var(--living)" : state === "error" ? "var(--rust)" : "var(--amber)";
  return <span style={{ width: 7, height: 7, borderRadius: "50%", background: color, display: "inline-block" }} />;
}
