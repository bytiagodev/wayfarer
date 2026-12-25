import { worldToScreenX } from "./camera.js";
import { bodyDiameterPx, KM_PER_PIXEL } from "./scale.js";
import { SUN } from "./data/planets.js";

export const SUN_DISPLAY_SCALE = 1 / 3;
export const SUN_GLOW_EXTENT_RATIO = 0.18;
export const SUN_CLEARANCE_BEYOND_GLOW_PX = 60;
export const SUN_CULL_MARGIN_PX = 2;

export const SUN_PHOTO_URL = "assets/sun.webp";
const SUN_PHOTO_WIDTH_IN_RADII = 2.48;
const SUN_FALLBACK_COLOR = "#e8700f";

let sunPhoto = null;
if (typeof Image !== "undefined") {
  sunPhoto = new Image();
  sunPhoto.src = SUN_PHOTO_URL;
}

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

export function renderSun(context, camera, width, height) {
  const centerX = worldToScreenX(camera, 0, width);
  const radiusPx = sunRadiusPx();
  if (!isSunVisible(centerX, width, radiusPx)) return;
  const centerY = height / 2;
  if (sunPhoto?.naturalWidth > 0) {
    const sizePx = radiusPx * SUN_PHOTO_WIDTH_IN_RADII;
    context.imageSmoothingQuality = "high";
    context.drawImage(sunPhoto, centerX - sizePx / 2, centerY - sizePx / 2, sizePx, sizePx);
    return;
  }
  context.fillStyle = SUN_FALLBACK_COLOR;
  context.beginPath();
  context.arc(centerX, centerY, radiusPx, 0, Math.PI * 2);
  context.fill();
}
