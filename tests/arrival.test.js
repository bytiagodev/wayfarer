import { test } from "node:test";
import assert from "node:assert/strict";
import {
  advanceVoyage,
  createVoyageState,
  orbitPositionKm,
  brakeStartRemainingKm,
  nextStopPlanet,
  PHASE_BRAKING,
  PHASE_CRUISING,
  PHASE_ORBITING,
  ORBIT_MARGIN_PX,
} from "../src/arrival.js";
import { PLANETS } from "../src/data/planets.js";
import { departurePositionKm } from "../src/sun.js";
import { visualExtentRadiusPx } from "../src/planets.js";
import { bodyDiameterPx, lightSpeedMultipleToKmPerSecond, KM_PER_PIXEL } from "../src/scale.js";
import { SHIP_WIDTH_PX } from "../src/ship.js";

const FRAME_SECONDS = 0.1;
const CRUISE_STEPS_C = [0.01, 1, 10, 100, 1000];
const MAX_FRAMES = 20_000_000;

function runUntilArrival(startState, targetLightSpeedMultiple, frameSeconds = FRAME_SECONDS) {
  let state = startState;
  const frames = [];
  for (let frameIndex = 0; frameIndex < MAX_FRAMES; frameIndex += 1) {
    const previous = state;
    const result = advanceVoyage(state, targetLightSpeedMultiple, frameSeconds);
    state = result.state;
    frames.push({ previous, state, arrivedAtPlanetId: result.arrivedAtPlanetId });
    if (result.arrivedAtPlanetId) return { state, frames };
  }
  throw new Error("no arrival");
}

function settledCruiseState(targetLightSpeedMultiple, positionKm) {
  return {
    phase: PHASE_CRUISING,
    positionKm,
    lightSpeedMultiple: targetLightSpeedMultiple,
    nextStopIndex: 0,
    brake: null,
  };
}

test("voyage starts stopped at the departure position with Mercury next", () => {
  const state = createVoyageState();
  assert.equal(state.positionKm, departurePositionKm());
  assert.equal(state.lightSpeedMultiple, 0);
  assert.equal(nextStopPlanet(state).id, "mercury");
});

test("a stopped voyage does not move", () => {
  const result = advanceVoyage(createVoyageState(), 0, FRAME_SECONDS);
  assert.equal(result.state.positionKm, departurePositionKm());
  assert.equal(result.arrivedAtPlanetId, null);
});

for (const cruiseC of CRUISE_STEPS_C) {
  test(`every planet is reached in order at ${cruiseC}c with 0.1 s frames`, () => {
    let state = createVoyageState();
    const arrivals = [];
    for (let planetCount = 0; planetCount < PLANETS.length; planetCount += 1) {
      const run = runUntilArrival(state, cruiseC);
      state = run.state;
      arrivals.push(run.frames.at(-1).arrivedAtPlanetId);
      assert.equal(state.positionKm, orbitPositionKm(PLANETS[planetCount]));
      assert.equal(state.phase, PHASE_ORBITING);
      assert.equal(state.lightSpeedMultiple, 0);
    }
    assert.deepEqual(arrivals, PLANETS.map((planet) => planet.id));
  });
}

test("no frame ever passes the orbit point of the next stop at 1000c", () => {
  let state = createVoyageState();
  for (const planet of PLANETS) {
    const orbitKm = orbitPositionKm(planet);
    const run = runUntilArrival(state, 1000);
    for (const frame of run.frames) assert.ok(frame.state.positionKm <= orbitKm);
    state = run.state;
  }
});

test("a settled 1000c frame that would jump a whole gap still brakes at the orbit point", () => {
  const jupiter = PLANETS.find((planet) => planet.id === "jupiter");
  const startKm = orbitPositionKm(PLANETS.find((planet) => planet.id === "mars"));
  const state = { ...settledCruiseState(1000, startKm), nextStopIndex: 4 };
  const run = runUntilArrival(state, 1000);
  assert.equal(run.state.positionKm, orbitPositionKm(jupiter));
  assert.equal(run.frames.at(-1).arrivedAtPlanetId, "jupiter");
});

test("speed is continuous when braking begins", () => {
  for (const cruiseC of CRUISE_STEPS_C) {
    const startKm = orbitPositionKm(PLANETS[3]);
    const state = { ...settledCruiseState(cruiseC, startKm), nextStopIndex: 4 };
    const run = runUntilArrival(state, cruiseC);
    const brakeFrameIndex = run.frames.findIndex((frame) => frame.state.phase === PHASE_BRAKING);
    const brakeFrame = run.frames[brakeFrameIndex];
    const cruiseSpeedKmPerSecond = lightSpeedMultipleToKmPerSecond(cruiseC);
    assert.ok(Math.abs(brakeFrame.state.brake.initialSpeedKmPerSecond - cruiseSpeedKmPerSecond) < 1e-6 * cruiseSpeedKmPerSecond);
    const brakeSpeedKmPerSecond = lightSpeedMultipleToKmPerSecond(brakeFrame.state.lightSpeedMultiple);
    assert.ok(brakeSpeedKmPerSecond <= cruiseSpeedKmPerSecond);
    assert.ok(brakeSpeedKmPerSecond >= cruiseSpeedKmPerSecond * 0.85);
  }
});

