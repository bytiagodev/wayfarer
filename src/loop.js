import { clampDeltaSeconds } from "./clampDelta.js";

const MAX_DELTA_SECONDS = 0.1;

export function startLoop({ update, render }) {
  let previousTimestampMs = null;

  function frame(timestampMs) {
    const rawDeltaSeconds =
      previousTimestampMs === null ? 0 : (timestampMs - previousTimestampMs) / 1000;
    previousTimestampMs = timestampMs;
    const deltaSeconds = clampDeltaSeconds(rawDeltaSeconds, MAX_DELTA_SECONDS);
    update(deltaSeconds);
    render(deltaSeconds);
    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
}
