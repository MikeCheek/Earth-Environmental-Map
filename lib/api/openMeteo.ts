import { Station, StationMetrics } from "@/types";

const WEATHER_BASE = "https://api.open-meteo.com/v1/forecast";
const MARINE_BASE = "https://marine-api.open-meteo.com/v1/marine";
const FLOOD_BASE = "https://flood-api.open-meteo.com/v1/flood";
const AIR_QUALITY_BASE = "https://air-quality-api.open-meteo.com/v1/air-quality";
const ARCHIVE_BASE = "https://archive-api.open-meteo.com/v1/archive";

async function fetchJson(url: string): Promise<any> {
  const res = await fetch(url, { next: { revalidate: 900 } as any });
  if (!res.ok) throw new Error(`Request failed (${res.status}) for ${url}`);
  return res.json();
}

/** Picks the hourly value closest to "now" (UTC) from a same-day hourly array. */
function currentHourValue(series: unknown[] | undefined): number | null {
  if (!Array.isArray(series) || series.length === 0) return null;
  const hour = Math.min(series.length - 1, new Date().getUTCHours());
  const v = series[hour];
  return typeof v === "number" && Number.isFinite(v) ? v : null;
}

/** Fetch all metrics for a single station, tolerating partial failures. */
export async function fetchStationMetrics(station: Station): Promise<StationMetrics> {
  const result: StationMetrics = {
    stationId: station.id,
    fetchedAt: new Date().toISOString(),
    airTemperature: null,
    soilTemperature0cm: null,
    soilTemperature6cm: null,
    soilTempDailyMax: null,
    soilTempDailyMin: null,
    seaSurfaceTemperature: null,
    waveHeight: null,
    riverDischarge: null,
    precipitation: null,
    windSpeed10m: null,
    relativeHumidity: null,
    uvIndex: null,
    pm25: null,
  };

  const tasks: Promise<void>[] = [];

  // --- Core weather: air temp, precipitation, wind, humidity, UV (all kinds) ---
  // Land/coastal stations also pull soil temperature in the same request.
  // Soil temperature has no daily min/max aggregation in Open-Meteo (it's an
  // hourly-only variable), and UV index is also served hourly, so both are
  // pulled via `hourly=` and reduced ourselves instead of an invalid `daily=`.
  const isLandOrCoastal = station.kind === "land" || station.kind === "coastal";
  const hourlyVars = isLandOrCoastal ? "soil_temperature_0cm,uv_index" : "uv_index";
  const currentVars = isLandOrCoastal
    ? "temperature_2m,precipitation,wind_speed_10m,relative_humidity_2m,soil_temperature_0cm,soil_temperature_6cm"
    : "temperature_2m,precipitation,wind_speed_10m,relative_humidity_2m";

  const weatherUrl =
    `${WEATHER_BASE}?latitude=${station.lat}&longitude=${station.lon}` +
    `&current=${currentVars}&hourly=${hourlyVars}&forecast_days=1&timezone=UTC`;

  tasks.push(
    fetchJson(weatherUrl)
      .then((data) => {
        const cur = data.current ?? {};
        const hourly = data.hourly ?? {};
        result.airTemperature = numOrNull(cur.temperature_2m);
        result.precipitation = numOrNull(cur.precipitation);
        result.windSpeed10m = numOrNull(cur.wind_speed_10m);
        result.relativeHumidity = numOrNull(cur.relative_humidity_2m);
        result.uvIndex = currentHourValue(hourly.uv_index);

        if (isLandOrCoastal) {
          result.soilTemperature0cm = numOrNull(cur.soil_temperature_0cm);
          result.soilTemperature6cm = numOrNull(cur.soil_temperature_6cm);
          const soilSeries: unknown[] = Array.isArray(hourly.soil_temperature_0cm) ? hourly.soil_temperature_0cm : [];
          const values = soilSeries.filter((v): v is number => typeof v === "number" && Number.isFinite(v));
          if (values.length > 0) {
            result.soilTempDailyMax = Math.max(...values);
            result.soilTempDailyMin = Math.min(...values);
          }
        }
      })
      .catch((e) => {
        result.error = appendErr(result.error, `weather: ${e.message}`);
      })
  );

  // --- Marine (coastal, ocean) ---
  if (station.kind === "coastal" || station.kind === "ocean") {
    const marineUrl =
      `${MARINE_BASE}?latitude=${station.lat}&longitude=${station.lon}` +
      `&current=sea_surface_temperature,wave_height&timezone=UTC`;
    tasks.push(
      fetchJson(marineUrl)
        .then((data) => {
          const cur = data.current ?? {};
          result.seaSurfaceTemperature = numOrNull(cur.sea_surface_temperature);
          result.waveHeight = numOrNull(cur.wave_height);
        })
        .catch((e) => {
          result.error = appendErr(result.error, `marine: ${e.message}`);
        })
    );
  }

  // --- River discharge (water level proxy) ---
  if (station.hasRiver) {
    const floodUrl = `${FLOOD_BASE}?latitude=${station.lat}&longitude=${station.lon}&daily=river_discharge&forecast_days=1&timezone=UTC`;
    tasks.push(
      fetchJson(floodUrl)
        .then((data) => {
          const daily = data.daily ?? {};
          result.riverDischarge = numOrNull(daily.river_discharge?.[0]);
        })
        .catch((e) => {
          result.error = appendErr(result.error, `flood: ${e.message}`);
        })
    );
  }

  // --- Air quality: PM2.5 (land, coastal) ---
  if (isLandOrCoastal) {
    const airQualityUrl = `${AIR_QUALITY_BASE}?latitude=${station.lat}&longitude=${station.lon}&current=pm2_5&timezone=UTC`;
    tasks.push(
      fetchJson(airQualityUrl)
        .then((data) => {
          const cur = data.current ?? {};
          result.pm25 = numOrNull(cur.pm2_5);
        })
        .catch((e) => {
          result.error = appendErr(result.error, `air-quality: ${e.message}`);
        })
    );
  }

  await Promise.all(tasks);
  return result;
}

