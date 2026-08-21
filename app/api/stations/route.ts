import { NextRequest, NextResponse } from "next/server";
import { STATIONS } from "@/lib/data/stations";
import { fetchAllStationMetrics, fetchAllHistoricalStationMetrics } from "@/lib/api/openMeteo";
import { getCurrentYear } from "@/lib/data/currentYear";

export const revalidate = 900; // 15 minutes
export const maxDuration = 60; // allow time for ~57 stations x multiple upstream calls each

export async function GET(request: NextRequest) {
  const yearParam = request.nextUrl.searchParams.get("year");
  const requestedYear = yearParam ? parseInt(yearParam, 10) : null;
  const currentYear = getCurrentYear();
  const isHistorical = requestedYear !== null && Number.isFinite(requestedYear) && requestedYear < currentYear;

  try {
    const metrics = isHistorical
      ? await fetchAllHistoricalStationMetrics(STATIONS, requestedYear as number)
      : await fetchAllStationMetrics(STATIONS);

    return NextResponse.json({
      stations: STATIONS,
      metrics,
      fetchedAt: new Date().toISOString(),
      year: isHistorical ? requestedYear : currentYear,
      historical: isHistorical,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message ?? "Unknown error" }, { status: 502 });
  }
}
