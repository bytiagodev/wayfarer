import { test } from "node:test";
import assert from "node:assert/strict";
import {
  advanceVoyage,
  createVoyageState,
  startAutopilot,
  cancelAutopilot,
  jumpToNextStop,
  canStartAutopilot,
  hasReachedEdge,
  nextStop,
  orbitPositionKm,
  autopilotDurationSeconds,
  autopilotProgress,
  autopilotSlope,
  AUTOPILOT_MAX_START_SLOPE,
  EDGE_STOP,
  STOPS,
  PHASE_AUTOPILOT,
  PHASE_BRAKING,
  PHASE_CRUISING,
  PHASE_ORBITING,
  AUTOPILOT_SHORT_DURATION_SECONDS,
  AUTOPILOT_LONG_DURATION_SECONDS,
} from "../src/arrival.js";
import { PLANETS } from "../src/data/planets.js";
import { EDGE_OF_THE_MAP_KM, lightSpeedMultipleToKmPerSecond } from "../src/scale.js";
import { RIBBON_END_KM } from "../src/ribbon.js";
import { nearestStepIndex, THROTTLE_STEPS_C } from "../src/throttle.js";

const FRAME_SECONDS = 1 / 30;
const MAX_FRAMES = 100_000;

function runAutopilot(startState) {
  let state = startAutopilot(startState);
  assert.equal(state.phase, PHASE_AUTOPILOT);
  const speeds = [];
  for (let frameIndex = 0; frameIndex < MAX_FRAMES; frameIndex += 1) {
    const result = advanceVoyage(state, 0, FRAME_SECONDS);
    state = result.state;
    if (result.arrivedAtStopId) return { state, arrivedId: result.arrivedAtStopId, speeds, frames: frameIndex + 1 };
    speeds.push(state.lightSpeedMultiple);
  }
  throw new Error("autopilot never arrived");
}

test("the edge stop is the ribbon end and comes after Neptune", () => {
  assert.equal(RIBBON_END_KM, EDGE_OF_THE_MAP_KM);
  assert.equal(EDGE_STOP.distanceFromSunKm, EDGE_OF_THE_MAP_KM);
  assert.equal(STOPS.at(-1), EDGE_STOP);
  assert.equal(STOPS.at(-2).id, "neptune");
  assert.equal(orbitPositionKm(EDGE_STOP), EDGE_OF_THE_MAP_KM);
});

test("each autopilot hop lands exactly on the orbit point", () => {
  const { state, arrivedId } = runAutopilot(createVoyageState());
  assert.equal(arrivedId, "mercury");
  assert.equal(state.phase, PHASE_ORBITING);
  assert.equal(state.positionKm, orbitPositionKm(PLANETS[0]));
  assert.equal(state.lightSpeedMultiple, 0);
});

test("the speed curve starts and ends at zero and peaks in the middle", () => {
  assert.equal(autopilotSlope(0), 0);
  assert.equal(autopilotSlope(1), 0);
  assert.equal(autopilotProgress(0), 0);
  assert.equal(autopilotProgress(1), 1);
  assert.ok(Math.abs(autopilotProgress(0.5) - 0.5) < 1e-12);
  const { speeds } = runAutopilot(createVoyageState());
  const peak = Math.max(...speeds);
  assert.ok(speeds[0] < peak * 0.01);
  assert.ok(speeds.at(-1) < peak * 0.01);
  assert.ok(speeds.indexOf(peak) > speeds.length * 0.4 && speeds.indexOf(peak) < speeds.length * 0.6);
});

test("duration grows with distance and stays within bounds", () => {
  assert.equal(autopilotDurationSeconds(1), AUTOPILOT_SHORT_DURATION_SECONDS);
  assert.equal(autopilotDurationSeconds(1e12), AUTOPILOT_LONG_DURATION_SECONDS);
  let previous = 0;
  for (const distanceKm of [4e7, 1e8, 5e8, 1e9, 1.6e9]) {
    const duration = autopilotDurationSeconds(distanceKm);
    assert.ok(duration >= previous);
    assert.ok(duration >= AUTOPILOT_SHORT_DURATION_SECONDS && duration <= AUTOPILOT_LONG_DURATION_SECONDS);
    previous = duration;
  }
});

test("every real hop lasts between the short and long durations", () => {
  let state = createVoyageState();
  for (let hopIndex = 0; hopIndex < STOPS.length; hopIndex += 1) {
    const started = startAutopilot(state);
    const { durationSeconds } = started.autopilot;
    assert.ok(durationSeconds >= AUTOPILOT_SHORT_DURATION_SECONDS);
    assert.ok(durationSeconds <= AUTOPILOT_LONG_DURATION_SECONDS);
    state = jumpToNextStop(state).state;
  }
});

test("cancelling hands over to cruising at the same speed and position", () => {
  let state = startAutopilot(createVoyageState());
  for (let frameIndex = 0; frameIndex < 60; frameIndex += 1) {
    state = advanceVoyage(state, 0, FRAME_SECONDS).state;
  }
  const cancelled = cancelAutopilot(state);
  assert.equal(cancelled.phase, PHASE_CRUISING);
  assert.equal(cancelled.lightSpeedMultiple, state.lightSpeedMultiple);
  assert.equal(cancelled.positionKm, state.positionKm);
  assert.equal(cancelled.nextStopIndex, state.nextStopIndex);
  assert.equal(cancelled.autopilot, null);
});

