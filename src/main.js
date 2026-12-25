import { createCanvasSurface } from "./canvas.js";
import { startLoop } from "./loop.js";
import { createStarfield, starScrollSpeedPxPerSecond } from "./starfield.js";
import { renderPlanets, visualExtentRadiusPx } from "./planets.js";
import { createCamera, worldToScreenX } from "./camera.js";
import { framingTarget, easeFraming, isNarrowScreen } from "./framing.js";
import {
  sessionStorageOrNull,
  readStoredVoyage,
  writeStoredVoyage,
  clearStoredVoyage,
  restoredVoyageState,
} from "./persistence.js";
import { KM_PER_PIXEL, bodyDiameterPx, lightSpeedMultipleToKmPerSecond } from "./scale.js";
import { formatDuration } from "./format.js";
import { loadPhoto } from "./photos.js";
import { MAGNIFIER_GAP_PX, MAGNIFIER_LABEL_PX, magnifierDiameterPx, needsMagnifier, renderMagnifier } from "./magnifier.js";
import { SHIP_WIDTH_PX, renderShip } from "./ship.js";
import { renderSun, departurePositionKm } from "./sun.js";
import {
  advanceVoyage,
  createVoyageState,
  nextStop,
  canStartAutopilot,
  startAutopilot,
  cancelAutopilot,
  jumpToNextStop,
  hasReachedEdge,
  EDGE_STOP_ID,
  STOPS,
  ORBIT_MARGIN_PX,
  orbitPositionKm,
  PHASE_CRUISING,
  PHASE_BRAKING,
  PHASE_ORBITING,
  PHASE_AUTOPILOT,
} from "./arrival.js";
import { createCard } from "./card.js";
import { createHud } from "./hud.js";
import { createOnboarding } from "./onboarding.js";
import { createRibbon } from "./ribbon.js";
import { createVoyageEventsState, detectVoyageEvents } from "./voyageEvents.js";
import {
  INITIAL_THROTTLE_INDEX,
  THROTTLE_STEPS_C,
  stepUp,
  stepDown,
  canStepUp,
  canStepDown,
  nearestStepIndex,
  targetLightSpeedMultiple,
  formatThrottleStep,
  speedLevel,
  isTypingTarget,
} from "./throttle.js";

const SCENE_MARGIN_PX = 16;
const SHORT_SCREEN_PX = 480;
const RIBBON_SPACE_PX = 56;

const spaceColor = getComputedStyle(document.documentElement)
  .getPropertyValue("--space")
  .trim();

const surface = createCanvasSurface(document.getElementById("space"));
const starfield = createStarfield();
const camera = createCamera({ positionKm: departurePositionKm(), kmPerPixel: KM_PER_PIXEL });

const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
let reducedMotion = reducedMotionQuery.matches;
reducedMotionQuery.addEventListener("change", (event) => {
  reducedMotion = event.matches;
});

const throttleDownButton = document.getElementById("throttle-down");
const throttleUpButton = document.getElementById("throttle-up");
const throttleReadout = document.getElementById("throttle-readout");
const nextStopButton = document.getElementById("next-stop");

let throttleIndex = INITIAL_THROTTLE_INDEX;
const voyageStorage = sessionStorageOrNull(window);
const restored = readStoredVoyage(voyageStorage);
let voyage = restored ? restoredVoyageState(restored) : createVoyageState();
let framing = null;
let voyageEventsState = createVoyageEventsState();
let currentLightSpeedMultiple = 0;
let starScrollPx = 0;
let elapsedSeconds = 0;
let nextStopRequested = false;

const cardElement = document.getElementById("card");

const card = createCard({
  cardElement,
  reopenButton: document.getElementById("reopen"),
  announcerElement: document.getElementById("announcer"),
  onStartOver: startOver,
  returnFocusTo: nextStopButton,
});

const hudElement = document.getElementById("hud");

const hud = createHud({
  hudElement,
  announcerElement: document.getElementById("announcer"),
});

const ribbon = createRibbon({ hudElement });

const topClearanceElement = document.getElementById("sign");

