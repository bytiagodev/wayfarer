import { MESSAGES } from "./data/planets.js";
import { STOPS } from "./arrival.js";
import { formatKm, formatSunlightAge, distanceToPlanetKm } from "./format.js";

export const HUD_REFRESH_INTERVAL_SECONDS = 0.1;
export const MESSAGE_VISIBLE_MILLISECONDS = 7000;

function writeText(element, text) {
  if (element.textContent !== text) element.textContent = text;
}

// The sign lists the next stop, the one after it, and Neptune while it is still ahead.
export function signStops(nextStopIndex) {
  const neptuneIndex = STOPS.length - 2;
  const indexes = [nextStopIndex, nextStopIndex + 1, Math.max(neptuneIndex, nextStopIndex)];
  return [...new Set(indexes)].filter((index) => index < STOPS.length).map((index) => STOPS[index]);
}

export function createHud({ hudElement, announcerElement }) {
  const signElement = hudElement.querySelector("#sign");
  const distanceElement = hudElement.querySelector("#hud-distance");
  const sunlightElement = hudElement.querySelector("#hud-sunlight");
  const messageElement = hudElement.querySelector("#hud-message");
  const rows = [0, 1, 2].map(() => {
    const row = document.createElement("div");
    row.append(document.createElement("dt"), document.createElement("dd"));
    signElement.append(row);
    return row;
  });

  let secondsSinceRefresh = HUD_REFRESH_INTERVAL_SECONDS;
  let messageTimer = null;

  function update(voyage, deltaSeconds) {
    secondsSinceRefresh += deltaSeconds;
    if (secondsSinceRefresh < HUD_REFRESH_INTERVAL_SECONDS) return;
    secondsSinceRefresh = 0;
    const stops = signStops(voyage.nextStopIndex);
    signElement.hidden = stops.length === 0;
    rows.forEach((row, index) => {
      const stop = stops[index];
      row.hidden = !stop;
      row.style.display = stop ? "" : "none";
      if (!stop) return;
      writeText(row.firstChild, stop.name);
      writeText(row.lastChild, formatKm(distanceToPlanetKm(voyage.positionKm, stop)));
    });
    writeText(distanceElement, `You are ${formatKm(voyage.positionKm)} from the Sun.`);
    writeText(sunlightElement, formatSunlightAge(voyage.positionKm));
  }

  function clearMessage() {
    clearTimeout(messageTimer);
    messageElement.classList.remove("hud__message--visible");
  }

  function showMessage(messageId, { stay = false } = {}) {
    clearMessage();
    messageElement.textContent = MESSAGES[messageId];
    messageElement.classList.add("hud__message--visible");
    announcerElement.textContent = MESSAGES[messageId];
    if (!stay) messageTimer = setTimeout(clearMessage, MESSAGE_VISIBLE_MILLISECONDS);
  }

  return { update, showMessage, clearMessage };
}
