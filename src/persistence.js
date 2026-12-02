import { STOPS, PHASE_CRUISING, PHASE_ORBITING, orbitPositionKm } from "./arrival.js";
import { departurePositionKm } from "./sun.js";
import { EDGE_OF_THE_MAP_KM } from "./scale.js";

export const STORAGE_KEY = "wayfarer.voyage";
export const STORAGE_VERSION = 1;

function isPristine(snapshot) {
  return (
    snapshot.phase === PHASE_CRUISING &&
    snapshot.nextStopIndex === 0 &&
    snapshot.positionKm <= departurePositionKm() &&
    !snapshot.onboardingDismissed
  );
}

export function serializeVoyage({ voyage, openCardId, onboardingDismissed }) {
  const settled = voyage.phase === PHASE_ORBITING;
  const snapshot = {
    phase: settled ? PHASE_ORBITING : PHASE_CRUISING,
    positionKm: voyage.positionKm,
    nextStopIndex: voyage.nextStopIndex,
    openCardId: settled ? (openCardId ?? null) : null,
    onboardingDismissed: onboardingDismissed === true,
  };
  if (isPristine(snapshot)) return null;
  return JSON.stringify({ version: STORAGE_VERSION, ...snapshot });
}

function isValidPhase(phase) {
  return phase === PHASE_CRUISING || phase === PHASE_ORBITING;
}

export function parseVoyage(raw) {
  if (typeof raw !== "string") return null;
  let data;
  try {
    data = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!data || typeof data !== "object" || data.version !== STORAGE_VERSION) return null;

  const { phase, positionKm, nextStopIndex, openCardId, onboardingDismissed } = data;
  if (!isValidPhase(phase)) return null;
  if (!Number.isInteger(nextStopIndex) || nextStopIndex < 0 || nextStopIndex > STOPS.length) return null;
  if (typeof positionKm !== "number" || !Number.isFinite(positionKm)) return null;
  if (positionKm < departurePositionKm() || positionKm > EDGE_OF_THE_MAP_KM) return null;

  let restoredPositionKm = positionKm;
  let restoredCardId = null;
  if (phase === PHASE_ORBITING) {
    if (nextStopIndex < 1) return null;
    const orbitedStop = STOPS[nextStopIndex - 1];
    restoredPositionKm = orbitPositionKm(orbitedStop);
    restoredCardId = openCardId === orbitedStop.id ? orbitedStop.id : null;
  } else if (nextStopIndex < STOPS.length) {
    restoredPositionKm = Math.min(positionKm, orbitPositionKm(STOPS[nextStopIndex]));
  } else {
    return null;
  }

  return {
    phase,
    positionKm: restoredPositionKm,
    nextStopIndex,
    openCardId: restoredCardId,
    onboardingDismissed: onboardingDismissed === true,
  };
}

export function restoredVoyageState(parsed) {
  return {
    phase: parsed.phase,
    positionKm: parsed.positionKm,
    lightSpeedMultiple: 0,
    nextStopIndex: parsed.nextStopIndex,
    brake: null,
    autopilot: null,
  };
}

export function sessionStorageOrNull(windowObject) {
  try {
    return windowObject.sessionStorage ?? null;
  } catch {
    return null;
  }
}

export function readStoredVoyage(storage) {
  if (!storage) return null;
  try {
    return parseVoyage(storage.getItem(STORAGE_KEY));
  } catch {
    return null;
  }
}

export function writeStoredVoyage(storage, snapshot) {
  if (!storage) return;
  try {
    const serialized = serializeVoyage(snapshot);
    if (serialized === null) storage.removeItem(STORAGE_KEY);
    else storage.setItem(STORAGE_KEY, serialized);
  } catch {
    return;
  }
}

export function clearStoredVoyage(storage) {
  if (!storage) return;
  try {
    storage.removeItem(STORAGE_KEY);
  } catch {
    return;
  }
}
