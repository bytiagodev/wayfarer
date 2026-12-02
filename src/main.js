import { createCanvasSurface } from "./canvas.js";
import { startLoop } from "./loop.js";
import { createStarfield, starScrollSpeedPxPerSecond } from "./starfield.js";
import { renderPlanets } from "./planets.js";
import { createCamera, worldToScreenX } from "./camera.js";
import { framingTarget, easeFraming, isNarrowScreen } from "./framing.js";
import { sessionStorageOrNull, readStoredVoyage, writeStoredVoyage, clearStoredVoyage, restoredVoyageState } from "./persistence.js";
import { visualExtentRadiusPx } from "./planets.js";
import { KM_PER_PIXEL, bodyDiameterPx } from "./scale.js";
import { renderShip } from "./ship.js";
import { renderSun, departurePositionKm } from "./sun.js";
import {
  advanceVoyage,
  createVoyageState,
  shouldPreloadNextStop,
  nextStop,
  canStartAutopilot,
  startAutopilot,
  cancelAutopilot,
  jumpToNextStop,
  hasReachedEdge,
  EDGE_STOP_ID,
  STOPS,
  PHASE_BRAKING,
  PHASE_ORBITING,
  PHASE_AUTOPILOT,
} from "./arrival.js";
import { createCard, preloadPlanetImage } from "./card.js";
import { createHud } from "./hud.js";
import { createOnboarding } from "./onboarding.js";
import { createRibbon } from "./ribbon.js";
import { createVoyageEventsState, detectVoyageEvents } from "./voyageEvents.js";
import {
  INITIAL_THROTTLE_INDEX,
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

const AUTOPILOT_READOUT = "Autopilot";

const spaceColor = getComputedStyle(document.documentElement)
  .getPropertyValue("--color-space")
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

const card = createCard({
  cardElement: document.getElementById("card"),
  announcerElement: document.getElementById("announcer"),
  onStartOver: startOver,
});

const hudElement = document.getElementById("hud");

const hud = createHud({
  hudElement,
  announcerElement: document.getElementById("announcer"),
});

const ribbon = createRibbon({ hudElement });

const topClearanceElement = hudElement.querySelector(".hud__readout");

const onboarding = createOnboarding({
  hudElement,
  announcerElement: document.getElementById("announcer"),
});

function onArrival(stopId) {
  if (stopId === EDGE_STOP_ID) card.openEdgeNote();
  else card.open(stopId);
}

function setUnavailable(button, unavailable) {
  button.setAttribute("aria-disabled", unavailable ? "true" : "false");
}

function refreshControls() {
  const atEdge = hasReachedEdge(voyage);
  const readoutText =
    voyage.phase === PHASE_AUTOPILOT ? AUTOPILOT_READOUT : formatThrottleStep(throttleIndex);
  if (throttleReadout.textContent !== readoutText) throttleReadout.textContent = readoutText;
  setUnavailable(throttleDownButton, !canStepDown(throttleIndex));
  setUnavailable(throttleUpButton, atEdge || !canStepUp(throttleIndex));
  setUnavailable(nextStopButton, atEdge);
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
  if (restored.onboardingDismissed) onboarding.restoreDismissed();
  else onboarding.show();
  if (restored.openCardId === EDGE_STOP_ID) card.openEdgeNote();
  else if (restored.openCardId) card.open(restored.openCardId);
}

setThrottleIndex(throttleIndex);
if (restored) restoreVoyage();
else onboarding.show();

function orbitedBody() {
  if (voyage.phase !== PHASE_ORBITING || !card.isOpen()) return null;
  const stop = STOPS[voyage.nextStopIndex - 1];
  if (!stop || stop.isEdge) return null;
  const radiusPx = bodyDiameterPx(stop.diameterKm) / 2;
  return { distanceFromSunKm: stop.distanceFromSunKm, extentRadiusPx: visualExtentRadiusPx(stop.id, radiusPx) };
}

function updateFraming(deltaSeconds) {
  const { width, height } = surface;
  if (!(width > 0)) return;
  const cardOpen = card.isOpen();
  const asSheet = cardOpen && isNarrowScreen(width);
  const cardElement = document.getElementById("card");
  const target = framingTarget({
    widthPx: width,
    heightPx: height,
    positionKm: voyage.positionKm,
    kmPerPixel: KM_PER_PIXEL,
    body: orbitedBody(),
    cardLeftPx: cardOpen && !asSheet ? cardElement.offsetLeft : null,
    sheetTopPx: asSheet ? cardElement.offsetTop : null,
    topClearancePx: topClearanceElement.offsetTop + topClearanceElement.offsetHeight,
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
  }
  if (shouldPreloadNextStop(voyage)) preloadPlanetImage(nextStop(voyage).id);
  const detection = detectVoyageEvents(
    voyageEventsState,
    previousPositionKm,
    voyage.positionKm,
    currentLightSpeedMultiple,
  );
  voyageEventsState = detection.state;
  updateFraming(deltaSeconds);
  for (const eventId of detection.events) hud.showMessage(eventId);
  hud.update(voyage, currentLightSpeedMultiple, deltaSeconds);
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
