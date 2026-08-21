"use client";

import "leaflet.heat";
import L from "leaflet";
import { useEffect, useRef } from "react";
import { useMap } from "react-leaflet";

export interface HeatPoint {
  lat: number;
  lon: number;
  /** normalized 0..1 intensity, already mapped through the metric's color scale */
  intensity: number;
}

interface HeatLayerProps {
  points: HeatPoint[];
  minColor: string;
  maxColor: string;
  midColor: string;
  radius?: number;
  blur?: number;
}

export default function HeatLayer({ points, minColor, maxColor, midColor, radius = 55, blur = 40 }: HeatLayerProps) {
  const map = useMap();
  const layerRef = useRef<L.HeatLayer | null>(null);

  useEffect(() => {
    const gradient: Record<number, string> = {
      0.0: minColor,
      0.5: midColor,
      1.0: maxColor,
    };

    const latlngs: [number, number, number][] = points.map((p) => [p.lat, p.lon, Math.max(0.08, p.intensity)]);

    if (!layerRef.current) {
      layerRef.current = L.heatLayer(latlngs, {
        radius,
        blur,
        maxZoom: 6,
        max: 1,
        minOpacity: 0.35,
        gradient,
      }).addTo(map);
    } else {
      layerRef.current.setLatLngs(latlngs);
      layerRef.current.setOptions({ radius, blur, max: 1, minOpacity: 0.35, gradient });
    }

    return () => {
      // layer persists across data updates; only remove on unmount
    };
  }, [points, minColor, maxColor, midColor, radius, blur, map]);

  useEffect(() => {
    return () => {
      if (layerRef.current) {
        map.removeLayer(layerRef.current);
        layerRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map]);

  return null;
}
