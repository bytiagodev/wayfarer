export function createOnboarding({ titleElement, hud }) {
  let dismissed = true;

  function show() {
    dismissed = false;
    titleElement.classList.remove("title--gone");
    hud.showMessage("departure", { stay: true });
  }

  function dismiss() {
    titleElement.classList.add("title--gone");
    if (dismissed) return;
    dismissed = true;
    hud.clearMessage();
  }

  return { show, dismiss, isDismissed: () => dismissed };
}
