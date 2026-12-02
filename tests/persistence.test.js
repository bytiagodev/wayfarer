import { test } from "node:test";
import assert from "node:assert/strict";
import {
  serializeVoyage,
  parseVoyage,
  restoredVoyageState,
  readStoredVoyage,
  sessionStorageOrNull,
  writeStoredVoyage,
  clearStoredVoyage,
  STORAGE_KEY,
} from "../src/persistence.js";
import {
  createVoyageState,
  orbitPositionKm,
  STOPS,
  PHASE_ORBITING,
  PHASE_CRUISING,
  PHASE_BRAKING,
  PHASE_AUTOPILOT,
} from "../src/arrival.js";
import { EDGE_OF_THE_MAP_KM } from "../src/scale.js";

const mars = STOPS.find((stop) => stop.id === "mars");
const marsIndex = STOPS.indexOf(mars);

function orbitingVoyage(stopIndex) {
  const stop = STOPS[stopIndex];
  return {
    ...createVoyageState(),
    phase: PHASE_ORBITING,
    positionKm: orbitPositionKm(stop),
    nextStopIndex: stopIndex + 1,
  };
}

function memoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => map.set(key, String(value)),
    removeItem: (key) => map.delete(key),
  };
}

test("a pristine voyage is not persisted", () => {
  assert.equal(serializeVoyage({ voyage: createVoyageState(), openCardId: null, onboardingDismissed: false }), null);
});

test("dismissed onboarding at departure is persisted", () => {
  const raw = serializeVoyage({ voyage: createVoyageState(), openCardId: null, onboardingDismissed: true });
  assert.equal(parseVoyage(raw).onboardingDismissed, true);
});

test("orbiting round trips with the open card", () => {
  const voyage = orbitingVoyage(marsIndex);
  const raw = serializeVoyage({ voyage, openCardId: "mars", onboardingDismissed: true });
  assert.deepEqual(parseVoyage(raw), {
    phase: PHASE_ORBITING,
    positionKm: voyage.positionKm,
    nextStopIndex: marsIndex + 1,
    openCardId: "mars",
    onboardingDismissed: true,
  });
});

test("orbiting with the card closed restores without a card", () => {
  const raw = serializeVoyage({ voyage: orbitingVoyage(marsIndex), openCardId: null, onboardingDismissed: true });
  assert.equal(parseVoyage(raw).openCardId, null);
});

test("edge restores as orbiting with the edge card", () => {
  const edgeIndex = STOPS.length - 1;
  const raw = serializeVoyage({ voyage: orbitingVoyage(edgeIndex), openCardId: "edge", onboardingDismissed: true });
  const parsed = parseVoyage(raw);
  assert.equal(parsed.nextStopIndex, STOPS.length);
  assert.equal(parsed.openCardId, "edge");
  assert.equal(parsed.positionKm, EDGE_OF_THE_MAP_KM);
});

test("braking and autopilot are saved as stopped cruising", () => {
  for (const phase of [PHASE_BRAKING, PHASE_AUTOPILOT]) {
    const voyage = { ...createVoyageState(), phase, positionKm: 100_000_000, nextStopIndex: 2 };
    const parsed = parseVoyage(serializeVoyage({ voyage, openCardId: "earth", onboardingDismissed: true }));
    assert.equal(parsed.phase, PHASE_CRUISING);
    assert.equal(parsed.openCardId, null);
    assert.equal(parsed.positionKm, 100_000_000);
  }
});

test("restored state is stopped with no brake or autopilot", () => {
  const parsed = parseVoyage(serializeVoyage({ voyage: orbitingVoyage(2), openCardId: null, onboardingDismissed: true }));
  const state = restoredVoyageState(parsed);
  assert.equal(state.lightSpeedMultiple, 0);
  assert.equal(state.brake, null);
  assert.equal(state.autopilot, null);
  assert.equal(state.phase, PHASE_ORBITING);
});

test("a card id that does not match the orbited stop is dropped", () => {
  const raw = serializeVoyage({ voyage: orbitingVoyage(marsIndex), openCardId: "venus", onboardingDismissed: true });
  assert.equal(parseVoyage(raw).openCardId, null);
});