const titleElement = document.getElementById("title");
const onboarding = createOnboarding({ titleElement, hud });

const controlsElement = hudElement.querySelector(".controls");
const etaElement = document.getElementById("eta");
const gaugeElement = document.getElementById("gauge");
const gaugeParts = THROTTLE_STEPS_C.slice(1).map(() => gaugeElement.appendChild(document.createElement("i")));
let magnifier = { diameterPx: 0, opacity: 0 };

function loadPhotosAround() {
  for (const stop of [STOPS[voyage.nextStopIndex - 1], nextStop(voyage)]) {
    if (stop && !stop.isEdge) loadPhoto(stop.id);
  }
}

function onArrival(stopId) {
  if (stopId === EDGE_STOP_ID) card.openEdgeNote();
  else card.open(stopId);
}

function setUnavailable(button, unavailable) {
  button.setAttribute("aria-disabled", unavailable ? "true" : "false");
}

function etaText() {
  const stop = nextStop(voyage);
  const speedKmPerSecond = lightSpeedMultipleToKmPerSecond(targetLightSpeedMultiple(throttleIndex));
  if (!stop || voyage.phase !== PHASE_CRUISING || !(speedKmPerSecond > 0)) return "";
  const name = stop.isEdge ? "The edge" : stop.name;
  return `${name} in ${formatDuration((orbitPositionKm(stop) - voyage.positionKm) / speedKmPerSecond)}`;
}

function refreshControls() {
  const atEdge = hasReachedEdge(voyage);
  const onAutopilot = voyage.phase === PHASE_AUTOPILOT;
  const braking = voyage.phase === PHASE_BRAKING;
  const stop = nextStop(voyage);
  const stopName = stop?.isEdge ? "the edge" : stop?.name;
  let readoutText = formatThrottleStep(throttleIndex);
  if (onAutopilot) readoutText = `Flying to ${stopName}`;
  if (braking) readoutText = `Stopping at ${stopName}`;
  if (throttleReadout.textContent !== readoutText) throttleReadout.textContent = readoutText;
  const eta = etaText();
  if (etaElement.textContent !== eta) etaElement.textContent = eta;
  const litParts = onAutopilot || braking ? nearestStepIndex(currentLightSpeedMultiple) : throttleIndex;
  gaugeParts.forEach((part, index) => part.classList.toggle("on", index < litParts));
  setUnavailable(throttleDownButton, braking || !(onAutopilot || canStepDown(throttleIndex)));
  setUnavailable(throttleUpButton, braking || atEdge || !(onAutopilot || canStepUp(throttleIndex)));
  setUnavailable(nextStopButton, atEdge || onAutopilot || braking);
}

function setThrottleIndex(nextIndex) {
  throttleIndex = nextIndex;
  refreshControls();
}

function requestThrottleChange(direction) {
  onboarding.dismiss();
  if (voyage.phase === PHASE_BRAKING || hasReachedEdge(voyage)) return;
  if (voyage.phase === PHASE_AUTOPILOT) {
    voyage = cancelAutopilot(voyage);
    throttleIndex = nearestStepIndex(voyage.lightSpeedMultiple);
  }
  const nextIndex = direction > 0 ? stepUp(throttleIndex) : stepDown(throttleIndex);
  if (voyage.phase === PHASE_ORBITING && nextIndex > throttleIndex) card.close();
  setThrottleIndex(nextIndex);
  if (direction > 0 && nextIndex === 1 && voyage.nextStopIndex === 0) hud.showMessage("firstStep");
}

function requestNextStop() {
  onboarding.dismiss();
  if (hasReachedEdge(voyage)) return;
  nextStopRequested = true;
}

function startOver() {
  voyage = createVoyageState();
  voyageEventsState = createVoyageEventsState();
  currentLightSpeedMultiple = 0;
  nextStopRequested = false;
  camera.positionKm = voyage.positionKm;
  clearStoredVoyage(voyageStorage);
  card.close();
  setThrottleIndex(INITIAL_THROTTLE_INDEX);
  onboarding.show();
  loadPhotosAround();
  nextStopButton.focus({ preventScroll: true });
}

