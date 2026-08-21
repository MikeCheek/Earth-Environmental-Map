"use client";

import { Fragment } from "react";
import { CircleMarker, MapContainer, Popup, TileLayer } from "react-leaflet";
import { METRICS } from "@/lib/data/metrics";
import { valueToColor } from "@/lib/colorScale";
import { MetricKey, Station, StationMetrics } from "@/types";

interface MapViewProps {
  stations: Station[];
  metricsById: Map<string, StationMetrics>;
  metricKey: MetricKey;
  label: string;
  accent: string;
  loading?: boolean;
  loadingLabel?: string;
}

export default function MapView({ stations, metricsById, metricKey, label, accent, loading, loadingLabel }: MapViewProps) {
  const def = METRICS[metricKey];
  const { min, max, minColor, maxColor } = def.colorScale;

  return (
    <div style={{ position: "relative", height: "100%", width: "100%" }}>
      <div
        style={{
          position: "absolute",
          top: 10,
          left: 10,
          zIndex: 500,
          background: "rgba(11,29,23,0.85)",
          border: `1px solid ${accent}`,
          borderRadius: 8,
          padding: "6px 12px",
          fontFamily: "var(--font-mono)",
          fontSize: 12,
          letterSpacing: "0.06em",
          textTransform: "uppercase",
          color: accent,
        }}
      >
        {label}
      </div>
      {loading && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            zIndex: 600,
            background: "rgba(11,29,23,0.72)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontFamily: "var(--font-mono)",
            fontSize: 12,
            color: "var(--ink-dim)",
            textAlign: "center",
            padding: 16,
          }}
        >
          {loadingLabel ?? "Loading data for this year…"}
        </div>
      )}
      <MapContainer
        center={[15, 10]}
        zoom={2}
        minZoom={2}
        maxBounds={[
          [-85, -200],
          [85, 200],
        ]}
        style={{ height: "100%", width: "100%", background: "#0e1f18" }}
        worldCopyJump
        zoomControl={false}
      >
        <TileLayer
          url="https://{s}.basemaps.cartocdn.com/dark_nolabels/{z}/{x}/{y}{r}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
        />

        {stations.map((station) => {
          const metrics = metricsById.get(station.id);
          const value = metrics ? (metrics[metricKey] as number | null) : null;
          const hasValue = typeof value === "number";
          // Computed directly from the metric's own min/max — this is the exact
          // color a station shows, not an approximation from a density library.
          const color = hasValue
            ? valueToColor(value as number, min, max, minColor, maxColor)
            : "#3a4a42";

          return (
            <Fragment key={station.id}>
              {hasValue && (
                // Soft glow: a large, blurred (via CSS) circle in the exact
                // computed color, giving the "heatmap" look without routing
                // color through any intensity-accumulation/lookup pipeline.
                <CircleMarker
                  center={[station.lat, station.lon]}
                  radius={38}
                  pathOptions={{
                    className: "heat-glow",
                    color: "transparent",
                    fillColor: color,
                    fillOpacity: 0.55,
                    weight: 0,
                  }}
                  interactive={false}
                />
              )}

              {/* Precise, unblurred click target carrying the exact color + popup */}
              <CircleMarker
                center={[station.lat, station.lon]}
                radius={hasValue ? 6 : 4}
                pathOptions={{
                  color: hasValue ? "#f1ede2" : "#3a4a42",
                  fillColor: color,
                  fillOpacity: hasValue ? 0.95 : 0.4,
                  weight: 1.25,
                  opacity: hasValue ? 0.9 : 0.5,
                }}
              >
                <Popup>
                  <StationPopup station={station} metrics={metrics} />
                </Popup>
              </CircleMarker>
            </Fragment>
          );
        })}
      </MapContainer>
    </div>
  );
}

function StationPopup({ station, metrics }: { station: Station; metrics?: StationMetrics }) {
  const rows: { label: string; value: string }[] = [];
  if (metrics) {
    (Object.keys(METRICS) as MetricKey[]).forEach((key) => {
      const v = metrics[key];
      if (typeof v === "number") {
        rows.push({ label: METRICS[key].label, value: `${v} ${METRICS[key].unit}` });
      }
    });
  }

  return (
    <div style={{ fontFamily: "var(--font-body)", minWidth: 180 }}>
      <div style={{ fontFamily: "var(--font-display)", fontSize: 16, marginBottom: 2 }}>{station.name}</div>
      <div style={{ fontSize: 11, color: "var(--ink-faint)", marginBottom: 8 }}>
        {station.country} · {station.kind}
      </div>
      {rows.length === 0 && <div style={{ fontSize: 12, color: "var(--ink-faint)" }}>No data for this point.</div>}
      {rows.map((r) => (
        <div key={r.label} style={{ display: "flex", justifyContent: "space-between", fontSize: 12, gap: 12, padding: "2px 0" }}>
          <span style={{ color: "var(--ink-dim)" }}>{r.label}</span>
          <span style={{ fontFamily: "var(--font-mono)" }}>{r.value}</span>
        </div>
      ))}
      {metrics?.error && (
        <div style={{ fontSize: 10, color: "var(--rust)", marginTop: 6 }}>Partial data: {metrics.error}</div>
      )}
    </div>
  );
}
