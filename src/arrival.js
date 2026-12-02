import { PLANETS } from "./data/planets.js";
import { departurePositionKm } from "./sun.js";
import { visualExtentRadiusPx } from "./planets.js";
import { easeLightSpeedMultiple } from "./throttle.js";
import {
  bodyDiameterPx,
  lightSpeedMultipleToKmPerSecond,
  kmPerSecondToLightSpeedMultiple,
  KM_PER_PIXEL,
  EDGE_OF_THE_MAP_KM,
} from "./scale.js";
import { SHIP_WIDTH_PX } from "./ship.js";

export const BRAKE_DURATION_SECONDS = 2.5;
export const BRAKE_MIN_DURATION_SECONDS = 0.4;
export const BRAKE_MAX_DURATION_SECONDS = 4;
export const ORBIT_MARGIN_PX = 40;

export const PHASE_CRUISING = "cruising";
export const PHASE_BRAKING = "braking";
export const PHASE_ORBITING = "orbiting";
export const PHASE_AUTOPILOT = "autopilot";

export const EDGE_STOP_ID = "edge";
export const EDGE_STOP = {
  id: EDGE_STOP_ID,
  name: "Edge of the map",
  distanceFromSunKm: EDGE_OF_THE_MAP_KM,
  isEdge: true,
};
export const STOPS = [...PLANETS, EDGE_STOP];

export const AUTOPILOT_SHORT_DISTANCE_KM = 40_000_000;
export const AUTOPILOT_LONG_DISTANCE_KM = 1_600_000_000;
export const AUTOPILOT_SHORT_DURATION_SECONDS = 4;
export const AUTOPILOT_LONG_DURATION_SECONDS = 9;

export function orbitPositionKm(stop) {
  if (stop.isEdge) return stop.distanceFromSunKm;
  const planet = stop;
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

export function easeInOutQuint(progress) {
  if (progress < 0.5) return 16 * progress ** 5;
  return 1 - (-2 * progress + 2) ** 5 / 2;
}

export function easeInOutQuintSlope(progress) {
  if (progress < 0.5) return 80 * progress ** 4;
  return 5 * (-2 * progress + 2) ** 4;
}

export function autopilotDurationSeconds(distanceKm) {
  const shortLog10 = Math.log10(AUTOPILOT_SHORT_DISTANCE_KM);
  const longLog10 = Math.log10(AUTOPILOT_LONG_DISTANCE_KM);
  const distanceLog10 = Math.log10(Math.max(distanceKm, 1));
  const mix = Math.min(1, Math.max(0, (distanceLog10 - shortLog10) / (longLog10 - shortLog10)));
  return (
    AUTOPILOT_SHORT_DURATION_SECONDS +
    (AUTOPILOT_LONG_DURATION_SECONDS - AUTOPILOT_SHORT_DURATION_SECONDS) * mix
  );
}

export function createVoyageState() {
  return {
    phase: PHASE_CRUISING,
    positionKm: departurePositionKm(),
    lightSpeedMultiple: 0,
    nextStopIndex: 0,
    brake: null,
    autopilot: null,
  };
}

export function nextStopPlanet(state) {
  return STOPS[state.nextStopIndex] ?? null;
}

export function hasReachedEdge(state) {
  return state.phase === PHASE_ORBITING && state.nextStopIndex >= STOPS.length;
}

export function canStartAutopilot(state) {
  const stop = nextStopPlanet(state);
  if (!stop) return false;
  return state.phase === PHASE_CRUISING || state.phase === PHASE_ORBITING;
}

export const PRELOAD_DISTANCE_KM = 30_000_000;

export function shouldPreloadNextStop(state) {
  const planet = nextStopPlanet(state);
  if (!planet || state.phase === PHASE_ORBITING) return false;
  if (state.phase === PHASE_BRAKING) return true;
  return orbitPositionKm(planet) - state.positionKm <= PRELOAD_DISTANCE_KM;
}

function arriveAt(state, stop) {
  return {
    state: {
      phase: PHASE_ORBITING,
      positionKm: orbitPositionKm(stop),
      lightSpeedMultiple: 0,
      nextStopIndex: state.nextStopIndex + 1,
      brake: null,
      autopilot: null,
    },
    arrivedAtPlanetId: stop.id,
  };
}

export function jumpToNextStop(state) {
  if (!canStartAutopilot(state)) return { state, arrivedAtPlanetId: null };
  return arriveAt(state, nextStopPlanet(state));
}

export function startAutopilot(state) {
  if (!canStartAutopilot(state)) return state;
  const distanceKm = orbitPositionKm(nextStopPlanet(state)) - state.positionKm;
  if (!(distanceKm > 0)) return state;
  return {
    ...state,
    phase: PHASE_AUTOPILOT,
    lightSpeedMultiple: 0,
    autopilot: {
      startKm: state.positionKm,
      distanceKm,
      durationSeconds: autopilotDurationSeconds(distanceKm),
      elapsedSeconds: 0,
    },
  };
}

export function cancelAutopilot(state) {
  if (state.phase !== PHASE_AUTOPILOT) return state;
  return { ...state, phase: PHASE_CRUISING, autopilot: null };
}

function advanceAutopilot(state, deltaSeconds) {
  const stop = nextStopPlanet(state);
  const { startKm, distanceKm, durationSeconds, elapsedSeconds } = state.autopilot;
  const nextElapsedSeconds = elapsedSeconds + deltaSeconds;
  if (nextElapsedSeconds >= durationSeconds) return arriveAt(state, stop);

  const progress = nextElapsedSeconds / durationSeconds;
  const speedKmPerSecond = (distanceKm * easeInOutQuintSlope(progress)) / durationSeconds;
  return {
    state: {
      ...state,
      positionKm: startKm + distanceKm * easeInOutQuint(progress),
      lightSpeedMultiple: kmPerSecondToLightSpeedMultiple(speedKmPerSecond),
      autopilot: { ...state.autopilot, elapsedSeconds: nextElapsedSeconds },
    },
    arrivedAtPlanetId: null,
  };
}

function advanceBraking(state, deltaSeconds) {
  const planet = STOPS[state.nextStopIndex];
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
  if (state.phase === PHASE_AUTOPILOT) return advanceAutopilot(state, deltaSeconds);
  if (hasReachedEdge(state)) return { state, arrivedAtPlanetId: null };
  if (state.phase === PHASE_ORBITING && !(targetLightSpeedMultiple > 0)) {
    return { state, arrivedAtPlanetId: null };
  }
  const cruisingState = state.phase === PHASE_ORBITING ? { ...state, phase: PHASE_CRUISING } : state;
  return advanceCruising(cruisingState, targetLightSpeedMultiple, deltaSeconds);
}