function consumeNextStopRequest() {
  nextStopRequested = false;
  if (!canStartAutopilot(voyage)) return null;
  if (voyage.phase === PHASE_ORBITING) card.close();
  if (reducedMotion) return jumpToNextStop(voyage);
  voyage = startAutopilot(voyage);
  refreshControls();
  return null;
}

function onUnlessUnavailable(button, action) {
  button.addEventListener("click", () => {
    if (button.getAttribute("aria-disabled") === "true") return;
    action();
  });
}

onUnlessUnavailable(throttleUpButton, () => requestThrottleChange(1));
onUnlessUnavailable(throttleDownButton, () => requestThrottleChange(-1));
onUnlessUnavailable(nextStopButton, requestNextStop);

window.addEventListener("keydown", (event) => {
  if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
  if (isTypingTarget(document.activeElement)) return;
  if (event.target.closest?.("a, button") && (event.key === "Enter" || event.key === " ")) return;
  if (event.key === "ArrowUp" || event.key === "w" || event.key === "W") {
    requestThrottleChange(1);
    event.preventDefault();
  } else if (event.key === "ArrowDown" || event.key === "s" || event.key === "S") {
    requestThrottleChange(-1);
    event.preventDefault();
  } else if (event.key === "n" || event.key === "N") {
    requestNextStop();
    event.preventDefault();
  }
});

function saveVoyage() {
  writeStoredVoyage(voyageStorage, {
    voyage,
    openCardId: card.openCardId(),
    onboardingDismissed: onboarding.isDismissed(),
  });
}

window.addEventListener("pagehide", saveVoyage);
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden") saveVoyage();
});

function restoreVoyage() {
  if (restored.onboardingDismissed) onboarding.dismiss();
  else onboarding.show();
  if (restored.openCardId === EDGE_STOP_ID) card.openEdgeNote();
  else if (restored.openCardId) card.open(restored.openCardId);
}

setThrottleIndex(throttleIndex);
loadPhotosAround();
if (restored) restoreVoyage();
else onboarding.show();

function orbitedStop() {
  if (voyage.phase !== PHASE_ORBITING) return null;
  const stop = STOPS[voyage.nextStopIndex - 1];
  return stop && !stop.isEdge ? stop : null;
}

function updateMagnifier(stop, deltaSeconds, spaces) {
  const diameterPx = needsMagnifier(stop) ? Math.max(...spaces.map(magnifierDiameterPx)) : 0;
  const step = reducedMotion ? 1 : deltaSeconds / 0.4;
  magnifier = { diameterPx, opacity: diameterPx ? Math.min(1, magnifier.opacity + step) : 0 };
  return diameterPx;
}

// On a phone held sideways the magnified view goes to the right of the sign and the buttons.
function spaceBesideControls(rightPx, centerYPx) {
  const leftPx = Math.max(topClearanceElement.getBoundingClientRect().right, controlsElement.getBoundingClientRect().right);
  const abovePx = centerYPx - SCENE_MARGIN_PX;
  const belowPx = surface.height - RIBBON_SPACE_PX - MAGNIFIER_LABEL_PX - centerYPx;
  return {
    freeWidthPx: rightPx - leftPx - 2 * SCENE_MARGIN_PX,
    freeHeightPx: 2 * Math.min(abovePx, belowPx),
  };
}

