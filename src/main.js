import { createCanvasSurface } from "./canvas.js";
import { startLoop } from "./loop.js";
import { createStarfield } from "./starfield.js";
import { renderPlanets } from "./planets.js";
import { createCamera, worldToScreenX } from "./camera.js";
import { kmToAu, lightSpeedMultipleToKmPerSecond, KM_PER_PIXEL } from "./scale.js";
import { renderSun, departurePositionKm } from "./sun.js";
import { SUN, PLANETS } from "./data/planets.js";

const MAX_STAR_SCROLL_STEP_PX = 48;
const DEBUG_SPEED_MULTIPLES_OF_C = { 1: 0.01, 2: 1, 3: 10, 4: 100, 5: 1000 };
const DEBUG_DEFAULT_SPEED_KEY = "3";
const DEBUG_MARKER_COLOR = "rgba(126, 240, 168, 0.55)";
const DEBUG_TEXT_COLOR = "#c8d2e0";
const DEBUG_FONT = '12px "IBM Plex Mono", monospace';

const DEBUG_MARKERS = [SUN, ...PLANETS];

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

let debugSpeedMultipleOfC = DEBUG_SPEED_MULTIPLES_OF_C[DEBUG_DEFAULT_SPEED_KEY];
let starScrollPx = 0;
const heldKeys = new Set();

window.addEventListener("keydown", (event) => {
  if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
    heldKeys.add(event.key);
    event.preventDefault();
  } else if (event.key in DEBUG_SPEED_MULTIPLES_OF_C) {
    debugSpeedMultipleOfC = DEBUG_SPEED_MULTIPLES_OF_C[event.key];
  }
});
window.addEventListener("keyup", (event) => heldKeys.delete(event.key));
window.addEventListener("blur", () => heldKeys.clear());

function update(deltaSeconds) {
  const direction = (heldKeys.has("ArrowRight") ? 1 : 0) - (heldKeys.has("ArrowLeft") ? 1 : 0);
  const stepKm =
    direction * lightSpeedMultipleToKmPerSecond(debugSpeedMultipleOfC) * deltaSeconds;
  camera.positionKm += stepKm;
  const stepPx = stepKm / camera.kmPerPixel;
  starScrollPx += Math.max(-MAX_STAR_SCROLL_STEP_PX, Math.min(MAX_STAR_SCROLL_STEP_PX, stepPx));
}

function renderDebugMarkers(context, width, height) {
  context.font = DEBUG_FONT;
  context.textBaseline = "top";
  for (const body of DEBUG_MARKERS) {
    const screenX = worldToScreenX(camera, body.distanceFromSunKm, width);
    if (screenX < -100 || screenX > width + 100) continue;
    context.fillStyle = DEBUG_MARKER_COLOR;
    context.fillRect(Math.round(screenX), 0, 1, height);
    context.fillStyle = DEBUG_TEXT_COLOR;
    context.fillText(body.name, screenX + 6, height * 0.5);
  }
}

function renderDebugReadout(context) {
  context.font = DEBUG_FONT;
  context.textBaseline = "top";
  context.fillStyle = DEBUG_TEXT_COLOR;
  const positionKm = Math.round(camera.positionKm).toLocaleString("en-US");
  context.fillText(`position ${positionKm} km (${kmToAu(camera.positionKm).toFixed(4)} AU)`, 16, 16);
  context.fillText(`speed ${debugSpeedMultipleOfC} c (keys 1-5, arrows to fly)`, 16, 34);
}

function render() {
  const { context, width, height } = surface;
  context.fillStyle = spaceColor;
  context.fillRect(0, 0, width, height);
  starfield.render(context, width, height, starScrollPx, reducedMotion);
  renderSun(context, camera, width, height);
  renderPlanets(context, camera, width, height);
  renderDebugMarkers(context, width, height);
  renderDebugReadout(context);
}

startLoop({ update, render });