test("after cancelling at speed, braking still catches the planet", () => {
  let state = startAutopilot(createVoyageState());
  for (let frameIndex = 0; frameIndex < 60; frameIndex += 1) {
    state = advanceVoyage(state, 0, FRAME_SECONDS).state;
  }
  state = cancelAutopilot(state);
  const targetMultiple = THROTTLE_STEPS_C[nearestStepIndex(state.lightSpeedMultiple)];
  let arrivedId = null;
  let sawBraking = false;
  for (let frameIndex = 0; frameIndex < MAX_FRAMES && !arrivedId; frameIndex += 1) {
    const result = advanceVoyage(state, targetMultiple, FRAME_SECONDS);
    state = result.state;
    arrivedId = result.arrivedAtStopId;
    sawBraking ||= state.phase === PHASE_BRAKING;
  }
  assert.equal(arrivedId, "mercury");
  assert.equal(state.positionKm, orbitPositionKm(PLANETS[0]));
});

test("nearest throttle step follows the speed on a log scale", () => {
  assert.equal(nearestStepIndex(0), 0);
  assert.equal(nearestStepIndex(0.0001), 1);
  assert.equal(nearestStepIndex(1), 3);
  assert.equal(nearestStepIndex(1800), 6);
  assert.equal(nearestStepIndex(20), 4);
  assert.equal(nearestStepIndex(60), 5);
});

test("repeated Next stop visits eight planets then the edge, in order", () => {
  let state = createVoyageState();
  const visited = [];
  while (canStartAutopilot(state)) {
    const { state: arrivedState, arrivedId } = runAutopilot(state);
    visited.push(arrivedId);
    state = arrivedState;
  }
  assert.deepEqual(visited, [...PLANETS.map((planet) => planet.id), "edge"]);
  assert.equal(visited.length, 9);
  assert.ok(hasReachedEdge(state));
  assert.equal(nextStop(state), null);
});

test("autopilot is ignored while braking, on autopilot and after the edge", () => {
  const base = createVoyageState();
  assert.equal(startAutopilot({ ...base, phase: PHASE_BRAKING }).phase, PHASE_BRAKING);
  const running = startAutopilot(base);
  assert.equal(startAutopilot(running), running);
  assert.equal(canStartAutopilot(running), false);
  const atEdge = { ...base, phase: PHASE_ORBITING, nextStopIndex: STOPS.length };
  assert.equal(startAutopilot(atEdge), atEdge);
  assert.equal(jumpToNextStop(atEdge).arrivedAtStopId, null);
});

test("throttling up does nothing at the edge", () => {
  const atEdge = { ...createVoyageState(), phase: PHASE_ORBITING, nextStopIndex: STOPS.length, positionKm: EDGE_OF_THE_MAP_KM };
  const result = advanceVoyage(atEdge, 1000, 1);
  assert.equal(result.state, atEdge);
  assert.equal(result.arrivedAtStopId, null);
});

test("the reduced motion cut arrives in one step", () => {
  const result = jumpToNextStop(createVoyageState());
  assert.equal(result.arrivedAtStopId, "mercury");
  assert.equal(result.state.phase, PHASE_ORBITING);
  assert.equal(result.state.positionKm, orbitPositionKm(PLANETS[0]));
  assert.equal(result.state.lightSpeedMultiple, 0);
});

test("the cut visits every stop in order", () => {
  let state = createVoyageState();
  const visited = [];
  while (canStartAutopilot(state)) {
    const result = jumpToNextStop(state);
    visited.push(result.arrivedAtStopId);
    state = result.state;
  }
  assert.deepEqual(visited, [...PLANETS.map((planet) => planet.id), "edge"]);
});

test("Start over restores the initial state", () => {
  const initial = createVoyageState();
  const afterEdge = runAutopilot({ ...initial, phase: PHASE_ORBITING, nextStopIndex: STOPS.length - 1, positionKm: orbitPositionKm(PLANETS.at(-1)) }).state;
  assert.ok(hasReachedEdge(afterEdge));
  assert.deepEqual(createVoyageState(), initial);
});

test("the curve never backs up, whatever speed it starts from", () => {
  for (let startSlope = 0; startSlope <= AUTOPILOT_MAX_START_SLOPE; startSlope += 0.1) {
    assert.ok(Math.abs(autopilotSlope(0, startSlope) - startSlope) < 1e-12);
    let previous = 0;
    for (let t = 0; t <= 1; t += 0.001) {
      const progress = autopilotProgress(t, startSlope);
      assert.ok(progress >= previous - 1e-12);
      previous = progress;
    }
    assert.ok(Math.abs(autopilotProgress(1, startSlope) - 1) < 1e-12);
  }
});

test("Next stop pressed in flight keeps the speed and still arrives", () => {
  for (const lightSpeedMultiple of THROTTLE_STEPS_C.slice(1)) {
    const cruising = { ...createVoyageState(), nextStopIndex: 5, positionKm: 900_000_000, lightSpeedMultiple };
    const firstFrame = advanceVoyage(startAutopilot(cruising), 0, 1e-4).state;
    assert.ok(Math.abs(firstFrame.lightSpeedMultiple / lightSpeedMultiple - 1) < 0.05, `${lightSpeedMultiple}c`);
    assert.equal(runAutopilot(cruising).arrivedId, "saturn");
  }
});
