import { test } from "node:test";
import assert from "node:assert/strict";
import {
  THROTTLE_STEPS_C,
  INITIAL_THROTTLE_INDEX,
  stepUp,
  stepDown,
  canStepUp,
  canStepDown,
  targetLightSpeedMultiple,
  targetSpeedKmPerSecond,
  easeLightSpeedMultiple,
  formatThrottleStep,
  thrustLevelForLightSpeedMultiple,
  isTypingTarget,
} from "../src/throttle.js";
import { SPEED_OF_LIGHT_KM_PER_SECOND } from "../src/scale.js";

const FRAME_SECONDS = 1 / 60;

function secondsToSettle(startMultiple, targetMultiple, toleranceRatio) {
  let multiple = startMultiple;
  let elapsed = 0;
  while (elapsed < 30) {
    multiple = easeLightSpeedMultiple(multiple, targetMultiple, FRAME_SECONDS);
    elapsed += FRAME_SECONDS;
    if (targetMultiple === 0 ? multiple === 0 : Math.abs(multiple - targetMultiple) / targetMultiple <= toleranceRatio) {
      return elapsed;
    }
  }
  return Infinity;
}

test("steps are the agreed multiples of light speed, never negative", () => {
  assert.deepEqual(THROTTLE_STEPS_C, [0, 0.0001, 0.01, 1, 10, 100, 1000]);
  assert.ok(THROTTLE_STEPS_C.every((multiple) => multiple >= 0));
});

test("the voyage starts stopped", () => {
  assert.equal(targetLightSpeedMultiple(INITIAL_THROTTLE_INDEX), 0);
});

test("stepUp and stepDown move one step and clamp at both ends", () => {
  assert.equal(stepUp(0), 1);
  assert.equal(stepDown(3), 2);
  assert.equal(stepDown(0), 0);
  assert.equal(stepUp(THROTTLE_STEPS_C.length - 1), THROTTLE_STEPS_C.length - 1);
});

test("canStepUp and canStepDown report the ends", () => {
  assert.equal(canStepDown(0), false);
  assert.equal(canStepUp(0), true);
  assert.equal(canStepUp(THROTTLE_STEPS_C.length - 1), false);
  assert.equal(canStepDown(THROTTLE_STEPS_C.length - 1), true);
});

test("target speed in km/s follows the step", () => {
  assert.equal(targetSpeedKmPerSecond(0), 0);
  assert.equal(targetSpeedKmPerSecond(3), SPEED_OF_LIGHT_KM_PER_SECOND);
  assert.equal(targetSpeedKmPerSecond(6), 1000 * SPEED_OF_LIGHT_KM_PER_SECOND);
});

test("easing leaves a speed that already matches its target unchanged", () => {
  assert.equal(easeLightSpeedMultiple(10, 10, FRAME_SECONDS), 10);
  assert.equal(easeLightSpeedMultiple(0, 0, FRAME_SECONDS), 0);
});

test("easing never overshoots and never goes negative", () => {
  let multiple = 0;
  for (let frame = 0; frame < 600; frame += 1) {
    multiple = easeLightSpeedMultiple(multiple, 1, FRAME_SECONDS);
    assert.ok(multiple >= 0 && multiple <= 1);
  }
  for (let frame = 0; frame < 600; frame += 1) {
    multiple = easeLightSpeedMultiple(multiple, 0, FRAME_SECONDS);
    assert.ok(multiple >= 0 && multiple <= 1);
  }
});

test("easing is monotonic toward the target in both directions", () => {
  let rising = 0;
  for (let frame = 0; frame < 300; frame += 1) {
    const next = easeLightSpeedMultiple(rising, 1000, FRAME_SECONDS);
    assert.ok(next >= rising);
    rising = next;
  }
  let falling = 1000;
  for (let frame = 0; frame < 300; frame += 1) {
    const next = easeLightSpeedMultiple(falling, 0, FRAME_SECONDS);
    assert.ok(next <= falling);
    falling = next;
  }
});

test("a single huge delta lands on the target, not past it", () => {
  assert.equal(easeLightSpeedMultiple(0, 100, 10), 100);
  assert.equal(easeLightSpeedMultiple(1000, 0, 10), 0);
});

test("going from 1000c to a stop takes roughly one to two seconds and reaches exactly 0", () => {
  const seconds = secondsToSettle(1000, 0, 0);
  assert.ok(seconds >= 0.8 && seconds <= 2.2, `took ${seconds}s`);
});

test("going from stopped to 1c takes roughly one to two seconds", () => {
  const seconds = secondsToSettle(0, 1, 0.01);
  assert.ok(seconds >= 0.8 && seconds <= 2.2, `took ${seconds}s`);
});

test("going from stopped to 1000c and 0.0001c stays within a few seconds", () => {
  assert.ok(secondsToSettle(0, 1000, 0.01) <= 2.5);
  assert.ok(secondsToSettle(0, 0.0001, 0.01) <= 2.5);
});

test("easing is smooth between adjacent steps", () => {
  const seconds = secondsToSettle(1, 10, 0.01);
  assert.ok(seconds > 0.15 && seconds < 1.2, `took ${seconds}s`);
});

test("formatThrottleStep labels each step", () => {
  assert.equal(formatThrottleStep(0), "Stopped");
  assert.equal(formatThrottleStep(1), "0.0001c");
  assert.equal(formatThrottleStep(2), "0.01c");
  assert.equal(formatThrottleStep(4), "10c");
  assert.equal(formatThrottleStep(6), "1000c");
});

test("isTypingTarget detects text fields only", () => {
  assert.equal(isTypingTarget({ tagName: "INPUT" }), true);
  assert.equal(isTypingTarget({ tagName: "TEXTAREA" }), true);
  assert.equal(isTypingTarget({ tagName: "DIV", isContentEditable: true }), true);
  assert.equal(isTypingTarget({ tagName: "BUTTON" }), false);
  assert.equal(isTypingTarget(null), false);
});

test("thrustLevelForLightSpeedMultiple is zero at rest and one at the top step", () => {
  assert.equal(thrustLevelForLightSpeedMultiple(0), 0);
  assert.equal(thrustLevelForLightSpeedMultiple(-1), 0);
  assert.equal(thrustLevelForLightSpeedMultiple(NaN), 0);
  assert.equal(thrustLevelForLightSpeedMultiple(1e-7), 0);
  assert.equal(thrustLevelForLightSpeedMultiple(THROTTLE_STEPS_C.at(-1)), 1);
  assert.equal(thrustLevelForLightSpeedMultiple(1e6), 1);
});

test("thrustLevelForLightSpeedMultiple is small but visible at the first step", () => {
  const level = thrustLevelForLightSpeedMultiple(THROTTLE_STEPS_C[1]);
  assert.ok(level >= 0.1 && level <= 0.25);
});

test("thrustLevelForLightSpeedMultiple is monotonic and bounded", () => {
  let previousLevel = 0;
  for (let exponent = -7; exponent <= 4; exponent += 0.05) {
    const level = thrustLevelForLightSpeedMultiple(10 ** exponent);
    assert.ok(level >= previousLevel);
    assert.ok(level >= 0 && level <= 1);
    previousLevel = level;
  }
});

test("thrust grows with every throttle step", () => {
  const levels = THROTTLE_STEPS_C.map(thrustLevelForLightSpeedMultiple);
  for (let index = 1; index < levels.length; index += 1) {
    assert.ok(levels[index] > levels[index - 1]);
  }
});
