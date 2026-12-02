import { test } from "node:test";
import assert from "node:assert/strict";
import {
  createVoyageEventsState,
  detectVoyageEvents,
  EVENT_LIGHT_SPEED_CROSSED,
  EVENT_ASTEROID_BELT_ENTERED,
  EVENT_ASTEROID_BELT_CLEARED,
} from "../src/voyageEvents.js";
import { ASTEROID_BELT } from "../src/data/planets.js";

const { innerEdgeKm, outerEdgeKm } = ASTEROID_BELT;

test("no events while cruising slowly outside the belt", () => {
  const { events } = detectVoyageEvents(createVoyageEventsState(), 100_000_000, 100_001_000, 0.01);
  assert.deepEqual(events, []);
});

test("light speed event fires when the speed reaches 1c", () => {
  const { events } = detectVoyageEvents(createVoyageEventsState(), 1, 2, 1);
  assert.deepEqual(events, [EVENT_LIGHT_SPEED_CROSSED]);
});

test("light speed event does not fire below 1c", () => {
  const { events } = detectVoyageEvents(createVoyageEventsState(), 1, 2, 0.9999);
  assert.deepEqual(events, []);
});

test("light speed event fires only once", () => {
  const first = detectVoyageEvents(createVoyageEventsState(), 1, 2, 5);
  const second = detectVoyageEvents(first.state, 2, 3, 5);
  assert.deepEqual(second.events, []);
});

test("entering the belt fires when the position crosses the inner edge", () => {
  const { events } = detectVoyageEvents(createVoyageEventsState(), innerEdgeKm - 10, innerEdgeKm + 10, 0.01);
  assert.deepEqual(events, [EVENT_ASTEROID_BELT_ENTERED]);
});

test("landing exactly on the inner edge counts as entering", () => {
  const { events } = detectVoyageEvents(createVoyageEventsState(), innerEdgeKm - 10, innerEdgeKm, 0.01);
  assert.deepEqual(events, [EVENT_ASTEROID_BELT_ENTERED]);
});

test("starting exactly on the inner edge does not count as entering", () => {
  const { events } = detectVoyageEvents(createVoyageEventsState(), innerEdgeKm, innerEdgeKm + 10, 0.01);
  assert.deepEqual(events, []);
});

test("moving inside the belt fires nothing", () => {
  const { events } = detectVoyageEvents(createVoyageEventsState(), innerEdgeKm + 10, innerEdgeKm + 20, 0.01);
  assert.deepEqual(events, []);
});

test("leaving the belt fires when the position crosses the outer edge", () => {
  const { events } = detectVoyageEvents(createVoyageEventsState(), outerEdgeKm - 10, outerEdgeKm + 10, 0.01);
  assert.deepEqual(events, [EVENT_ASTEROID_BELT_CLEARED]);
});

test("a frame that spans the whole belt reports entered before cleared", () => {
  const { events } = detectVoyageEvents(createVoyageEventsState(), innerEdgeKm - 1, outerEdgeKm + 1, 0.01);
  assert.deepEqual(events, [EVENT_ASTEROID_BELT_ENTERED, EVENT_ASTEROID_BELT_CLEARED]);
});

test("belt events fire once per voyage", () => {
  const first = detectVoyageEvents(createVoyageEventsState(), innerEdgeKm - 1, outerEdgeKm + 1, 0.01);
  const second = detectVoyageEvents(first.state, innerEdgeKm - 1, outerEdgeKm + 1, 0.01);
  assert.deepEqual(second.events, []);
});

test("a single frame can report light speed and the belt together", () => {
  const { events } = detectVoyageEvents(createVoyageEventsState(), innerEdgeKm - 1, innerEdgeKm + 1, 1000);
  assert.deepEqual(events, [EVENT_LIGHT_SPEED_CROSSED, EVENT_ASTEROID_BELT_ENTERED]);
});

test("detection does not mutate the previous state", () => {
  const state = createVoyageEventsState();
  detectVoyageEvents(state, innerEdgeKm - 1, innerEdgeKm + 1, 5);
  assert.equal(state.announcedEvents.size, 0);
});
