import { PLANETS } from "./data/planets.js";
import { EDGE_OF_THE_MAP_KM } from "./scale.js";

const RIBBON_DOT_MIN_FRACTION_CHANGE = 0.0005;

export const RIBBON_END_KM = EDGE_OF_THE_MAP_KM;

export function ribbonFraction(positionKm) {
  const fraction = positionKm / RIBBON_END_KM;
  return Math.min(1, Math.max(0, fraction));
}

const NAMED_FROM_FRACTION = 0.1;

export function createRibbon({ hudElement }) {
  const ribbonElement = document.createElement("div");
  ribbonElement.className = "ribbon";
  ribbonElement.setAttribute("aria-hidden", "true");

  for (const planet of PLANETS) {
    const fraction = ribbonFraction(planet.distanceFromSunKm);
    const tickElement = document.createElement("span");
    tickElement.style.left = `${fraction * 100}%`;
    ribbonElement.append(tickElement);
    // The first four planets are too close together to name.
    if (fraction < NAMED_FROM_FRACTION) continue;
    const nameElement = document.createElement("b");
    nameElement.style.left = `${fraction * 100}%`;
    nameElement.textContent = planet.name;
    ribbonElement.append(nameElement);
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
