import { test } from "node:test";
import assert from "node:assert/strict";
import {
  idleBobOffsetPx,
  thrusterFlickerFactor,
  BOB_AMPLITUDE_PX,
  BOB_PERIOD_SECONDS,
  FLICKER_AMPLITUDE,
  SHIP_WIDTH_PX,
  SHIP_SPRITE_WIDTH_PX,
} from "../src/ship.js";

test("idle bob is off under reduced motion", () => {
  for (let time = 0; time < 10; time += 0.7) {
    assert.equal(idleBobOffsetPx(time, true), 0);
  }
});

test("idle bob is small, periodic and starts at rest", () => {
  assert.equal(idleBobOffsetPx(0, false), 0);
  for (let time = 0; time < 20; time += 0.1) {
    assert.ok(Math.abs(idleBobOffsetPx(time, false)) <= BOB_AMPLITUDE_PX + 1e-9);
  }
  assert.ok(Math.abs(idleBobOffsetPx(1.3, false) - idleBobOffsetPx(1.3 + BOB_PERIOD_SECONDS, false)) < 1e-9);
});

test("thruster flicker is off under reduced motion and bounded otherwise", () => {
  assert.equal(thrusterFlickerFactor(3.1, true), 1);
  for (let time = 0; time < 10; time += 0.013) {
    const factor = thrusterFlickerFactor(time, false);
    assert.ok(Math.abs(factor - 1) <= FLICKER_AMPLITUDE + 1e-9);
  }
});

test("ship width matches the sprite display width", () => {
  assert.equal(SHIP_WIDTH_PX, SHIP_SPRITE_WIDTH_PX);
});
