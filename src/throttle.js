import { lightSpeedMultipleToKmPerSecond } from "./scale.js";

export const THROTTLE_STEPS_C = [0, 0.0001, 0.01, 1, 10, 100, 1000];
export const INITIAL_THROTTLE_INDEX = 0;

export const STOPPED_LOG10_FLOOR = -6;
export const STOP_TARGET_LOG10 = -7;
export const EASE_TIME_CONSTANT_SECONDS = 0.45;
export const EASE_MIN_DECADES_PER_SECOND = 2.5;
export const EASE_ARRIVE_LOG10_TOLERANCE = 0.002;

export const THRUST_REST_LOG10 = -6;
export const THRUST_VISIBLE_LOG10 = -4;
export const THRUST_FULL_LOG10 = 3;
export const THRUST_MIN_VISIBLE_LEVEL = 0.15;

export function stepUp(stepIndex) {
  return Math.min(THROTTLE_STEPS_C.length - 1, stepIndex + 1);
}

export function stepDown(stepIndex) {
  return Math.max(0, stepIndex - 1);
}

export function canStepUp(stepIndex) {
  return stepIndex < THROTTLE_STEPS_C.length - 1;
}

export function canStepDown(stepIndex) {
  return stepIndex > 0;
}

export function targetLightSpeedMultiple(stepIndex) {
  return THROTTLE_STEPS_C[Math.max(0, Math.min(THROTTLE_STEPS_C.length - 1, stepIndex))];
}

export function targetSpeedKmPerSecond(stepIndex) {
  return lightSpeedMultipleToKmPerSecond(targetLightSpeedMultiple(stepIndex));
}

export function easeLightSpeedMultiple(currentMultiple, targetMultiple, deltaSeconds) {
  if (deltaSeconds <= 0) return Math.max(0, currentMultiple);
  const stopping = targetMultiple <= 0;
  if (stopping && currentMultiple <= 0) return 0;

  const currentLog10 = currentMultiple > 0 ? Math.log10(currentMultiple) : STOPPED_LOG10_FLOOR;
  const targetLog10 = stopping ? STOP_TARGET_LOG10 : Math.log10(targetMultiple);
  const remainingDecades = targetLog10 - currentLog10;
  const direction = Math.sign(remainingDecades);
  const remainingMagnitude = Math.abs(remainingDecades);

  const easedDecades = remainingMagnitude * (1 - Math.exp(-deltaSeconds / EASE_TIME_CONSTANT_SECONDS));
  const minimumDecades = EASE_MIN_DECADES_PER_SECOND * deltaSeconds;
  const travelledDecades = Math.min(remainingMagnitude, Math.max(easedDecades, minimumDecades));
  const nextLog10 = currentLog10 + direction * travelledDecades;

  if (stopping) {
    return nextLog10 <= STOPPED_LOG10_FLOOR ? 0 : 10 ** nextLog10;
  }
  if (Math.abs(targetLog10 - nextLog10) <= EASE_ARRIVE_LOG10_TOLERANCE) return targetMultiple;
  return 10 ** nextLog10;
}

export function thrustLevelForLightSpeedMultiple(lightSpeedMultiple) {
  if (!(lightSpeedMultiple > 0)) return 0;
  const speedLog10 = Math.log10(lightSpeedMultiple);
  if (speedLog10 <= THRUST_REST_LOG10) return 0;
  if (speedLog10 < THRUST_VISIBLE_LOG10) {
    const fade = (speedLog10 - THRUST_REST_LOG10) / (THRUST_VISIBLE_LOG10 - THRUST_REST_LOG10);
    return THRUST_MIN_VISIBLE_LEVEL * fade;
  }
  const mix = Math.min(1, (speedLog10 - THRUST_VISIBLE_LOG10) / (THRUST_FULL_LOG10 - THRUST_VISIBLE_LOG10));
  return THRUST_MIN_VISIBLE_LEVEL + (1 - THRUST_MIN_VISIBLE_LEVEL) * mix;
}

export function formatThrottleStep(stepIndex) {
  const multiple = targetLightSpeedMultiple(stepIndex);
  return multiple === 0 ? "Stopped" : `${multiple}c`;
}

export function isTypingTarget(element) {
  if (!element || !element.tagName) return false;
  const tagName = element.tagName.toLowerCase();
  return tagName === "input" || tagName === "textarea" || tagName === "select" || element.isContentEditable === true;
}
