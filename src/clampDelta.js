export function clampDeltaSeconds(deltaSeconds, maxDeltaSeconds) {
  return Math.min(Math.max(deltaSeconds, 0), maxDeltaSeconds);
}
