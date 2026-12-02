import { MESSAGES } from "./data/planets.js";

export function createOnboarding({ hudElement, announcerElement }) {
  const lineElement = document.createElement("p");
  lineElement.className = "onboarding";
  lineElement.textContent = MESSAGES.departure;
  lineElement.setAttribute("aria-hidden", "true");
  hudElement.append(lineElement);

  let dismissed = false;

  function setDismissed(nextDismissed) {
    dismissed = nextDismissed;
    lineElement.classList.toggle("onboarding--dismissed", dismissed);
  }

  function show() {
    setDismissed(false);
    announcerElement.textContent = MESSAGES.departure;
  }

  function dismiss() {
    setDismissed(true);
  }

  return { show, dismiss, isDismissed: () => dismissed };
}
