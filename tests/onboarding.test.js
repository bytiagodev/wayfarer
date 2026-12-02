import { test } from "node:test";
import assert from "node:assert/strict";
import {
  createOnboardingState,
  dismissOnboarding,
  restartOnboarding,
} from "../src/onboarding.js";

test("the onboarding line starts visible", () => {
  assert.equal(createOnboardingState().visible, true);
});

test("the first action dismisses the line and dismissal stays dismissed", () => {
  const dismissed = dismissOnboarding(createOnboardingState());
  assert.equal(dismissed.visible, false);
  assert.equal(dismissOnboarding(dismissed).visible, false);
});

test("a restart after Start over shows the line again", () => {
  const dismissed = dismissOnboarding(createOnboardingState());
  assert.equal(restartOnboarding(dismissed).visible, true);
});
