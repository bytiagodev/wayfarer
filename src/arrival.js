import { PLANETS } from "./data/planets.js";
import { departurePositionKm } from "./sun.js";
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
  const radiusPx = bodyDiameterPx(stop.diameterKm) / 2;
  const standOffPx = radiusPx + ORBIT_MARGIN_PX + SHIP_WIDTH_PX / 2;
  return stop.distanceFromSunKm - standOffPx * KM_PER_PIXEL;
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

// Starts at the speed the ship already has and ends at rest. startSlope is that
// speed as a share of the average speed; above 2 the ship would have to back up.
export const AUTOPILOT_MAX_START_SLOPE = 2;

export function autopilotProgress(t, startSlope = 0) {
  return t ** 3 * (10 - 15 * t + 6 * t * t) + startSlope * t * (1 - 6 * t ** 2 + 8 * t ** 3 - 3 * t ** 4);
}

export function autopilotSlope(t, startSlope = 0) {
  return (1 - t) ** 2 * (30 * t * t + startSlope * (1 + 2 * t - 15 * t * t));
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

export function nextStop(state) {
  return STOPS[state.nextStopIndex] ?? null;
}

export function hasReachedEdge(state) {
  return state.phase === PHASE_ORBITING && state.nextStopIndex >= STOPS.length;
}

export function canStartAutopilot(state) {
  const stop = nextStop(state);
  if (!stop) return false;
  return state.phase === PHASE_CRUISING || state.phase === PHASE_ORBITING;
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
    arrivedAtStopId: stop.id,
  };
}

export function jumpToNextStop(state) {
  if (!canStartAutopilot(state)) return { state, arrivedAtStopId: null };
  return arriveAt(state, nextStop(state));
}

export function startAutopilot(state) {
  if (!canStartAutopilot(state)) return state;
  const distanceKm = orbitPositionKm(nextStop(state)) - state.positionKm;
  if (!(distanceKm > 0)) return state;
  const speedKmPerSecond = lightSpeedMultipleToKmPerSecond(state.lightSpeedMultiple);
  const durationSeconds = Math.min(
    autopilotDurationSeconds(distanceKm),
    (AUTOPILOT_MAX_START_SLOPE * distanceKm) / speedKmPerSecond,
  );
  return {
    ...state,
    phase: PHASE_AUTOPILOT,
    autopilot: {
      startKm: state.positionKm,
      distanceKm,
      durationSeconds,
      startSlope: (speedKmPerSecond * durationSeconds) / distanceKm,
      elapsedSeconds: 0,
    },
  };
}

export function cancelAutopilot(state) {
  if (state.phase !== PHASE_AUTOPILOT) return state;
  return { ...state, phase: PHASE_CRUISING, autopilot: null };
}

function advanceAutopilot(state, deltaSeconds) {
  const stop = nextStop(state);
  const { startKm, distanceKm, durationSeconds, startSlope, elapsedSeconds } = state.autopilot;
  const nextElapsedSeconds = elapsedSeconds + deltaSeconds;
  if (nextElapsedSeconds >= durationSeconds) return arriveAt(state, stop);

  const progress = nextElapsedSeconds / durationSeconds;
  const speedKmPerSecond = (distanceKm * autopilotSlope(progress, startSlope)) / durationSeconds;
  return {
    state: {
      ...state,
      positionKm: startKm + distanceKm * autopilotProgress(progress, startSlope),
      lightSpeedMultiple: kmPerSecondToLightSpeedMultiple(speedKmPerSecond),
      autopilot: { ...state.autopilot, elapsedSeconds: nextElapsedSeconds },
    },
    arrivedAtStopId: null,
  };
}

function advanceBraking(state, deltaSeconds) {
  const stop = STOPS[state.nextStopIndex];
  const { startKm, distanceKm, durationSeconds, elapsedSeconds } = state.brake;
  const nextElapsedSeconds = elapsedSeconds + deltaSeconds;
  if (nextElapsedSeconds >= durationSeconds) return arriveAt(state, stop);

  const progress = nextElapsedSeconds / durationSeconds;
  const speedKmPerSecond = (distanceKm * easeOutCubicSlope(progress)) / durationSeconds;
  return {
    state: {
      ...state,
      positionKm: startKm + distanceKm * easeOutCubic(progress),
      lightSpeedMultiple: kmPerSecondToLightSpeedMultiple(speedKmPerSecond),
      brake: { ...state.brake, elapsedSeconds: nextElapsedSeconds },
    },
    arrivedAtStopId: null,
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
  const stop = nextStop(state);

  if (stop) {
    const remainingKm = orbitPositionKm(stop) - state.positionKm;
    if (remainingKm <= 0) return arriveAt(state, stop);
    if (speedKmPerSecond > 0 && travelKm >= remainingKm - brakeStartRemainingKm(speedKmPerSecond)) {
      const braking = beginBraking(state, speedKmPerSecond, remainingKm);
      return advanceBraking(braking, deltaSeconds);
    }
  }

  return {
    state: { ...state, positionKm: state.positionKm + travelKm, lightSpeedMultiple },
    arrivedAtStopId: null,
  };
}

export function advanceVoyage(state, targetLightSpeedMultiple, deltaSeconds) {
  if (state.phase === PHASE_BRAKING) return advanceBraking(state, deltaSeconds);
  if (state.phase === PHASE_AUTOPILOT) return advanceAutopilot(state, deltaSeconds);
  if (hasReachedEdge(state)) return { state, arrivedAtStopId: null };
  if (state.phase === PHASE_ORBITING && !(targetLightSpeedMultiple > 0)) {
    return { state, arrivedAtStopId: null };
  }
  const cruisingState = state.phase === PHASE_ORBITING ? { ...state, phase: PHASE_CRUISING } : state;
  return advanceCruising(cruisingState, targetLightSpeedMultiple, deltaSeconds);
}
