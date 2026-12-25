import { kmToLightSeconds } from "./scale.js";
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
  return formatKm(distanceKm);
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

const SECONDS_PER_MINUTE = 60;
const MINUTES_PER_HOUR = 60;

export function formatLightTime(distanceKm) {
  const totalSeconds = kmToLightSeconds(distanceKm);
  const roundedSeconds = Math.round(totalSeconds);
  if (roundedSeconds < SECONDS_PER_MINUTE) {
    return roundedSeconds === 1 ? "1 second" : `${roundedSeconds} seconds`;
  }
  const minutes = totalSeconds / SECONDS_PER_MINUTE;
  if (Math.round(minutes * 10) / 10 < MINUTES_PER_HOUR) return `${minutes.toFixed(1)} minutes`;
  const totalMinutes = Math.round(minutes);
  const hours = Math.floor(totalMinutes / MINUTES_PER_HOUR);
  return `${hours} h ${totalMinutes % MINUTES_PER_HOUR} min`;
}

export function formatSunlightAge(distanceKm) {
  return `Sunlight takes ${formatLightTime(distanceKm)} to get here.`;
}

export function distanceToPlanetKm(positionKm, planet) {
  return Math.max(0, planet.distanceFromSunKm - positionKm);
}

const DURATION_UNITS = [
  ["year", 31_557_600],
  ["day", 86_400],
  ["hour", 3_600],
  ["minute", 60],
  ["second", 1],
];

export function formatDuration(totalSeconds) {
  const [name, size] = DURATION_UNITS.find(([, unitSeconds]) => totalSeconds >= unitSeconds) ?? ["second", 1];
  const amount = totalSeconds / size;
  const rounded = name === "year" && amount < 10 ? Number(amount.toFixed(1)) : Math.round(amount);
  if (rounded < 1) return "under a second";
  return `${rounded} ${name}${rounded === 1 ? "" : "s"}`;
}
