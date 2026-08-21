# Living Earth — Environmental Data Explorer

![Web app preview](images/web_app.png 'Environmental Data Explorer')

A Next.js (App Router) + TypeScript app that shows:

1. **A live world map**, shown twice side-by-side as "Year A" and "Year B," of
   environmental readings — air temperature, surface soil temperature (incl.
   today's min/max), sea surface temperature, wave height, river discharge
   (water-level proxy), precipitation, wind speed, relative humidity, UV
   index, and PM2.5 air quality — for **57 monitoring points** spanning every
   inhabited continent, several inland points, and 12 ocean basins/seas.
2. **A scenario builder**: pick _any_ two years — past, present, or future
   (e.g. 2010 vs. 2050, 1980 vs. now, now vs. 2100) — and independently toggle
   whether your selected actions are applied to each side. Past years pull
   real historical weather-reanalysis data; the present pulls live data;
   future years use a simple, transparent illustrative trend. A few one-click
   presets cover the common comparisons.
3. **An Earth Overshoot Day timeline** spanning that same year range, plotting
   the real historical trend (Global Footprint Network's published dates,
   1990–2025) alongside a "business as usual" extrapolation and a "with
   selected actions" line, with both chosen years marked on it.
4. **A selectable list of 14 interventions** with **Select all / Clear**
   controls. Toggling any on/off immediately recomputes both maps (for
   whichever side has "apply actions" checked) and the timeline's
   with-actions line.

## Important: what's real data vs. a model

- **Year = the current calendar year**: real, live, public Open‑Meteo data
  (refreshed every request, cached 15 minutes server-side).
- **Year < current calendar year**: real historical data from Open‑Meteo's
  reanalysis/hindcast archives (see the pipeline section below) — not a
  simulation, actual recorded weather for a specific date in that year.
- **Year > current calendar year**: there is no real data for the future.
  These values come from a simple, transparent, illustrative linear trend
  (`lib/simulation/trendProjection.ts`), clearly labeled as such in the UI.
- **"Apply selected actions"** (either side, any year): an **illustrative
  simulation**, not a scientific climate/ecology model, layered on top of
  whichever of the above that side is showing.
- **Earth Overshoot Day**: the 1990–2025 dates are real historical figures;
  anything outside that range (past or future) on the timeline is a
  regression-based trend extrapolation, not a live fetch or a forecast.

---

## Data pipeline: source → treatment → computation → display

This section traces every number on screen back to where it came from, exactly
what happens to it in code, and where it ends up. File paths are given so you
can jump straight to the relevant code.

### 1. Where the data is taken from

All live and historical data comes from **Open‑Meteo** (CC BY 4.0, no API key,
free for non-commercial use). Live data uses four sub-APIs, and past years use
their historical/hindcast counterparts — all called from `lib/api/openMeteo.ts`:

| Sub-API                                                    | Base URL                                                | Called for                                 | Variables requested                                                                                                                                                                                                                      |
| ---------------------------------------------------------- | ------------------------------------------------------- | ------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Weather Forecast API (live)                                | `https://api.open-meteo.com/v1/forecast`                | every station, current year                | `current`: `temperature_2m`, `precipitation`, `wind_speed_10m`, `relative_humidity_2m`, and — land/coastal only — `soil_temperature_0cm`, `soil_temperature_6cm`. `hourly`: `uv_index`, and — land/coastal only — `soil_temperature_0cm` |
| Historical Weather Archive API (ERA5/ERA5-Land reanalysis) | `https://archive-api.open-meteo.com/v1/archive`         | every station, past years                  | `hourly`, for a single representative date: `temperature_2m`, `precipitation`, `wind_speed_10m`, `relative_humidity_2m`, and — land/coastal only — `soil_temperature_0cm`                                                                |
| Marine Weather API (live)                                  | `https://marine-api.open-meteo.com/v1/marine`           | coastal & ocean stations, current year     | `current`: `sea_surface_temperature`, `wave_height`                                                                                                                                                                                      |
| Marine API historical/hindcast mode                        | same host, with `start_date`/`end_date`                 | coastal & ocean stations, past years       | `hourly`: `sea_surface_temperature`, `wave_height`                                                                                                                                                                                       |
| Global Flood API (GloFAS, live)                            | `https://flood-api.open-meteo.com/v1/flood`             | stations flagged `hasRiver: true`          | `daily`: `river_discharge`                                                                                                                                                                                                               |
| Flood API historical mode                                  | same host, with `start_date`/`end_date`                 | river-flagged stations, past years         | `daily`: `river_discharge` (GloFAS coverage starts 1984 — earlier years simply return no data, handled as a partial failure, see below)                                                                                                  |
| Air Quality API                                            | `https://air-quality-api.open-meteo.com/v1/air-quality` | land & coastal stations, current year only | `current`: `pm2_5`                                                                                                                                                                                                                       |

PM2.5 and UV index are **not** fetched for past years — there's no equally
simple, free, long-back-record source for either via Open-Meteo, so historical
scenarios simply show no data for those two metrics rather than fabricate one.
Future years (see §4) never hit any of these endpoints at all.

For a past year, the app requests a **single representative date**: today's
month/day, but in the target year (e.g. picking 1980 while today is Aug 21
fetches Aug 21, 1980) — see `representativeDateForYear()` in
`lib/api/openMeteo.ts`. This keeps the comparison seasonally apples-to-apples
(never comparing a January reading to a July one) at the cost of being one
sampled day rather than an annual average.

The 57 query points themselves (name, country, lat/lon, station kind, whether
it has a river gauge) are a hand-curated static list in `lib/data/stations.ts`
— there is no API that returns "give me representative points for the whole
planet," so this list is the app's own choice of where to sample.

The historical **Earth Overshoot Day** dates in `lib/data/overshootDays.ts` are
manually transcribed from the Global Footprint Network's public annual
announcements (1990–2025). There is no API for these either — GFN does not
publish one — so this is a static, source-commented dataset, not a live fetch.

### 2. How the data is fetched and treated

All fetching happens **server-side**, in the route handler
`app/api/stations/route.ts`. The client never talks to Open-Meteo directly —
it calls this one route, optionally with `?year=YYYY`:

- No `year`, or `year` equal to the current calendar year → live data via
  `fetchAllStationMetrics()`.
- `year` earlier than the current calendar year → historical data via
  `fetchAllHistoricalStationMetrics()`, hitting the archive/hindcast endpoints
  above instead.
- `year` in the future is never sent to this route at all — see §4.

- **Client-side scenario cache**: `components/Dashboard.tsx` keeps a small
  `Record<string, DataEntry>` store keyed `"live"` or `"hist:<year>"`. Picking
  Year A/B in the scenario controls only triggers a new fetch for a
  `hist:<year>` key it hasn't already loaded this session — switching back to
  a year you've already viewed reuses the cached result instantly, and a
  `requestedRef` set prevents duplicate in-flight requests for the same year.
- **Batching**: within either fetch path, stations are requested in batches of
  12 concurrent requests (`BATCH = 12`) rather than all 57 at once or one at a
  time — a light concurrency cap to be polite to a free public API while
  keeping total latency reasonable.
- **Per-station parallelism**: for a single station, its relevant sub-API
  calls are fired together with `Promise.all` inside `fetchStationMetrics()` /
  `fetchHistoricalStationMetrics()`.
- **Partial-failure tolerance**: each sub-API call has its own `.catch()`. If
  one fails (e.g. the flood archive has no data before 1984, or the marine
  hindcast doesn't reach as far back as the weather archive), that station's
  other metrics are still kept, and a human-readable note is appended to that
  station's `error` field (surfaced in the map popup as "Partial data: …")
  instead of discarding the whole station or the whole request.
- **Server-side caching**: `fetch()` calls use `next: { revalidate: 900 }`
  (15 minutes) and the route itself declares `export const revalidate = 900`.
- **Type coercion**: every raw JSON field is passed through a `numOrNull()`
  helper that keeps a value only if it's a finite `number`, otherwise stores
  `null` — this is what lets the UI distinguish "no data for this point" from
  "the value is 0."

### 3. How raw responses are transformed into the metrics you see

Two of the twelve metrics require a manual transform because Open‑Meteo
doesn't expose them directly as a single field. This applies to the live
fetch (`fetchStationMetrics()`); the historical fetch
(`fetchHistoricalStationMetrics()`) mirrors the soil min/max transform below
but doesn't request UV at all (see §1):

- **Today's soil temperature min/max** (`soilTempDailyMax` /
  `soilTempDailyMin`): Open‑Meteo has no `daily=soil_temperature_0cm_max/min`
  aggregation (soil temperature is hourly-only). Instead, the app requests the
  full hourly `soil_temperature_0cm` series for the relevant day and computes
  `Math.max(...)` / `Math.min(...)` over that array itself.
- **Current UV index** (`uvIndex`, live only): also hourly-only in the API.
  The app requests the hourly series and picks the value at
  `new Date().getUTCHours()` via the `currentHourValue()` helper — i.e. "the
  hour that matches the current UTC hour" — as a stand-in for "now." The same
  `currentHourValue()` helper is reused for every historical hourly value too
  (temperature, precipitation, wind, humidity, soil, marine), picking the
  value at that same UTC hour on the historical date, so "current hour" and
  "the historical day's equivalent hour" are computed identically.

Every other metric (`airTemperature`, `precipitation`, `windSpeed10m`,
`relativeHumidity`, `soilTemperature0cm`, `soilTemperature6cm`,
`seaSurfaceTemperature`, `waveHeight`, `riverDischarge`, `pm25`) is used as
returned by the API — no unit conversion or recalculation.

### 4. How future years and the Overshoot Day trend are computed

Two more pieces of the pipeline are models rather than measurements, both
transparent and clearly labeled in the UI:

- **Future station metrics** (`lib/simulation/trendProjection.ts`): for any
  year after the current one, there is no fetch at all — `projectFutureMetrics()`
  takes the live baseline and adds a flat `0.025°C × (targetYear − currentYear)`
  drift to only the temperature-linked metrics (air, soil ×3, sea surface).
  Everything else (wind, humidity, precipitation, river discharge, UV, PM2.5,
  wave height) is left unchanged, since there's no similarly simple, globally
  defensible single-number trend for those. The rate itself is a rough,
  commonly-cited ballpark for recent-decade global mean warming — a stand-in
  for "things keep trending the way they have," not a per-location forecast.
- **Overshoot Day trend** (`lib/data/overshootTrend.ts`): for any year inside
  the recorded 1990–2025 range, exact or linearly-interpolated real GFN dates
  are used. Outside that range (earlier or later), an ordinary-least-squares
  regression fit over all recorded (year, day-of-year) points extrapolates the
  historical trend forward or backward. This is a straight-line trend
  continuation, not a projection model.
- If "apply actions" is on for a given side, `applyInterventions()` (below)
  runs on top of whichever of the above produced that side's baseline values
  — live, historical, or future-trended — so the same intervention model
  applies uniformly regardless of which year it's layered onto.

### 5. How the "with actions" values are computed

This is the one part of the pipeline that is **not** measured data — it's a
transparent, illustrative model, entirely in `lib/simulation/applyInterventions.ts`
and `lib/data/interventions.ts`:

1. Each of the 14 interventions in `lib/data/interventions.ts` declares which
   metric(s) it nudges, in one of two modes:
   - `add`: shift the value by a fixed amount.
   - `scaleAnomaly`: treat the value as `baseline + anomaly`, and shrink the
     anomaly by a fraction (e.g. `amount: 0.55` shrinks the gap between the
     current value and its baseline by 55%). This is used for most effects,
     since "the world is 55% closer to a stable baseline" is a more sensible
     illustrative move than adding/subtracting a flat number everywhere.
2. When you select interventions, `applyInterventions(metrics, selectedIds)`:
   - Collects every selected intervention's effects, grouped by which metric
     they touch.
   - For a metric touched by more than one selected intervention, sorts those
     effects strongest-first and applies them with **diminishing returns**:
     the _n_-th effect on the same metric is scaled by `0.7^n` before being
     applied, so selecting many overlapping actions doesn't stack into an
     absurd or physically nonsensical value.
   - Leaves a metric untouched if the station has no live reading for it
     (`null` stays `null`).
3. Separately, `totalOvershootShift(selectedIds)` in `lib/data/interventions.ts`
   computes how many days later Earth Overshoot Day would fall: each selected
   intervention has a flat `overshootDayShiftDays`, and the shifts are again
   combined with diminishing returns (sorted descending, each discounted by
   `0.85^index`) rather than summed outright.

All of these coefficients (the `0.55`, `0.7`, `0.85`, baselines, etc.) are
hand-picked to be directionally sensible and interactive, **not** derived from
any climate or ecological model — this is stated in the UI next to both the
projected map and the timeline.

### 6. How it's all displayed

- **Heatmap-style glow** (`components/MapView.tsx`): for the currently-selected
  metric, each station's value is turned into an exact color via
  `valueToColor()` in `lib/colorScale.ts`, which linearly interpolates between
  the metric's `minColor` and `maxColor` (from `lib/data/metrics.ts`) based on
  where the value falls in `[min, max]`. That exact color is painted twice per
  station: a large (`radius: 38`), CSS-blurred (`filter: blur(16px)`, see the
  `.heat-glow` class in `app/globals.css`) circle for the soft "heatmap" look,
  and a small, unblurred circle on top carrying the popup. **Both circles use
  the same computed color** — the blur is purely a visual softening applied by
  the browser to a color we already decided, not a re-derivation of it.

  Earlier versions of this app used the `leaflet.heat` plugin, which builds its
  colors from its own internal alpha-accumulation/density lookup rather than
  from each point's value directly — in practice this washed out real
  differences between two values (e.g. an intervention's before/after for the
  same station could look nearly identical on screen even when the underlying
  numbers differed by double digits). Computing and painting the color
  ourselves guarantees what you see always matches the popup's numbers.

- **Color scale ranges**: `lib/data/metrics.ts` keeps these close to the range
  of values actually seen at these stations (e.g. air temperature −10°C to
  40°C, not the full physically possible range), so a modeled improvement of a
  few degrees still moves noticeably through the gradient instead of being a
  tiny fraction of an enormous range.
- **Click targets & popups**: the small, unblurred circle at each station
  is the actual clickable/tappable target and carries the `Popup` with every
  non-null metric for that station — so the underlying exact numbers stay
  inspectable even though the large glow behind it is purely decorative
  (`interactive={false}`, `pointer-events: none`).
- **Map labels & loading state**: each `MapView` is titled dynamically from
  the scenario (e.g. "2010 · actual", "2050 (trend) · with actions", "Now ·
  no actions") via `sideLabel()` in `Dashboard.tsx`. While a historical year's
  fetch is in flight (or failed), that map shows a loading/error overlay
  instead of an empty or stale heatmap (`MapView`'s `loading`/`loadingLabel`
  props).
- **Legend** (`components/Legend.tsx`): renders the same `minColor → maxColor`
  gradient with the metric's min/max labels, so the heatmap's colors are
  readable against a scale.
- **Scenario timeline** (`components/ScenarioTimeline.tsx`): an SVG line chart
  spanning a year range built around whichever two years you picked. It plots
  the "business as usual" trend (`bauOvershootDay()` — solid line, real dots
  at recorded years) and, if your selected actions shift the date at all, a
  dashed "with actions" line that only diverges from the earlier of Year A/B
  onward. Both chosen years are marked on whichever line applies to them
  (solid rust if that side's "apply actions" is off, dashed living-green if
  on), with a guide line down to the axis and a summary paragraph underneath
  spelling out the exact computed dates.
- **Scenario controls** (`components/ScenarioControls.tsx`): two year inputs
  and two "apply actions" checkboxes, plus four one-click presets, all just
  writing into the `Scenario` object held in `Dashboard.tsx` — nothing here
  fetches directly, it only changes what `Dashboard` asks for.
- **Interventions panel** (`components/InterventionsPanel.tsx`): purely a
  controlled UI over the `selected: Set<string>` state held in
  `components/Dashboard.tsx` — toggling, "Select all," and "Clear" all just
  mutate that set, which both `MapView` instances (for whichever side has
  "apply actions" on) and `ScenarioTimeline` re-derive their output from on
  every render.

### Caveat that applies throughout

Because the underlying data is 57 discrete monitoring points, not a gridded
dataset, every visual (heatmap glow, popup numbers, timeline markers) reflects
readings _at those specific points_ — nothing here spatially interpolates
conditions between stations. A blob over the mid-Atlantic reflects the
mid-Atlantic ocean point, not an estimate of the coastline between it and
Europe. Historical readings are also a **single sampled day per year**
(today's date in the target year), not an annual average — a heatwave or cold
snap landing on that specific date will show up as that year's whole reading.

---

## Getting started

```bash
npm install
npm run dev
```

Open http://localhost:3000.

To build for production:

```bash
npm run build
npm start
```

No API keys or environment variables are required — Open‑Meteo's endpoints are
free and public.

## Project structure

```
app/
  page.tsx                 – renders the dashboard
  layout.tsx, globals.css  – shell + design tokens
  api/stations/route.ts    – server route; ?year= switches live vs. historical fetch
components/
  Dashboard.tsx             – top-level state/orchestration + scenario data cache
  MapView.tsx                – Leaflet map (client-only) — exact-color glow blobs
  ScenarioTimeline.tsx        – multi-year Overshoot Day chart (BAU + with-actions)
  ScenarioControls.tsx        – Year A/B pickers, per-side action toggles, presets
  InterventionsPanel.tsx     – selectable actions list + select all/clear
  MetricSelector.tsx, Legend.tsx
lib/
  data/stations.ts           – the 57 monitoring points
  data/metrics.ts             – metric metadata + color scales
  data/overshootDays.ts       – historical Overshoot Day dataset (1990–2025)
  data/overshootTrend.ts      – interpolation + regression extrapolation of the above
  data/interventions.ts       – selectable actions + illustrative effects
  data/currentYear.ts         – current-year helper (computed fresh, not frozen)
  api/openMeteo.ts            – Open-Meteo fetch client (live + historical)
  simulation/applyInterventions.ts – with-actions value calculation
  simulation/trendProjection.ts    – future-year illustrative warming trend
  colorScale.ts                – marker color interpolation
types/index.ts                 – shared TypeScript types
```

## Extending it

- **Add stations**: append to `lib/data/stations.ts`.
- **Add a metric**: extend `MetricKey`/`StationMetrics` in `types/index.ts`, fetch it
  in `lib/api/openMeteo.ts` (live and, if you want historical support, in
  `fetchHistoricalStationMetrics()` too), and describe it (with a color scale)
  in `lib/data/metrics.ts`.
- **Add/tune an intervention**: edit `lib/data/interventions.ts` — each intervention
  declares which metrics it nudges and by how much (`add` or `scaleAnomaly` mode).
- **Change the future warming rate**: edit `WARMING_TREND_C_PER_YEAR` in
  `lib/simulation/trendProjection.ts`, or add more metrics to `DRIFTED_METRICS`
  there if you want the trend to touch more than temperature.
- **Add another scenario preset**: append to the `PRESETS` array in
  `components/ScenarioControls.tsx`.
- **Swap in a higher-resolution map**: `MapView.tsx` currently renders discrete
  monitoring points as glow blobs; you could switch to a true gridded raster
  overlay if you wire up a gridded data source (e.g. Open-Meteo's
  historical/ERA5 endpoints, or NOAA/Copernicus datasets) instead of the point
  list.

