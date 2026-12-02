import { createCanvasSurface } from "./canvas.js";
import { startLoop } from "./loop.js";
import { createStarfield, starScrollSpeedPxPerSecond } from "./starfield.js";
import { renderPlanets } from "./planets.js";
import { createCamera, worldToScreenX } from "./camera.js";
import { kmToAu, KM_PER_PIXEL } from "./scale.js";
import { renderShip } from "./ship.js";
import { renderSun, departurePositionKm } from "./sun.js";
import { advanceVoyage, createVoyageState, PHASE_BRAKING, PHASE_ORBITING } from "./arrival.js";
import { createCard } from "./card.js";
import {
  INITIAL_THROTTLE_INDEX,
  stepUp,
  stepDown,
  canStepUp,
  canStepDown,
  targetLightSpeedMultiple,
  formatThrottleStep,
  speedLevel,
  isTypingTarget,
} from "./throttle.js";

const DEBUG_TEXT_COLOR = "#c8d2e0";
const DEBUG_FONT = '12px "IBM Plex Mono", monospace';

const spaceColor = getComputedStyle(document.documentElement)
  .getPropertyValue("--color-space")
  .trim();

const surface = createCanvasSurface(document.getElementById("space"));
const starfield = createStarfield();
const camera = createCamera({ positionKm: departurePositionKm(), kmPerPixel: KM_PER_PIXEL });

const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
let reducedMotion = reducedMotionQuery.matches;
reducedMotionQuery.addEventListener("change", (event) => {
  reducedMotion = event.matches;
});

const throttleDownButton = document.getElementById("throttle-down");
const throttleUpButton = document.getElementById("throttle-up");
const throttleReadout = document.getElementById("throttle-readout");

let throttleIndex = INITIAL_THROTTLE_INDEX;
let voyage = createVoyageState();
let currentLightSpeedMultiple = 0;
let starScrollPx = 0;
let elapsedSeconds = 0;

const card = createCard({
  cardElement: document.getElementById("card"),
  announcerElement: document.getElementById("announcer"),
});

function onArrival(planetId) {
  card.open(planetId);
}

function setThrottleIndex(nextIndex) {
  throttleIndex = nextIndex;
  throttleReadout.textContent = formatThrottleStep(throttleIndex);
  throttleDownButton.disabled = !canStepDown(throttleIndex);
  throttleUpButton.disabled = !canStepUp(throttleIndex);
}

function requestThrottleChange(nextIndex) {
  if (voyage.phase === PHASE_BRAKING) return;
  if (voyage.phase === PHASE_ORBITING && nextIndex > throttleIndex) card.close();
  setThrottleIndex(nextIndex);
}

throttleUpButton.addEventListener("click", () => requestThrottleChange(stepUp(throttleIndex)));
throttleDownButton.addEventListener("click", () => requestThrottleChange(stepDown(throttleIndex)));

window.addEventListener("keydown", (event) => {
  if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
  if (isTypingTarget(document.activeElement)) return;
  if (event.key === "ArrowUp" || event.key === "w" || event.key === "W") {
    requestThrottleChange(stepUp(throttleIndex));
    event.preventDefault();
  } else if (event.key === "ArrowDown" || event.key === "s" || event.key === "S") {
    requestThrottleChange(stepDown(throttleIndex));
    event.preventDefault();
  }
});

setThrottleIndex(throttleIndex);

function update(deltaSeconds) {
  elapsedSeconds += deltaSeconds;
  const result = advanceVoyage(voyage, targetLightSpeedMultiple(throttleIndex), deltaSeconds);
  voyage = result.state;
  camera.positionKm = voyage.positionKm;
  currentLightSpeedMultiple = voyage.lightSpeedMultiple;
  if (result.arrivedAtPlanetId) {
    setThrottleIndex(0);
    onArrival(result.arrivedAtPlanetId);
  }
  starScrollPx += starScrollSpeedPxPerSecond(currentLightSpeedMultiple) * deltaSeconds;
}

function renderDebugReadout(context) {
  context.font = DEBUG_FONT;
  context.textBaseline = "top";
  context.fillStyle = DEBUG_TEXT_COLOR;
  const positionKm = Math.round(camera.positionKm).toLocaleString("en-US");
  context.fillText(`position ${positionKm} km (${kmToAu(camera.positionKm).toFixed(4)} AU)`, 16, 16);
  context.fillText(`speed ${currentLightSpeedMultiple.toPrecision(4)} c`, 16, 34);
}

function render() {
  const { context, width, height } = surface;
  context.fillStyle = spaceColor;
  context.fillRect(0, 0, width, height);
  starfield.render(context, width, height, starScrollPx, reducedMotion);
  renderSun(context, camera, width, height);
  renderPlanets(context, camera, width, height);
  renderShip(context, {
    anchorX: worldToScreenX(camera, camera.positionKm, width),
    centerY: height / 2,
    thrustLevel: speedLevel(currentLightSpeedMultiple),
    timeSeconds: elapsedSeconds,
    reducedMotion,
  });
  renderDebugReadout(context);
}

startLoop({ update, render });
