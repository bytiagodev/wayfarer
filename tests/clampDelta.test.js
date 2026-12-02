import { test } from "node:test";
import assert from "node:assert/strict";
import { clampDeltaSeconds } from "../src/clampDelta.js";

test("passes through a delta below the maximum", () => {
  assert.equal(clampDeltaSeconds(0.016, 0.1), 0.016);
});

test("clamps a long hidden-tab delta to the maximum", () => {
  assert.equal(clampDeltaSeconds(30, 0.1), 0.1);
});

test("never returns a negative delta", () => {
  assert.equal(clampDeltaSeconds(-1, 0.1), 0);
});
