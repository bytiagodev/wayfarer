import { createCanvasSurface } from "./canvas.js";
import { startLoop } from "./loop.js";
import { createStarfield } from "./starfield.js";

const DEBUG_CAMERA_SPEED_PX_PER_SECOND = 600;
const DEBUG_CAMERA_ACCELERATION_PER_SECOND = 6;

const spaceColor = getComputedStyle(document.documentElement)
  .getPropertyValue("--color-space")
  .trim();

const surface = createCanvasSurface(document.getElementById("space"));
const starfield = createStarfield();

const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
let reducedMotion = reducedMotionQuery.matches;
reducedMotionQuery.addEventListener("change", (event) => {
  reducedMotion = event.matches;
});

const debugCamera = { x: 0, velocityPxPerSecond: 0 };
const heldKeys = new Set();

window.addEventListener("keydown", (event) => {
  if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
    heldKeys.add(event.key);
    event.preventDefault();
  }
});
window.addEventListener("keyup", (event) => heldKeys.delete(event.key));
window.addEventListener("blur", () => heldKeys.clear());

function update(deltaSeconds) {
  const direction = (heldKeys.has("ArrowRight") ? 1 : 0) - (heldKeys.has("ArrowLeft") ? 1 : 0);
  const targetVelocity = direction * DEBUG_CAMERA_SPEED_PX_PER_SECOND;
  const easing = Math.min(1, DEBUG_CAMERA_ACCELERATION_PER_SECOND * deltaSeconds);
  debugCamera.velocityPxPerSecond += (targetVelocity - debugCamera.velocityPxPerSecond) * easing;
  debugCamera.x += debugCamera.velocityPxPerSecond * deltaSeconds;
}

function render() {
  const { context, width, height } = surface;
  context.fillStyle = spaceColor;
  context.fillRect(0, 0, width, height);
  starfield.render(context, width, height, debugCamera.x, reducedMotion);
}

startLoop({ update, render });