test("malformed input is ignored", () => {
  for (const raw of [null, undefined, "", "not json", "[]", "null", "42", "{}", 7, {}]) {
    assert.equal(parseVoyage(raw), null);
  }
});

test("out of range or wrongly typed fields are ignored", () => {
  const good = { version: 1, phase: "cruising", positionKm: 200_000_000, nextStopIndex: 2, openCardId: null, onboardingDismissed: true };
  assert.notEqual(parseVoyage(JSON.stringify(good)), null);
  const bad = [
    { version: 2 },
    { phase: "braking" },
    { phase: "autopilot" },
    { phase: "flying" },
    { positionKm: -5 },
    { positionKm: 0 },
    { positionKm: EDGE_OF_THE_MAP_KM * 2 },
    { positionKm: "200" },
    { positionKm: null },
    { nextStopIndex: -1 },
    { nextStopIndex: 1.5 },
    { nextStopIndex: STOPS.length + 1 },
    { nextStopIndex: "2" },
    { nextStopIndex: STOPS.length },
    { phase: "orbiting", nextStopIndex: 0 },
  ];
  for (const patch of bad) {
    assert.equal(parseVoyage(JSON.stringify({ ...good, ...patch })), null, JSON.stringify(patch));
  }
});

test("cruising position past the next stop is clamped to it", () => {
  const raw = JSON.stringify({
    version: 1, phase: "cruising", positionKm: 4_000_000_000, nextStopIndex: 1, openCardId: null, onboardingDismissed: true,
  });
  assert.equal(parseVoyage(raw).positionKm, orbitPositionKm(STOPS[1]));
});

test("non boolean onboarding flag is treated as not dismissed", () => {
  const raw = JSON.stringify({
    version: 1, phase: "cruising", positionKm: 200_000_000, nextStopIndex: 2, openCardId: null, onboardingDismissed: "yes",
  });
  assert.equal(parseVoyage(raw).onboardingDismissed, false);
});

test("storage helpers write, read, and clear", () => {
  const storage = memoryStorage();
  const snapshot = { voyage: orbitingVoyage(marsIndex), openCardId: "mars", onboardingDismissed: true };
  writeStoredVoyage(storage, snapshot);
  assert.equal(readStoredVoyage(storage).openCardId, "mars");
  clearStoredVoyage(storage);
  assert.equal(storage.getItem(STORAGE_KEY), null);
  assert.equal(readStoredVoyage(storage), null);
});

test("writing a pristine voyage removes any stored state", () => {
  const storage = memoryStorage();
  writeStoredVoyage(storage, { voyage: orbitingVoyage(marsIndex), openCardId: null, onboardingDismissed: true });
  writeStoredVoyage(storage, { voyage: createVoyageState(), openCardId: null, onboardingDismissed: false });
  assert.equal(storage.getItem(STORAGE_KEY), null);
});

test("storage helpers survive a throwing storage", () => {
  const throwing = {
    getItem() { throw new Error("blocked"); },
    setItem() { throw new Error("blocked"); },
    removeItem() { throw new Error("blocked"); },
  };
  assert.equal(readStoredVoyage(throwing), null);
  assert.doesNotThrow(() => writeStoredVoyage(throwing, { voyage: orbitingVoyage(2), openCardId: null, onboardingDismissed: true }));
  assert.doesNotThrow(() => clearStoredVoyage(throwing));
});

test("a missing or blocked storage object is tolerated", () => {
  assert.equal(readStoredVoyage(null), null);
  assert.doesNotThrow(() => writeStoredVoyage(null, { voyage: orbitingVoyage(2), openCardId: null, onboardingDismissed: true }));
  assert.doesNotThrow(() => clearStoredVoyage(null));
  const blockedWindow = Object.defineProperty({}, "sessionStorage", { get() { throw new Error("denied"); } });
  assert.equal(sessionStorageOrNull(blockedWindow), null);
  const storage = memoryStorage();
  assert.equal(sessionStorageOrNull({ sessionStorage: storage }), storage);
});
