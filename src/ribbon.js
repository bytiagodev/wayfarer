import { PLANETS } from "./data/planets.js";
import { EDGE_OF_THE_MAP_KM } from "./scale.js";

const RIBBON_DOT_MIN_FRACTION_CHANGE = 0.0005;

export const RIBBON_END_KM = EDGE_OF_THE_MAP_KM;

export function ribbonFraction(positionKm) {
  const fraction = positionKm / RIBBON_END_KM;
  return Math.min(1, Math.max(0, fraction));
}

export function createRibbon({ hudElement }) {
  const ribbonElement = document.createElement("div");
  ribbonElement.className = "ribbon";
  ribbonElement.setAttribute("aria-hidden", "true");

  const lineElement = document.createElement("div");
  lineElement.className = "ribbon__line";
  ribbonElement.append(lineElement);

  for (const planet of PLANETS) {
    const tickElement = document.createElement("div");
    tickElement.className = "ribbon__tick";
    tickElement.style.left = `${ribbonFraction(planet.distanceFromSunKm) * 100}%`;
    tickElement.title = planet.name;
    ribbonElement.append(tickElement);
  }

  const shipDotElement = document.createElement("div");
  shipDotElement.className = "ribbon__ship";
  ribbonElement.append(shipDotElement);

  hudElement.append(ribbonElement);

  let shownFraction = null;

  function update(positionKm) {
    const fraction = ribbonFraction(positionKm);
    if (shownFraction !== null && Math.abs(fraction - shownFraction) < RIBBON_DOT_MIN_FRACTION_CHANGE) return;
    shownFraction = fraction;
    shipDotElement.style.left = `${fraction * 100}%`;
  }

  return { update };
}
