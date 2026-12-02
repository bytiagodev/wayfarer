import { kmToAu, kmToLightSeconds, SPEED_OF_LIGHT_KM_PER_SECOND } from "./scale.js";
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

const SECONDS_PER_MINUTE = 60;
const MINUTES_PER_HOUR = 60;
const SPEED_KM_PER_SECOND_DECIMAL_LIMIT = 10;
const SPEED_SIGNIFICANT_DIGITS_BELOW_ONE = 2;

export const EDGE_OF_THE_MAP_LABEL = "Edge of the map";
export const STOPPED_LABEL = "Stopped";

function trimTrailingZeros(numberText) {
  if (!numberText.includes(".")) return numberText;
  return numberText.replace(/0+$/, "").replace(/\.$/, "");
}

function formatLightSpeedMultiple(lightSpeedMultiple) {
  if (lightSpeedMultiple >= 100) return integerFormatter.format(lightSpeedMultiple);
  if (lightSpeedMultiple >= 10) return trimTrailingZeros(lightSpeedMultiple.toFixed(1));
  if (lightSpeedMultiple >= 1) return trimTrailingZeros(lightSpeedMultiple.toFixed(2));
  const leadingZeroDecimals = -Math.floor(Math.log10(lightSpeedMultiple));
  const decimals = leadingZeroDecimals + SPEED_SIGNIFICANT_DIGITS_BELOW_ONE - 1;
  return trimTrailingZeros(lightSpeedMultiple.toFixed(decimals));
}

function formatSpeedKmPerSecond(speedKmPerSecond) {
  if (speedKmPerSecond < SPEED_KM_PER_SECOND_DECIMAL_LIMIT) {
    return trimTrailingZeros(speedKmPerSecond.toFixed(1));
  }
  return integerFormatter.format(speedKmPerSecond);
}

export function formatSpeed(lightSpeedMultiple) {
  if (!(lightSpeedMultiple > 0)) return STOPPED_LABEL;
  const speedKmPerSecond = lightSpeedMultiple * SPEED_OF_LIGHT_KM_PER_SECOND;
  return `${formatLightSpeedMultiple(lightSpeedMultiple)}c · ${formatSpeedKmPerSecond(speedKmPerSecond)} km/s`;
}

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
  return `Sunlight here is ${formatLightTime(distanceKm)} old`;
}

export function distanceToPlanetKm(positionKm, planet) {
  return Math.max(0, planet.distanceFromSunKm - positionKm);
}

export function formatNextStop(planet, positionKm) {
  if (!planet) return EDGE_OF_THE_MAP_LABEL;
  return `${planet.name} · ${formatKm(distanceToPlanetKm(positionKm, planet))}`;
}
