import { createCanvasSurface } from "./canvas.js";
import { startLoop } from "./loop.js";
import { createStarfield, starScrollSpeedPxPerSecond } from "./starfield.js";
import { renderPlanets } from "./planets.js";
import { createCamera, worldToScreenX } from "./camera.js";
import { KM_PER_PIXEL } from "./scale.js";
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
let voyage = createVoyageState();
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

const onboarding = createOnboarding({
  hudElement,
  announcerElement: document.getElementById("announcer"),
});

function onArrival(stopId) {
  if (stopId === EDGE_STOP_ID) card.openEdgeNote();
  else card.open(stopId);
}

function refreshControls() {
  const atEdge = hasReachedEdge(voyage);
  throttleReadout.textContent =
    voyage.phase === PHASE_AUTOPILOT ? AUTOPILOT_READOUT : formatThrottleStep(throttleIndex);
  throttleDownButton.disabled = !canStepDown(throttleIndex);
  throttleUpButton.disabled = atEdge || !canStepUp(throttleIndex);
  nextStopButton.disabled = atEdge;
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
  nextStopRequested = true;
}

function startOver() {
  voyage = createVoyageState();
  voyageEventsState = createVoyageEventsState();
  currentLightSpeedMultiple = 0;
  nextStopRequested = false;
  camera.positionKm = voyage.positionKm;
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

throttleUpButton.addEventListener("click", () => requestThrottleChange(1));
throttleDownButton.addEventListener("click", () => requestThrottleChange(-1));
nextStopButton.addEventListener("click", requestNextStop);

window.addEventListener("keydown", (event) => {
  if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
  if (isTypingTarget(document.activeElement)) return;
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

setThrottleIndex(throttleIndex);
onboarding.show();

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
  renderSun(context, camera, width, height);
  renderPlanets(context, camera, width, height);
  renderShip(context, {
    anchorX: worldToScreenX(camera, camera.positionKm, width),
    centerY: height / 2,
    thrustLevel: speedLevel(currentLightSpeedMultiple),
    timeSeconds: elapsedSeconds,
    reducedMotion,
  });
}

startLoop({ update, render });