test("braking starts at the look-ahead distance for a settled speed", () => {
  const cruiseC = 10;
  const startKm = orbitPositionKm(PLANETS[0]);
  const state = { ...settledCruiseState(cruiseC, startKm), nextStopIndex: 1 };
  const run = runUntilArrival(state, cruiseC);
  const brakeFrame = run.frames.find((frame) => frame.state.phase === PHASE_BRAKING);
  const speedKmPerSecond = lightSpeedMultipleToKmPerSecond(cruiseC);
  const remainingAtBrakeKm = orbitPositionKm(PLANETS[1]) - brakeFrame.state.brake.startKm;
  assert.ok(remainingAtBrakeKm <= brakeStartRemainingKm(speedKmPerSecond) + speedKmPerSecond * FRAME_SECONDS);
  assert.ok(remainingAtBrakeKm >= brakeStartRemainingKm(speedKmPerSecond) - 1e-3);
});

test("speed never increases while braking and ends at exactly zero", () => {
  for (const cruiseC of CRUISE_STEPS_C) {
    const startKm = orbitPositionKm(PLANETS[3]);
    const state = { ...settledCruiseState(cruiseC, startKm), nextStopIndex: 4 };
    const run = runUntilArrival(state, cruiseC);
    const brakingFrames = run.frames.filter((frame) => frame.state.phase === PHASE_BRAKING);
    for (let index = 1; index < brakingFrames.length; index += 1) {
      assert.ok(brakingFrames[index].state.lightSpeedMultiple <= brakingFrames[index - 1].state.lightSpeedMultiple);
    }
    assert.equal(run.state.lightSpeedMultiple, 0);
  }
});

test("braking ignores the throttle target", () => {
  const startKm = orbitPositionKm(PLANETS[0]);
  const state = { ...settledCruiseState(10, startKm), nextStopIndex: 1 };
  const braking = runUntilArrival(state, 10).frames.find((frame) => frame.state.phase === PHASE_BRAKING);
  const throttledUp = advanceVoyage(braking.state, 1000, FRAME_SECONDS);
  const throttledDown = advanceVoyage(braking.state, 0, FRAME_SECONDS);
  assert.deepEqual(throttledUp, throttledDown);
});

test("a visited planet does not retrigger after departure", () => {
  let state = createVoyageState();
  const first = runUntilArrival(state, 10);
  state = first.state;
  assert.equal(first.frames.at(-1).arrivedAtPlanetId, "mercury");
  for (let frameIndex = 0; frameIndex < 20; frameIndex += 1) {
    const result = advanceVoyage(state, 0.01, FRAME_SECONDS);
    state = result.state;
    assert.equal(result.arrivedAtPlanetId, null);
  }
  assert.equal(state.phase, PHASE_CRUISING);
  assert.ok(state.positionKm > orbitPositionKm(PLANETS[0]));
  assert.equal(nextStopPlanet(state).id, "venus");
});

test("departure from orbit works and arrives at the following planet", () => {
  const first = runUntilArrival(createVoyageState(), 10);
  assert.equal(first.state.phase, PHASE_ORBITING);
  const held = advanceVoyage(first.state, 0, FRAME_SECONDS);
  assert.equal(held.state.positionKm, first.state.positionKm);
  const second = runUntilArrival(first.state, 10);
  assert.equal(second.frames.at(-1).arrivedAtPlanetId, "venus");
  assert.equal(second.state.positionKm, orbitPositionKm(PLANETS[1]));
});

test("the orbit point keeps the ship clear of the planet's visual extent", () => {
  for (const planet of PLANETS) {
    const radiusPx = bodyDiameterPx(planet.diameterKm) / 2;
    const extentPx = visualExtentRadiusPx(planet.id, radiusPx);
    const shipNoseToPlanetCenterPx = (planet.distanceFromSunKm - orbitPositionKm(planet)) / KM_PER_PIXEL - SHIP_WIDTH_PX / 2;
    assert.ok(Math.abs(shipNoseToPlanetCenterPx - (extentPx + ORBIT_MARGIN_PX)) < 1e-6);
    assert.ok(shipNoseToPlanetCenterPx - extentPx >= ORBIT_MARGIN_PX - 1e-6);
  }
});

test("after Neptune cruising continues freely", () => {
  const neptune = PLANETS.at(-1);
  const state = {
    phase: PHASE_ORBITING,
    positionKm: orbitPositionKm(neptune),
    lightSpeedMultiple: 0,
    nextStopIndex: PLANETS.length,
    brake: null,
  };
  let next = state;
  for (let frameIndex = 0; frameIndex < 100; frameIndex += 1) {
    const result = advanceVoyage(next, 1000, FRAME_SECONDS);
    assert.equal(result.arrivedAtPlanetId, null);
    next = result.state;
  }
  assert.ok(next.positionKm > orbitPositionKm(neptune));
  assert.equal(next.phase, PHASE_CRUISING);
});