function updateFraming(deltaSeconds) {
  const { width, height } = surface;
  if (!(width > 0)) return;
  const cardOpen = card.isOpen();
  const narrow = isNarrowScreen(width, height);
  const asSheet = cardOpen && narrow;
  const stop = orbitedStop();
  const aboveTitle = narrow && !cardOpen && !onboarding.isDismissed();
  const topElement = topClearanceElement.parentElement;
  const signBottomPx = topElement.offsetTop + (aboveTitle ? topElement : topClearanceElement).offsetHeight;
  let floorPx = controlsElement.offsetTop;
  if (asSheet) floorPx = cardElement.offsetTop;
  if (aboveTitle) floorPx = titleElement.offsetTop;
  const rightPx = cardOpen && !asSheet ? cardElement.offsetLeft : width;
  const crowded = asSheet || aboveTitle || height <= SHORT_SCREEN_PX;
  let body = null;
  if (stop) {
    const radiusPx = bodyDiameterPx(stop.diameterKm) / 2;
    const besidePx = SHIP_WIDTH_PX + ORBIT_MARGIN_PX + 2 * radiusPx + MAGNIFIER_GAP_PX + 2 * SCENE_MARGIN_PX;
    const freeHeightPx = (narrow || crowded ? floorPx - signBottomPx : height) - 2 * (SCENE_MARGIN_PX + MAGNIFIER_LABEL_PX);
    const spaces = [{ freeWidthPx: rightPx - besidePx, freeHeightPx }];
    if (crowded && !narrow) spaces.push(spaceBesideControls(rightPx, (signBottomPx + floorPx) / 2));
    const magnifierPx = updateMagnifier(stop, deltaSeconds, spaces);
    body = {
      distanceFromSunKm: stop.distanceFromSunKm,
      extentRadiusPx: magnifierPx
        ? radiusPx + MAGNIFIER_GAP_PX + magnifierPx
        : visualExtentRadiusPx(stop.id, radiusPx),
    };
  } else {
    magnifier = { diameterPx: 0, opacity: 0 };
  }
  const target = framingTarget({
    widthPx: width,
    heightPx: height,
    positionKm: voyage.positionKm,
    kmPerPixel: KM_PER_PIXEL,
    body,
    cardLeftPx: cardOpen && !asSheet ? rightPx : null,
    sheetTopPx: crowded ? floorPx : null,
    topClearancePx: signBottomPx,
  });
  framing = easeFraming(framing, target, deltaSeconds, reducedMotion);
  camera.anchorFraction = framing.anchorPx / width;
}

function update(deltaSeconds) {
  elapsedSeconds += deltaSeconds;
  const previousPositionKm = voyage.positionKm;
  const jumpResult = nextStopRequested ? consumeNextStopRequest() : null;
  const result = jumpResult ?? advanceVoyage(voyage, targetLightSpeedMultiple(throttleIndex), deltaSeconds);
  voyage = result.state;
  camera.positionKm = voyage.positionKm;
  currentLightSpeedMultiple = voyage.lightSpeedMultiple;
  if (result.arrivedAtStopId) {
    setThrottleIndex(0);
    onArrival(result.arrivedAtStopId);
    loadPhotosAround();
  }
  const detection = detectVoyageEvents(
    voyageEventsState,
    previousPositionKm,
    voyage.positionKm,
    currentLightSpeedMultiple,
  );
  voyageEventsState = detection.state;
  updateFraming(deltaSeconds);
  for (const eventId of detection.events) hud.showMessage(eventId);
  hud.update(voyage, deltaSeconds);
  refreshControls();
  ribbon.update(voyage.positionKm);
  starScrollPx += starScrollSpeedPxPerSecond(currentLightSpeedMultiple) * deltaSeconds;
}

function render() {
  const { context, width, height } = surface;
  context.fillStyle = spaceColor;
  context.fillRect(0, 0, width, height);
  starfield.render(context, width, height, starScrollPx, reducedMotion);
  const verticalShiftPx = framing ? framing.centerYPx - height / 2 : 0;
  context.save();
  context.translate(0, verticalShiftPx);
  renderSun(context, camera, width, height);
  renderPlanets(context, camera, width, height);
  const stop = orbitedStop();
  if (stop && magnifier.opacity > 0) {
    renderMagnifier(context, {
      planetId: stop.id,
      planetX: worldToScreenX(camera, stop.distanceFromSunKm, width),
      centerY: height / 2,
      planetRadiusPx: bodyDiameterPx(stop.diameterKm) / 2,
      ...magnifier,
    });
  }
  renderShip(context, {
    anchorX: worldToScreenX(camera, camera.positionKm, width),
    centerY: height / 2,
    thrustLevel: speedLevel(currentLightSpeedMultiple),
    timeSeconds: elapsedSeconds,
    reducedMotion,
  });
  context.restore();
}

startLoop({ update, render });
