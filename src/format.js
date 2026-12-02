import { kmToAu } from "./scale.js";
import { MOON_COUNT_DATE } from "./data/planets.js";

const DAYS_PER_EARTH_YEAR = 365.25;
const HOURS_PER_EARTH_DAY = 24;
const SOLAR_DAY_HOURS_LIMIT = 100;
const YEAR_DAYS_LIMIT = 1000;

const integerFormatter = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

export function formatKm(distanceKm) {
  return `${integerFormatter.format(distanceKm)} km`;
}

export function formatDistanceFromSun(distanceKm) {
  return `${formatKm(distanceKm)} · ${kmToAu(distanceKm).toFixed(3)} AU`;
}

export function formatDiameter(diameterKm) {
  return formatKm(diameterKm);
}

export function formatSolarDay(solarDayHours) {
  if (solarDayHours < SOLAR_DAY_HOURS_LIMIT) return `${solarDayHours.toFixed(1)} hours`;
  return `${(solarDayHours / HOURS_PER_EARTH_DAY).toFixed(1)} Earth days`;
}

export function formatYear(orbitalPeriodDays) {
  if (orbitalPeriodDays < YEAR_DAYS_LIMIT) return `${orbitalPeriodDays.toFixed(1)} days`;
  return `${(orbitalPeriodDays / DAYS_PER_EARTH_YEAR).toFixed(2)} Earth years`;
}

export function formatTemperature(meanTemperatureCelsius, temperatureNote) {
  const value = `${meanTemperatureCelsius} °C`;
  return temperatureNote ? `${value} (${temperatureNote})` : value;
}

export function formatMoons(moonCount) {
  if (moonCount === 0) return "None";
  if (moonCount === 1) return "1";
  return `${moonCount} (as of ${MOON_COUNT_DATE})`;
}
