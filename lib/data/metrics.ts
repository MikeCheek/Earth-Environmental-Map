import { MetricDefinition, MetricKey } from "@/types";

// Color-scale ranges are deliberately kept close to the values actually seen
// across our monitoring points (rather than the full physically-possible
// range) so that a few degrees/percent of modeled improvement is visible as
// a real color shift on the heatmap, instead of disappearing inside a huge
// range.
export const METRICS: Record<MetricKey, MetricDefinition> = {
  airTemperature: {
    key: "airTemperature",
    label: "Air Temperature",
    unit: "°C",
    appliesTo: ["land", "coastal", "ocean"],
    colorScale: { min: -10, max: 40, minColor: "#2b6cb0", maxColor: "#c53030" },
    description: "Current 2m air temperature.",
  },
  soilTemperature0cm: {
    key: "soilTemperature0cm",
    label: "Soil Temperature (surface)",
    unit: "°C",
    appliesTo: ["land"],
    colorScale: { min: -5, max: 40, minColor: "#4a5568", maxColor: "#c05621" },
    description: "Current soil temperature at the surface (0cm depth).",
  },
  soilTempDailyMax: {
    key: "soilTempDailyMax",
    label: "Soil Temp — Today's Max",
    unit: "°C",
    appliesTo: ["land"],
    colorScale: { min: 0, max: 45, minColor: "#805ad5", maxColor: "#c53030" },
    description: "Maximum surface soil temperature forecast for today.",
  },
  soilTempDailyMin: {
    key: "soilTempDailyMin",
    label: "Soil Temp — Today's Min",
    unit: "°C",
    appliesTo: ["land"],
    colorScale: { min: -10, max: 30, minColor: "#2c5282", maxColor: "#d69e2e" },
    description: "Minimum surface soil temperature forecast for today.",
  },
  seaSurfaceTemperature: {
    key: "seaSurfaceTemperature",
    label: "Sea Surface Temperature",
    unit: "°C",
    appliesTo: ["coastal", "ocean"],
    colorScale: { min: 0, max: 30, minColor: "#2c5282", maxColor: "#c53030" },
    description: "Current sea surface temperature (marine forecast model).",
  },
  waveHeight: {
    key: "waveHeight",
    label: "Wave Height",
    unit: "m",
    appliesTo: ["coastal", "ocean"],
    colorScale: { min: 0, max: 4, minColor: "#bee3f8", maxColor: "#2a4365" },
    description: "Significant wave height.",
  },
  riverDischarge: {
    key: "riverDischarge",
    label: "River Discharge (water level proxy)",
    unit: "m³/s",
    appliesTo: ["land", "coastal"],
    colorScale: { min: 0, max: 3000, minColor: "#c6f6d5", maxColor: "#22543d" },
    description: "Modeled river discharge near this location — used as a proxy for water level / flood risk.",
  },
  precipitation: {
    key: "precipitation",
    label: "Precipitation (current)",
    unit: "mm",
    appliesTo: ["land", "coastal", "ocean"],
    colorScale: { min: 0, max: 10, minColor: "#edf2f7", maxColor: "#2b6cb0" },
    description: "Precipitation in the current hour.",
  },
  windSpeed10m: {
    key: "windSpeed10m",
    label: "Wind Speed",
    unit: "km/h",
    appliesTo: ["land", "coastal", "ocean"],
    colorScale: { min: 0, max: 45, minColor: "#e6fffa", maxColor: "#234e52" },
    description: "Current wind speed at 10m above ground/sea level.",
  },
  relativeHumidity: {
    key: "relativeHumidity",
    label: "Relative Humidity",
    unit: "%",
    appliesTo: ["land", "coastal", "ocean"],
    colorScale: { min: 20, max: 100, minColor: "#fefcbf", maxColor: "#2b6cb0" },
    description: "Current relative humidity at 2m.",
  },
  uvIndex: {
    key: "uvIndex",
    label: "UV Index",
    unit: "",
    appliesTo: ["land", "coastal", "ocean"],
    colorScale: { min: 0, max: 11, minColor: "#e6fffa", maxColor: "#c53030" },
    description: "Current ultraviolet index.",
  },
  pm25: {
    key: "pm25",
    label: "Air Quality — PM2.5",
    unit: "µg/m³",
    appliesTo: ["land", "coastal"],
    colorScale: { min: 0, max: 75, minColor: "#c6f6d5", maxColor: "#742a2a" },
    description: "Current fine particulate matter (PM2.5) concentration.",
  },
};

export const METRIC_LIST: MetricDefinition[] = Object.values(METRICS);
