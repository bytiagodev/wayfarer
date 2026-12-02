import { MESSAGES } from "./data/planets.js";
import { nextStopPlanet } from "./arrival.js";
import { formatDistanceFromSun, formatNextStop, formatSpeed, formatSunlightAge } from "./format.js";

export const HUD_REFRESH_INTERVAL_SECONDS = 0.1;
export const MESSAGE_VISIBLE_MILLISECONDS = 6000;

function createTextWriter(element) {
  let lastText = null;
  return (text) => {
    if (text === lastText) return;
    lastText = text;
    element.textContent = text;
  };
}

export function createHud({ hudElement, announcerElement }) {
  const writeDistanceFromSun = createTextWriter(hudElement.querySelector("#hud-distance"));
  const writeNextStop = createTextWriter(hudElement.querySelector("#hud-next-stop"));
  const writeSpeed = createTextWriter(hudElement.querySelector("#hud-speed"));
  const writeSunlight = createTextWriter(hudElement.querySelector("#hud-sunlight"));
  const messageElement = hudElement.querySelector("#hud-message");

  let secondsSinceRefresh = HUD_REFRESH_INTERVAL_SECONDS;
  let messageTimer = null;

  function update(voyage, lightSpeedMultiple, deltaSeconds) {
    secondsSinceRefresh += deltaSeconds;
    if (secondsSinceRefresh < HUD_REFRESH_INTERVAL_SECONDS) return;
    secondsSinceRefresh = 0;
    writeDistanceFromSun(formatDistanceFromSun(voyage.positionKm));
    writeNextStop(formatNextStop(nextStopPlanet(voyage), voyage.positionKm));
    writeSpeed(formatSpeed(lightSpeedMultiple));
    writeSunlight(formatSunlightAge(voyage.positionKm));
  }

  function showMessage(messageId) {
    const text = MESSAGES[messageId];
    clearTimeout(messageTimer);
    messageElement.textContent = text;
    messageElement.classList.add("hud__message--visible");
    announcerElement.textContent = text;
    messageTimer = setTimeout(() => {
      messageElement.classList.remove("hud__message--visible");
    }, MESSAGE_VISIBLE_MILLISECONDS);
  }

  return { update, showMessage };
}
