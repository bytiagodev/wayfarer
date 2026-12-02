import { ASTEROID_BELT } from "./data/planets.js";

export const EVENT_LIGHT_SPEED_CROSSED = "lightSpeedCrossed";
export const EVENT_ASTEROID_BELT_ENTERED = "asteroidBeltEntered";
export const EVENT_ASTEROID_BELT_CLEARED = "asteroidBeltCleared";

export function createVoyageEventsState() {
  return {
    announcedEvents: new Set(),
  };
}

function crossedForward(previousPositionKm, currentPositionKm, edgeKm) {
  return previousPositionKm < edgeKm && currentPositionKm >= edgeKm;
}

export function detectVoyageEvents(state, previousPositionKm, currentPositionKm, lightSpeedMultiple) {
  const candidates = [];
  if (lightSpeedMultiple >= 1) candidates.push(EVENT_LIGHT_SPEED_CROSSED);
  if (crossedForward(previousPositionKm, currentPositionKm, ASTEROID_BELT.innerEdgeKm)) {
    candidates.push(EVENT_ASTEROID_BELT_ENTERED);
  }
  if (crossedForward(previousPositionKm, currentPositionKm, ASTEROID_BELT.outerEdgeKm)) {
    candidates.push(EVENT_ASTEROID_BELT_CLEARED);
  }
  const events = candidates.filter((eventId) => !state.announcedEvents.has(eventId));
  if (events.length === 0) return { state, events };
  return {
    state: { announcedEvents: new Set([...state.announcedEvents, ...events]) },
    events,
  };
}
