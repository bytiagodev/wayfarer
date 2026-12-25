import { bodyDiameterPx } from "./scale.js";
import { drawPlanet } from "./planets.js";

export const MAGNIFIER_MAX_DIAMETER_PX = 280;
export const MAGNIFIER_MIN_DIAMETER_PX = 96;
export const MAGNIFIED_BELOW_PX = 120;
export const MAGNIFIER_GAP_PX = 34;

export const MAGNIFIER_LABEL_PX = 22;
const LABEL_FONT = '"Overpass", system-ui, sans-serif';

export function needsMagnifier(stop) {
  return !stop.isEdge && bodyDiameterPx(stop.diameterKm) < MAGNIFIED_BELOW_PX;
}

export function magnifierDiameterPx({ freeWidthPx, freeHeightPx }) {
  const fits = Math.min(freeWidthPx, freeHeightPx, MAGNIFIER_MAX_DIAMETER_PX);
  return fits < MAGNIFIER_MIN_DIAMETER_PX ? 0 : fits;
}

export function magnification(diameterPx, planetDiameterPx) {
  const times = diameterPx / planetDiameterPx;
  return times < 10 ? times.toFixed(1).replace(/\.0$/, "") : String(Math.round(times));
}

export function renderMagnifier(context, { planetId, planetX, centerY, planetRadiusPx, diameterPx, opacity }) {
  if (!(diameterPx > 0) || !(opacity > 0)) return;
  const radiusPx = diameterPx / 2;
  const centerX = planetX + planetRadiusPx + MAGNIFIER_GAP_PX + radiusPx;
  // The two lines touch both circles.
  const lean = Math.asin((radiusPx - planetRadiusPx) / (centerX - planetX));
  context.save();
  context.globalAlpha = opacity;
  context.strokeStyle = "rgba(255, 255, 255, 0.55)";
  context.lineWidth = 1.5;
  for (const side of [-1, 1]) {
    context.beginPath();
    context.moveTo(planetX - Math.sin(lean) * planetRadiusPx, centerY + side * Math.cos(lean) * planetRadiusPx);
    context.lineTo(centerX - Math.sin(lean) * radiusPx, centerY + side * Math.cos(lean) * radiusPx);
    context.stroke();
  }
  drawPlanet(context, planetId, centerX, centerY, radiusPx);
  context.fillStyle = "#fff";
  context.font = `600 15px ${LABEL_FONT}`;
  context.textAlign = "center";
  context.fillText(`Magnified ${magnification(radiusPx, planetRadiusPx)} times`, centerX, centerY + radiusPx + MAGNIFIER_LABEL_PX);
  context.restore();
}
