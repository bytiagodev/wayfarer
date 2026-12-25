import { lightSpeedMultipleToKmPerSecond } from "./scale.js";

export const THROTTLE_STEPS_C = [0, 0.0001, 0.01, 1, 10, 100, 1000];
export const INITIAL_THROTTLE_INDEX = 0;

export const STOPPED_LOG10_FLOOR = -6;
export const STOP_TARGET_LOG10 = -7;
export const EASE_TIME_CONSTANT_SECONDS = 0.45;
export const EASE_MIN_DECADES_PER_SECOND = 2.5;
export const EASE_ARRIVE_LOG10_TOLERANCE = 0.002;

export const SPEED_LEVEL_REST_LOG10 = -6;
export const SPEED_LEVEL_VISIBLE_LOG10 = -4;
export const SPEED_LEVEL_FULL_LOG10 = 3;
export const SPEED_LEVEL_MIN_VISIBLE = 0.15;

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

export function nearestStepIndex(lightSpeedMultiple) {
  const speedLog10 = lightSpeedMultiple > 0 ? Math.log10(lightSpeedMultiple) : STOPPED_LOG10_FLOOR;
  let nearestIndex = 0;
  let nearestGap = Infinity;
  THROTTLE_STEPS_C.forEach((stepMultiple, stepIndex) => {
    const stepLog10 = stepMultiple > 0 ? Math.log10(stepMultiple) : STOPPED_LOG10_FLOOR;
    const gap = Math.abs(stepLog10 - speedLog10);
    if (gap < nearestGap) {
      nearestGap = gap;
      nearestIndex = stepIndex;
    }
  });
  return nearestIndex;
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

export function speedLevel(lightSpeedMultiple) {
  if (!(lightSpeedMultiple > 0)) return 0;
  const speedLog10 = Math.log10(lightSpeedMultiple);
  if (speedLog10 <= SPEED_LEVEL_REST_LOG10) return 0;
  if (speedLog10 < SPEED_LEVEL_VISIBLE_LOG10) {
    const fade =
      (speedLog10 - SPEED_LEVEL_REST_LOG10) / (SPEED_LEVEL_VISIBLE_LOG10 - SPEED_LEVEL_REST_LOG10);
    return SPEED_LEVEL_MIN_VISIBLE * fade;
  }
  const mix = Math.min(
    1,
    (speedLog10 - SPEED_LEVEL_VISIBLE_LOG10) / (SPEED_LEVEL_FULL_LOG10 - SPEED_LEVEL_VISIBLE_LOG10),
  );
  return SPEED_LEVEL_MIN_VISIBLE + (1 - SPEED_LEVEL_MIN_VISIBLE) * mix;
}

export const THROTTLE_LABELS = [
  "Stopped",
  "30 km/s",
  "1% of light speed",
  "Light speed",
  "10 × light speed",
  "100 × light speed",
  "1,000 × light speed",
];

export function formatThrottleStep(stepIndex) {
  return THROTTLE_LABELS[stepIndex];
}

export function isTypingTarget(element) {
  if (!element || !element.tagName) return false;
  const tagName = element.tagName.toLowerCase();
  return tagName === "input" || tagName === "textarea" || tagName === "select" || element.isContentEditable === true;
}
