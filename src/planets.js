import { worldToScreenX } from "./camera.js";
import { bodyDiameterPx } from "./scale.js";
import { PLANETS } from "./data/planets.js";
import { drawPhoto } from "./photos.js";

export const SATURN_RING_OUTER_RADIUS_RATIO = 2.3;
export const CULL_MARGIN_PX = 2;

// Shown until the photograph has loaded, or in its place if it never does.
export const PLANET_COLORS = {
  mercury: "#8b8073",
  venus: "#d8cbb8",
  earth: "#4a6f96",
  mars: "#b0735a",
  jupiter: "#a8937c",
  saturn: "#c9b98c",
  uranus: "#a5cfd0",
  neptune: "#3d5bd6",
};

export function visualExtentRadiusPx(planetId, planetRadiusPx) {
  return planetId === "saturn" ? planetRadiusPx * SATURN_RING_OUTER_RADIUS_RATIO : planetRadiusPx;
}

export function isVisibleOnScreen(centerScreenXPx, extentRadiusPx, screenWidthPx) {
  return (
    centerScreenXPx + extentRadiusPx + CULL_MARGIN_PX >= 0 &&
    centerScreenXPx - extentRadiusPx - CULL_MARGIN_PX <= screenWidthPx
  );
}

export function drawPlanet(context, planetId, centerX, centerY, radiusPx) {
  if (drawPhoto(context, planetId, centerX, centerY, radiusPx)) return;
  context.beginPath();
  context.arc(centerX, centerY, radiusPx, 0, Math.PI * 2);
  context.fillStyle = PLANET_COLORS[planetId];
  context.fill();
}

export function renderPlanets(context, camera, width, height) {
  for (const planet of PLANETS) {
    const centerX = worldToScreenX(camera, planet.distanceFromSunKm, width);
    const radiusPx = bodyDiameterPx(planet.diameterKm) / 2;
    if (!isVisibleOnScreen(centerX, visualExtentRadiusPx(planet.id, radiusPx), width)) continue;
    drawPlanet(context, planet.id, centerX, height / 2, radiusPx);
  }
}
