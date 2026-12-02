import { test } from "node:test";
import assert from "node:assert/strict";
import {
  LAYERS,
  REDUCED_MOTION_SPEED_BLEND,
  createSeededRandom,
  layerSpeedRatio,
  starCountForArea,
  starScrollSpeedPxPerSecond,
  STAR_SCROLL_DRIFT_PX_PER_SECOND,
  STAR_SCROLL_MAX_PX_PER_SECOND,
  wrapOffset,
} from "../src/starfield.js";

test("wrapOffset keeps in-range values unchanged", () => {
  assert.equal(wrapOffset(250, 800), 250);
});

test("wrapOffset wraps values past the size", () => {
  assert.equal(wrapOffset(850, 800), 50);
});

test("wrapOffset wraps negative values into range", () => {
  assert.equal(wrapOffset(-50, 800), 750);
  assert.equal(wrapOffset(-1650, 800), 750);
});

test("wrapOffset returns zero for a zero size", () => {
  assert.equal(wrapOffset(10, 0), 0);
});

test("layers are ordered far to near with increasing speed ratios", () => {
  const ratios = LAYERS.map((layer) => layer.speedRatio);
  assert.deepEqual(ratios, [...ratios].sort((first, second) => first - second));
  assert.ok(ratios[0] > 0 && ratios[2] < 1);
});

test("normal motion keeps the layer speed ratio", () => {
  assert.equal(layerSpeedRatio(0.35, 0.04, false), 0.35);
});

test("reduced motion pulls near layers close to the far layer speed", () => {
  const reduced = layerSpeedRatio(0.35, 0.04, true);
  assert.ok(reduced > 0.04 && reduced < 0.35);
  assert.ok(Math.abs(reduced - 0.04) < (0.35 - 0.04) * (1 - REDUCED_MOTION_SPEED_BLEND) + 1e-9);
});

test("reduced motion leaves the far layer unchanged", () => {
  assert.equal(layerSpeedRatio(0.04, 0.04, true), 0.04);
});

test("star count scales with area", () => {
  const small = starCountForArea(400, 300, 0.0002, 4000);
  const large = starCountForArea(1600, 1200, 0.0002, 4000);
  assert.equal(large, small * 16);
});

test("star count is capped", () => {
  assert.equal(starCountForArea(10000, 10000, 0.01, 4000), 4000);
});

test("seeded random is deterministic and within range", () => {
  const first = createSeededRandom(42);
  const second = createSeededRandom(42);
  for (let index = 0; index < 100; index += 1) {
    const value = first();
    assert.equal(value, second());
    assert.ok(value >= 0 && value < 1);
  }
});

test("starScrollSpeedPxPerSecond is 0 at rest and for invalid input", () => {
  assert.equal(starScrollSpeedPxPerSecond(0), 0);
  assert.equal(starScrollSpeedPxPerSecond(-1), 0);
  assert.equal(starScrollSpeedPxPerSecond(Number.NaN), 0);
});

test("starScrollSpeedPxPerSecond gives a gentle drift at 0.0001c", () => {
  assert.equal(starScrollSpeedPxPerSecond(0.0001), STAR_SCROLL_DRIFT_PX_PER_SECOND);
});

test("starScrollSpeedPxPerSecond is strictly increasing across throttle steps and bounded", () => {
  const steps = [0, 0.0001, 0.01, 1, 10, 100, 1000];
  for (let index = 1; index < steps.length; index += 1) {
    assert.ok(starScrollSpeedPxPerSecond(steps[index]) > starScrollSpeedPxPerSecond(steps[index - 1]));
  }
  assert.equal(starScrollSpeedPxPerSecond(1000), STAR_SCROLL_MAX_PX_PER_SECOND);
  assert.equal(starScrollSpeedPxPerSecond(1e9), STAR_SCROLL_MAX_PX_PER_SECOND);
});

test("starScrollSpeedPxPerSecond is monotonic on a fine sweep", () => {
  let previous = 0;
  for (let exponent = -8; exponent <= 4; exponent += 0.05) {
    const speed = starScrollSpeedPxPerSecond(10 ** exponent);
    assert.ok(speed >= previous && speed <= STAR_SCROLL_MAX_PX_PER_SECOND);
    previous = speed;
  }
});
