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

const IMAGE_SIZE_PX = 480;
const imagePromiseByPlanetId = new Map();

function findPlanet(planetId) {
  return PLANETS.find((candidate) => candidate.id === planetId);
}

export function preloadPlanetImage(planetId) {
  const cachedPromise = imagePromiseByPlanetId.get(planetId);
  if (cachedPromise) return cachedPromise;
  const planet = findPlanet(planetId);
  if (!planet || !planet.image) return Promise.resolve(null);

  const promise = new Promise((resolve) => {
    const image = new Image();
    image.className = "card__image";
    image.width = IMAGE_SIZE_PX;
    image.height = IMAGE_SIZE_PX;
    image.alt = planet.image.alt;
    image.decoding = "async";
    image.addEventListener("load", () => resolve(image), { once: true });
    image.addEventListener(
      "error",
      () => {
        imagePromiseByPlanetId.delete(planetId);
        resolve(null);
      },
      { once: true },
    );
    image.src = planet.image.path;
  });
  imagePromiseByPlanetId.set(planetId, promise);
  return promise;
}

export function cardRows(planet) {
  return [
    ["Distance from Sun", formatDistanceFromSun(planet.distanceFromSunKm)],
    ["Diameter", formatDiameter(planet.diameterKm)],
    ["Day (solar day)", formatSolarDay(planet.solarDayHours)],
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

export function createCard({ cardElement, announcerElement, onStartOver }) {
  let openCardId = null;

  function close() {
    if (openCardId === null) return;
    openCardId = null;
    cardElement.classList.remove("card--open");
    cardElement.inert = true;
    cardElement.setAttribute("aria-hidden", "true");
  }

  function open(planetId) {
    const planet = findPlanet(planetId);
    if (!planet) return;

    const heading = createElement("h2", "card__heading", planet.name);
    heading.id = "card-heading";

    const closeButton = createElement("button", "card__close", "×");
    closeButton.type = "button";
    closeButton.setAttribute("aria-label", `Close ${planet.name} card`);
    closeButton.addEventListener("click", close);

    const header = createElement("header", "card__header");
    header.append(heading, closeButton);

    const imageSlot = createElement("div", "card__image-slot");
    imageSlot.hidden = true;

    const copy = createElement("div", "card__copy");
    for (const line of planet.copy) copy.append(createElement("p", "card__line", line));

    const fact = createElement("div", "card__fact");
    fact.append(
      createElement("p", "card__fact-label", "Surprising fact"),
      createElement("p", "card__fact-text", planet.fact),
    );

    preloadPlanetImage(planetId).then((image) => {
      if (!image || openCardId !== planetId || !imageSlot.isConnected) return;
      imageSlot.replaceChildren(image, createElement("p", "card__image-credit", planet.image.credit));
      imageSlot.hidden = false;
    });

    cardElement.replaceChildren(header, imageSlot, buildDataList(planet), copy, fact);
    cardElement.setAttribute("aria-labelledby", heading.id);
    cardElement.scrollTop = 0;
    cardElement.inert = false;
    cardElement.removeAttribute("aria-hidden");
    cardElement.classList.add("card--open");
    openCardId = planetId;
    announcerElement.textContent = `Arrived at ${planet.name}.`;
  }

  function openEdgeNote() {
    const heading = createElement("h2", "card__heading", "Edge of the map");
    heading.id = "card-heading";

    const header = createElement("header", "card__header");
    header.append(heading);

    const copy = createElement("div", "card__copy");
    for (const line of MESSAGES.edgeOfTheMap) copy.append(createElement("p", "card__line", line));

    const startOverButton = createElement("button", "card__action", "Start over");
    startOverButton.type = "button";
    startOverButton.addEventListener("click", () => onStartOver());

    cardElement.replaceChildren(header, copy, startOverButton);
    cardElement.setAttribute("aria-labelledby", heading.id);
    cardElement.scrollTop = 0;
    cardElement.inert = false;
    cardElement.removeAttribute("aria-hidden");
    cardElement.classList.add("card--open");
    openCardId = EDGE_CARD_ID;
    announcerElement.textContent = "Reached the edge of the map.";
    startOverButton.focus({ preventScroll: true });
  }

  window.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && openCardId !== EDGE_CARD_ID) close();
  });

  cardElement.inert = true;
  cardElement.setAttribute("aria-hidden", "true");

  return { open, openEdgeNote, close, isOpen: () => openCardId !== null, openCardId: () => openCardId };
}
