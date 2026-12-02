import { PLANETS } from "./data/planets.js";
import { departurePositionKm } from "./sun.js";
import { visualExtentRadiusPx } from "./planets.js";
import { easeLightSpeedMultiple } from "./throttle.js";
import {
  bodyDiameterPx,
  lightSpeedMultipleToKmPerSecond,
  kmPerSecondToLightSpeedMultiple,
  KM_PER_PIXEL,
} from "./scale.js";
import { SHIP_WIDTH_PX } from "./ship.js";

export const BRAKE_DURATION_SECONDS = 2.5;
export const BRAKE_MIN_DURATION_SECONDS = 0.4;
export const BRAKE_MAX_DURATION_SECONDS = 4;
export const ORBIT_MARGIN_PX = 40;

export const PHASE_CRUISING = "cruising";
export const PHASE_BRAKING = "braking";
export const PHASE_ORBITING = "orbiting";

export function orbitPositionKm(planet) {
  const radiusPx = bodyDiameterPx(planet.diameterKm) / 2;
  const standOffPx = visualExtentRadiusPx(planet.id, radiusPx) + ORBIT_MARGIN_PX + SHIP_WIDTH_PX / 2;
  return planet.distanceFromSunKm - standOffPx * KM_PER_PIXEL;
}

export function easeOutCubic(progress) {
  const remaining = 1 - progress;
  return 1 - remaining * remaining * remaining;
}

export function easeOutCubicSlope(progress) {
  const remaining = 1 - progress;
  return 3 * remaining * remaining;
}

export function brakeStartRemainingKm(speedKmPerSecond) {
  return (speedKmPerSecond * BRAKE_DURATION_SECONDS) / 3;
}

export function brakeDurationSeconds(remainingKm, speedKmPerSecond) {
  const matchingDuration = (3 * remainingKm) / speedKmPerSecond;
  return Math.min(BRAKE_MAX_DURATION_SECONDS, Math.max(BRAKE_MIN_DURATION_SECONDS, matchingDuration));
}

export function createVoyageState() {
  return {
    phase: PHASE_CRUISING,
    positionKm: departurePositionKm(),
    lightSpeedMultiple: 0,
    nextStopIndex: 0,
    brake: null,
  };
}

export function nextStopPlanet(state) {
  return PLANETS[state.nextStopIndex] ?? null;
}

export const PRELOAD_DISTANCE_KM = 30_000_000;

export function shouldPreloadNextStop(state) {
  const planet = nextStopPlanet(state);
  if (!planet || state.phase === PHASE_ORBITING) return false;
  if (state.phase === PHASE_BRAKING) return true;
  return orbitPositionKm(planet) - state.positionKm <= PRELOAD_DISTANCE_KM;
}

function arriveAt(state, planet) {
  return {
    state: {
      phase: PHASE_ORBITING,
      positionKm: orbitPositionKm(planet),
      lightSpeedMultiple: 0,
      nextStopIndex: state.nextStopIndex + 1,
      brake: null,
    },
    arrivedAtPlanetId: planet.id,
  };
}

function advanceBraking(state, deltaSeconds) {
  const planet = PLANETS[state.nextStopIndex];
  const { startKm, distanceKm, durationSeconds, elapsedSeconds } = state.brake;
  const nextElapsedSeconds = elapsedSeconds + deltaSeconds;
  if (nextElapsedSeconds >= durationSeconds) return arriveAt(state, planet);

  const progress = nextElapsedSeconds / durationSeconds;
  const speedKmPerSecond = (distanceKm * easeOutCubicSlope(progress)) / durationSeconds;
  return {
    state: {
      ...state,
      positionKm: startKm + distanceKm * easeOutCubic(progress),
      lightSpeedMultiple: kmPerSecondToLightSpeedMultiple(speedKmPerSecond),
      brake: { ...state.brake, elapsedSeconds: nextElapsedSeconds },
    },
    arrivedAtPlanetId: null,
  };
}

function beginBraking(state, speedKmPerSecond, remainingKm) {
  return {
    ...state,
    phase: PHASE_BRAKING,
    lightSpeedMultiple: kmPerSecondToLightSpeedMultiple(speedKmPerSecond),
    brake: {
      startKm: state.positionKm,
      distanceKm: remainingKm,
      durationSeconds: brakeDurationSeconds(remainingKm, speedKmPerSecond),
      elapsedSeconds: 0,
    },
  };
}

function advanceCruising(state, targetLightSpeedMultiple, deltaSeconds) {
  const lightSpeedMultiple = easeLightSpeedMultiple(
    state.lightSpeedMultiple,
    targetLightSpeedMultiple,
    deltaSeconds,
  );
  const speedKmPerSecond = lightSpeedMultipleToKmPerSecond(lightSpeedMultiple);
  const travelKm = speedKmPerSecond * deltaSeconds;
  const planet = nextStopPlanet(state);

  if (planet) {
    const remainingKm = orbitPositionKm(planet) - state.positionKm;
    if (remainingKm <= 0) return arriveAt(state, planet);
    if (speedKmPerSecond > 0 && travelKm >= remainingKm - brakeStartRemainingKm(speedKmPerSecond)) {
      const braking = beginBraking(state, speedKmPerSecond, remainingKm);
      return advanceBraking(braking, deltaSeconds);
    }
  }

  return {
    state: { ...state, positionKm: state.positionKm + travelKm, lightSpeedMultiple },
    arrivedAtPlanetId: null,
  };
}

export function advanceVoyage(state, targetLightSpeedMultiple, deltaSeconds) {
  if (state.phase === PHASE_BRAKING) return advanceBraking(state, deltaSeconds);
  if (state.phase === PHASE_ORBITING && !(targetLightSpeedMultiple > 0)) {
    return { state, arrivedAtPlanetId: null };
  }
  const cruisingState = state.phase === PHASE_ORBITING ? { ...state, phase: PHASE_CRUISING } : state;
  return advanceCruising(cruisingState, targetLightSpeedMultiple, deltaSeconds);
}
