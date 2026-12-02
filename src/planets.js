import { worldToScreenX } from "./camera.js";
import { bodyDiameterPx } from "./scale.js";
import { PLANETS } from "./data/planets.js";

export const SATURN_RING_OUTER_RADIUS_RATIO = 2.3;
export const SATURN_RING_INNER_RADIUS_RATIO = 1.25;
export const SATURN_RING_FLATTENING = 0.28;
export const SATURN_RING_TILT_RADIANS = -0.32;
export const HIGHLIGHT_OFFSET_RATIO = 0.4;
export const CULL_MARGIN_PX = 2;

const SATURN_RING_COLOR = "rgba(214, 196, 160, 0.78)";

export const PLANET_SHADING = {
  mercury: { highlight: "#b8b2a8", shadow: "#5e5a55" },
  venus: { highlight: "#e8cf9a", shadow: "#8f7648" },
  earth: { highlight: "#6fa0d8", shadow: "#1f3f6e" },
  mars: { highlight: "#d98a62", shadow: "#6e3320" },
  jupiter: { highlight: "#e3c9a2", shadow: "#7d5a3c" },
  saturn: { highlight: "#ecd9a8", shadow: "#8a7550" },
  uranus: { highlight: "#b9e3e6", shadow: "#4f8a93" },
  neptune: { highlight: "#6f93e0", shadow: "#26397a" },
};

export function ringOuterRadiusPx(planetRadiusPx) {
  return planetRadiusPx * SATURN_RING_OUTER_RADIUS_RATIO;
}

export function ringInnerRadiusPx(planetRadiusPx) {
  return planetRadiusPx * SATURN_RING_INNER_RADIUS_RATIO;
}

export function highlightOffsetPx(planetRadiusPx) {
  return -planetRadiusPx * HIGHLIGHT_OFFSET_RATIO;
}

export function visualExtentRadiusPx(planetId, planetRadiusPx) {
  return planetId === "saturn" ? ringOuterRadiusPx(planetRadiusPx) : planetRadiusPx;
}

export function isVisibleOnScreen(centerScreenXPx, extentRadiusPx, screenWidthPx) {
  return (
    centerScreenXPx + extentRadiusPx + CULL_MARGIN_PX >= 0 &&
    centerScreenXPx - extentRadiusPx - CULL_MARGIN_PX <= screenWidthPx
  );
}

function fillRingHalf(context, centerX, centerY, radiusPx, startAngle, endAngle) {
  const outerRadius = ringOuterRadiusPx(radiusPx);
  const innerRadius = ringInnerRadiusPx(radiusPx);
  context.beginPath();
  context.ellipse(
    centerX, centerY, outerRadius, outerRadius * SATURN_RING_FLATTENING,
    SATURN_RING_TILT_RADIANS, startAngle, endAngle, false,
  );
  context.ellipse(
    centerX, centerY, innerRadius, innerRadius * SATURN_RING_FLATTENING,
    SATURN_RING_TILT_RADIANS, endAngle, startAngle, true,
  );
  context.closePath();
  context.fillStyle = SATURN_RING_COLOR;
  context.fill();
}

function fillRingFrontOverDisc(context, centerX, centerY, radiusPx) {
  context.save();
  context.beginPath();
  context.arc(centerX, centerY, radiusPx, 0, Math.PI * 2);
  context.clip();
  fillRingHalf(context, centerX, centerY, radiusPx, 0, Math.PI);
  context.restore();
}

function fillPlanetDisc(context, planetId, centerX, centerY, radiusPx) {
  const shading = PLANET_SHADING[planetId];
  const gradient = context.createRadialGradient(
    centerX + highlightOffsetPx(radiusPx), centerY, 0,
    centerX, centerY, radiusPx,
  );
  gradient.addColorStop(0, shading.highlight);
  gradient.addColorStop(1, shading.shadow);
  context.beginPath();
  context.arc(centerX, centerY, radiusPx, 0, Math.PI * 2);
  context.fillStyle = gradient;
  context.fill();
}

export function renderPlanets(context, camera, width, height) {
  const centerY = height / 2;
  for (const planet of PLANETS) {
    const centerX = worldToScreenX(camera, planet.distanceFromSunKm, width);
    const radiusPx = bodyDiameterPx(planet.diameterKm) / 2;
    if (!isVisibleOnScreen(centerX, visualExtentRadiusPx(planet.id, radiusPx), width)) continue;
    const hasRing = planet.id === "saturn";
    if (hasRing) fillRingHalf(context, centerX, centerY, radiusPx, 0, Math.PI * 2);
    fillPlanetDisc(context, planet.id, centerX, centerY, radiusPx);
    if (hasRing) fillRingFrontOverDisc(context, centerX, centerY, radiusPx);
  }
}
