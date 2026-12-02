import { worldToScreenX } from "./camera.js";
import { bodyDiameterPx, KM_PER_PIXEL } from "./scale.js";
import { SUN } from "./data/planets.js";

export const SUN_DISPLAY_SCALE = 1 / 3;
export const SUN_GLOW_EXTENT_RATIO = 0.18;
export const SUN_CLEARANCE_BEYOND_GLOW_PX = 60;
export const SUN_CULL_MARGIN_PX = 2;

const SUN_MID_TONES = [
  { offset: 0.7, color: "#ffe6a8" },
  { offset: 0.88, color: "#ffc766" },
];
const SUN_GLOW_INNER_RADIUS_RATIO = 0.98;
const SUN_GLOW_ALPHA = 0.5;

let cachedColors = null;

export function sunRadiusPx() {
  return (bodyDiameterPx(SUN.diameterKm) / 2) * SUN_DISPLAY_SCALE;
}

export function sunGlowExtentPx(radiusPx = sunRadiusPx()) {
  return radiusPx * SUN_GLOW_EXTENT_RATIO;
}

export function sunVisualExtentRadiusPx(radiusPx = sunRadiusPx()) {
  return radiusPx + sunGlowExtentPx(radiusPx);
}

export function isSunVisible(sunCenterScreenXPx, screenWidthPx, radiusPx = sunRadiusPx()) {
  const extentRadiusPx = sunVisualExtentRadiusPx(radiusPx);
  return (
    sunCenterScreenXPx + extentRadiusPx + SUN_CULL_MARGIN_PX >= 0 &&
    sunCenterScreenXPx - extentRadiusPx - SUN_CULL_MARGIN_PX <= screenWidthPx
  );
}

export function departurePositionKm(
  radiusPx = sunRadiusPx(),
  kmPerPixel = KM_PER_PIXEL,
) {
  const clearancePx = sunGlowExtentPx(radiusPx) + SUN_CLEARANCE_BEYOND_GLOW_PX;
  return (radiusPx + clearancePx) * kmPerPixel;
}

function readSunColors() {
  if (cachedColors) return cachedColors;
  const styles = getComputedStyle(document.documentElement);
  cachedColors = {
    core: styles.getPropertyValue("--color-sun-core").trim(),
    edge: styles.getPropertyValue("--color-sun-edge").trim(),
  };
  return cachedColors;
}

function hexToRgba(hexColor, alpha) {
  const red = parseInt(hexColor.slice(1, 3), 16);
  const green = parseInt(hexColor.slice(3, 5), 16);
  const blue = parseInt(hexColor.slice(5, 7), 16);
  return `rgba(${red}, ${green}, ${blue}, ${alpha})`;
}

function fillGlow(context, centerX, centerY, radiusPx, edgeColor) {
  const outerRadiusPx = sunVisualExtentRadiusPx(radiusPx);
  const gradient = context.createRadialGradient(centerX, centerY, radiusPx * SUN_GLOW_INNER_RADIUS_RATIO, centerX, centerY, outerRadiusPx);
  gradient.addColorStop(0, hexToRgba(edgeColor, SUN_GLOW_ALPHA));
  gradient.addColorStop(0.35, hexToRgba(edgeColor, SUN_GLOW_ALPHA * 0.35));
  gradient.addColorStop(1, hexToRgba(edgeColor, 0));
  context.beginPath();
  context.arc(centerX, centerY, outerRadiusPx, 0, Math.PI * 2);
  context.fillStyle = gradient;
  context.fill();
}

function fillBody(context, centerX, centerY, radiusPx, colors) {
  const gradient = context.createRadialGradient(centerX, centerY, 0, centerX, centerY, radiusPx);
  gradient.addColorStop(0, colors.core);
  for (const tone of SUN_MID_TONES) gradient.addColorStop(tone.offset, tone.color);
  gradient.addColorStop(1, colors.edge);
  context.beginPath();
  context.arc(centerX, centerY, radiusPx, 0, Math.PI * 2);
  context.fillStyle = gradient;
  context.fill();
}

export function renderSun(context, camera, width, height) {
  const centerX = worldToScreenX(camera, 0, width);
  const radiusPx = sunRadiusPx();
  if (!isSunVisible(centerX, width, radiusPx)) return;
  const centerY = height / 2;
  const colors = readSunColors();
  fillGlow(context, centerX, centerY, radiusPx, colors.edge);
  fillBody(context, centerX, centerY, radiusPx, colors);
}
