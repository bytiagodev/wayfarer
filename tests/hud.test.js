import { test } from "node:test";
import assert from "node:assert/strict";
import { signStops } from "../src/hud.js";
import { STOPS } from "../src/arrival.js";

const signNames = (nextStopIndex) => signStops(nextStopIndex).map((stop) => stop.name);

test("the sign lists the next two stops and Neptune", () => {
  assert.deepEqual(signNames(0), ["Mercury", "Venus", "Neptune"]);
  assert.deepEqual(signNames(4), ["Jupiter", "Saturn", "Neptune"]);
});

test("the sign gets shorter near the end and never repeats a stop", () => {
  assert.deepEqual(signNames(6), ["Uranus", "Neptune"]);
  assert.deepEqual(signNames(7), ["Neptune", "Edge of the map"]);
  assert.deepEqual(signNames(8), ["Edge of the map"]);
  assert.deepEqual(signNames(STOPS.length), []);
});
