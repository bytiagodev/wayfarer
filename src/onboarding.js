import { MESSAGES } from "./data/planets.js";

export function createOnboardingState() {
  return { visible: true };
}

export function dismissOnboarding(state) {
  return { visible: false };
}

export function restartOnboarding() {
  return createOnboardingState();
}

export function createOnboarding({ hudElement, announcerElement }) {
  const lineElement = document.createElement("p");
  lineElement.className = "onboarding";
  lineElement.textContent = MESSAGES.departure;
  lineElement.setAttribute("aria-hidden", "true");
  hudElement.append(lineElement);

  let state = createOnboardingState();

  function applyState(nextState) {
    state = nextState;
    lineElement.classList.toggle("onboarding--dismissed", !state.visible);
  }

  function show() {
    applyState(restartOnboarding());
    announcerElement.textContent = MESSAGES.departure;
  }

  function dismiss() {
    applyState(dismissOnboarding(state));
  }

  function restoreDismissed() {
    applyState(dismissOnboarding(state));
  }

  return { show, dismiss, restoreDismissed, isDismissed: () => !state.visible };
}
