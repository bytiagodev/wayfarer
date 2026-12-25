import { PLANETS, MESSAGES } from "./data/planets.js";
import {
  formatDistanceFromSun,
  formatDiameter,
  formatSolarDay,
  formatYear,
  formatTemperature,
  formatMoons,
} from "./format.js";

function createElement(tagName, className, text) {
  const element = document.createElement(tagName);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function findPlanet(planetId) {
  return PLANETS.find((candidate) => candidate.id === planetId);
}

export function cardRows(planet) {
  return [
    ["Distance from Sun", formatDistanceFromSun(planet.distanceFromSunKm)],
    ["Diameter", formatDiameter(planet.diameterKm)],
    ["Day, sunrise to sunrise", formatSolarDay(planet.solarDayHours)],
    ["Year", formatYear(planet.orbitalPeriodDays)],
    ["Mean temperature", formatTemperature(planet.meanTemperatureCelsius, planet.temperatureNote)],
    ["Moons", formatMoons(planet.moonCount)],
  ];
}

function buildDataList(planet) {
  const list = createElement("dl", "card__data");
  for (const [label, value] of cardRows(planet)) {
    const row = createElement("div", "card__row");
    row.append(createElement("dt", "card__label", label), createElement("dd", "card__value", value));
    list.append(row);
  }
  return list;
}

const EDGE_CARD_ID = "edge";

export function createCard({ cardElement, reopenButton, announcerElement, onStartOver, returnFocusTo }) {
  let openCardId = null;
  let closedByVisitorId = null;

  function setReopen(planetId) {
    closedByVisitorId = planetId;
    reopenButton.hidden = !planetId;
    if (planetId) reopenButton.textContent = `Show ${findPlanet(planetId).name}`;
  }

  function close() {
    setReopen(null);
    if (openCardId === null) return;
    const hadFocus = cardElement.contains(document.activeElement);
    openCardId = null;
    cardElement.classList.remove("card--open");
    cardElement.inert = true;
    cardElement.setAttribute("aria-hidden", "true");
    if (hadFocus) returnFocusTo.focus({ preventScroll: true });
  }

  function closeByVisitor() {
    const planetId = openCardId;
    if (planetId === null || planetId === EDGE_CARD_ID) return;
    const hadFocus = cardElement.contains(document.activeElement);
    close();
    setReopen(planetId);
    if (hadFocus) reopenButton.focus({ preventScroll: true });
  }

  function show(cardId, headingText, bodyChildren, announcement, footer = null) {
    setReopen(null);
    const heading = createElement("h2", "card__heading", headingText);
    heading.id = "card-heading";
    const header = createElement("header", "card__header");
    header.append(heading);
    if (cardId !== EDGE_CARD_ID) {
      const closeButton = createElement("button", "card__close", "×");
      closeButton.type = "button";
      closeButton.setAttribute("aria-label", `Close ${headingText} card`);
      closeButton.addEventListener("click", closeByVisitor);
      header.append(closeButton);
    }
    // A box that scrolls needs keyboard focus of its own.
    const body = createElement("div", "card__body");
    body.tabIndex = 0;
    body.setAttribute("role", "region");
    body.setAttribute("aria-labelledby", heading.id);
    body.append(...bodyChildren);
    cardElement.replaceChildren(header, body, ...(footer ? [footer] : []));
    cardElement.setAttribute("aria-labelledby", heading.id);
    cardElement.inert = false;
    cardElement.removeAttribute("aria-hidden");
    cardElement.classList.add("card--open");
    openCardId = cardId;
    announcerElement.textContent = announcement;
  }

  function open(planetId) {
    const planet = findPlanet(planetId);
    if (!planet) return;
    const photo = createElement("span", "visually-hidden");
    photo.setAttribute("role", "img");
    photo.setAttribute("aria-label", planet.image.alt);
    const lines = [...planet.copy, planet.fact].map((line) => createElement("p", "card__line", line));
    const credit = createElement("p", "card__credit", `Photo: ${planet.image.credit}`);
    show(planetId, planet.name, [photo, ...lines, buildDataList(planet), credit], `Arrived at ${planet.name}.`);
  }

  function openEdgeNote() {
    const lines = MESSAGES.edgeOfTheMap.map((line) => createElement("p", "card__line", line));
    const startOverButton = createElement("button", "button button--go card__action", "Start over");
    startOverButton.type = "button";
    startOverButton.addEventListener("click", () => onStartOver());
    show(EDGE_CARD_ID, "Edge of the map", lines, "Reached the edge of the map.", startOverButton);
    startOverButton.focus({ preventScroll: true });
  }

  reopenButton.addEventListener("click", () => {
    open(closedByVisitorId);
    cardElement.querySelector(".card__close").focus({ preventScroll: true });
  });
  window.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeByVisitor();
  });

  cardElement.inert = true;
  cardElement.setAttribute("aria-hidden", "true");

  return { open, openEdgeNote, close, isOpen: () => openCardId !== null, openCardId: () => openCardId };
}
