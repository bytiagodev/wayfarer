import { PLANETS } from "./data/planets.js";

export const KM_PER_AU = 149_597_870.7;
export const SPEED_OF_LIGHT_KM_PER_SECOND = 299_792.458;
export const EARTH_DIAMETER_KM = PLANETS.find((planet) => planet.id === "earth").diameterKm;
export const EARTH_DIAMETER_PX = 24;

export function kmToAu(distanceKm) {
  return distanceKm / KM_PER_AU;
}

export function auToKm(distanceAu) {
  return distanceAu * KM_PER_AU;
}

export function kmToLightSeconds(distanceKm) {
  return distanceKm / SPEED_OF_LIGHT_KM_PER_SECOND;
}

export function kmPerSecondToLightSpeedMultiple(speedKmPerSecond) {
  return speedKmPerSecond / SPEED_OF_LIGHT_KM_PER_SECOND;
}

export function lightSpeedMultipleToKmPerSecond(lightSpeedMultiple) {
  return lightSpeedMultiple * SPEED_OF_LIGHT_KM_PER_SECOND;
}

export function bodyDiameterPx(diameterKm) {
  return (diameterKm / EARTH_DIAMETER_KM) * EARTH_DIAMETER_PX;
}

export const KM_PER_PIXEL = 35_000;

const NEPTUNE_ID = "neptune";
const EDGE_PADDING_RATIO = 1.03;
const NEPTUNE_DISTANCE_KM = PLANETS.find((planet) => planet.id === NEPTUNE_ID).distanceFromSunKm;
export const EDGE_OF_THE_MAP_KM = NEPTUNE_DISTANCE_KM * EDGE_PADDING_RATIO;