export async function fetchAllStationMetrics(stations: Station[]): Promise<StationMetrics[]> {
  // Batch with light concurrency limiting to be polite to the free API.
  const BATCH = 12;
  const out: StationMetrics[] = [];
  for (let i = 0; i < stations.length; i += BATCH) {
    const batch = stations.slice(i, i + BATCH);
    const results = await Promise.all(batch.map(fetchStationMetrics));
    out.push(...results);
  }
  return out;
}

/**
 * Today's month/day, but in the target year — e.g. selecting 1980 while
 * today is Aug 21 fetches Aug 21, 1980. This keeps historical comparisons
 * seasonally apples-to-apples (no comparing a January reading to a July one)
 * at the cost of being a single sampled day rather than an annual average.
 */
function representativeDateForYear(year: number): string {
  const now = new Date();
  const month = now.getUTCMonth() + 1;
  let day = now.getUTCDate();
  if (month === 2 && day === 29) {
    const isLeap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
    if (!isLeap) day = 28;
  }
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

/**
 * Fetch a single station's metrics for a specific past calendar year, using
 * Open-Meteo's reanalysis/hindcast archives instead of the live forecast
 * endpoints:
 *  - Weather Archive API (ERA5/ERA5-Land reanalysis, back to 1940/1950) for
 *    air temp, precipitation, wind, humidity, and soil temperature.
 *  - Marine API's historical mode (hindcast wave/SST models — coverage is
 *    more limited than the weather archive, so this can legitimately fail
 *    for older dates; that's tolerated the same way live partial failures
 *    are, via the per-call `.catch()` below).
 *  - Flood API's historical mode (GloFAS, seamless from 1984 — will fail for
 *    dates before that, again tolerated as a partial failure rather than a
 *    hard error).
 * PM2.5 and UV index are intentionally left null for historical years: there
 * is no equally simple, free, long-back-record source for either via
 * Open-Meteo, so rather than fabricate a number this app just states there
 * is no data there.
 */
export async function fetchHistoricalStationMetrics(station: Station, year: number): Promise<StationMetrics> {
  const result: StationMetrics = {
    stationId: station.id,
    fetchedAt: new Date().toISOString(),
    airTemperature: null,
    soilTemperature0cm: null,
    soilTemperature6cm: null,
    soilTempDailyMax: null,
    soilTempDailyMin: null,
    seaSurfaceTemperature: null,
    waveHeight: null,
    riverDischarge: null,
    precipitation: null,
    windSpeed10m: null,
    relativeHumidity: null,
    uvIndex: null,
    pm25: null,
  };

  const date = representativeDateForYear(year);
  const isLandOrCoastal = station.kind === "land" || station.kind === "coastal";
  const tasks: Promise<void>[] = [];

  const hourlyVars = isLandOrCoastal
    ? "temperature_2m,precipitation,wind_speed_10m,relative_humidity_2m,soil_temperature_0cm"
    : "temperature_2m,precipitation,wind_speed_10m,relative_humidity_2m";
  const archiveUrl =
    `${ARCHIVE_BASE}?latitude=${station.lat}&longitude=${station.lon}` +
    `&start_date=${date}&end_date=${date}&hourly=${hourlyVars}&timezone=UTC`;

  tasks.push(
    fetchJson(archiveUrl)
      .then((data) => {
        const hourly = data.hourly ?? {};
        result.airTemperature = currentHourValue(hourly.temperature_2m);
        result.precipitation = currentHourValue(hourly.precipitation);
        result.windSpeed10m = currentHourValue(hourly.wind_speed_10m);
        result.relativeHumidity = currentHourValue(hourly.relative_humidity_2m);

        if (isLandOrCoastal) {
          result.soilTemperature0cm = currentHourValue(hourly.soil_temperature_0cm);
          const soilSeries: unknown[] = Array.isArray(hourly.soil_temperature_0cm) ? hourly.soil_temperature_0cm : [];
          const values = soilSeries.filter((v): v is number => typeof v === "number" && Number.isFinite(v));
          if (values.length > 0) {
            result.soilTempDailyMax = Math.max(...values);
            result.soilTempDailyMin = Math.min(...values);
          }
        }
      })
      .catch((e) => {
        result.error = appendErr(result.error, `archive: ${e.message}`);
      })
  );

  if (station.kind === "coastal" || station.kind === "ocean") {
    const marineUrl =
      `${MARINE_BASE}?latitude=${station.lat}&longitude=${station.lon}` +
      `&start_date=${date}&end_date=${date}&hourly=sea_surface_temperature,wave_height&timezone=UTC`;
    tasks.push(
      fetchJson(marineUrl)
        .then((data) => {
          const hourly = data.hourly ?? {};
          result.seaSurfaceTemperature = currentHourValue(hourly.sea_surface_temperature);
          result.waveHeight = currentHourValue(hourly.wave_height);
        })
        .catch((e) => {
          result.error = appendErr(result.error, `marine-hindcast: ${e.message}`);
        })
    );
  }

  if (station.hasRiver) {
    const floodUrl =
      `${FLOOD_BASE}?latitude=${station.lat}&longitude=${station.lon}` +
      `&start_date=${date}&end_date=${date}&daily=river_discharge&timezone=UTC`;
    tasks.push(
      fetchJson(floodUrl)
        .then((data) => {
          const daily = data.daily ?? {};
          result.riverDischarge = numOrNull(daily.river_discharge?.[0]);
        })
        .catch((e) => {
          result.error = appendErr(result.error, `flood-hindcast: ${e.message}`);
        })
    );
  }

  await Promise.all(tasks);
  return result;
}

export async function fetchAllHistoricalStationMetrics(stations: Station[], year: number): Promise<StationMetrics[]> {
  const BATCH = 12;
  const out: StationMetrics[] = [];
  for (let i = 0; i < stations.length; i += BATCH) {
    const batch = stations.slice(i, i + BATCH);
    const results = await Promise.all(batch.map((s) => fetchHistoricalStationMetrics(s, year)));
    out.push(...results);
  }
  return out;
}

function numOrNull(v: unknown): number | null {
  return typeof v === "number" && Number.isFinite(v) ? v : null;
}

function appendErr(existing: string | undefined, msg: string): string {
  return existing ? `${existing}; ${msg}` : msg;
}
