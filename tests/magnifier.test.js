import { test } from "node:test";
import assert from "node:assert/strict";
import {
  needsMagnifier,
  magnifierDiameterPx,
  magnification,
  MAGNIFIER_MAX_DIAMETER_PX,
  MAGNIFIER_MIN_DIAMETER_PX,
} from "../src/magnifier.js";
import { PLANETS } from "../src/data/planets.js";
import { EDGE_STOP } from "../src/arrival.js";

test("only planets too small to look at get a magnified view", () => {
  const magnified = PLANETS.filter(needsMagnifier).map((planet) => planet.id);
  assert.deepEqual(magnified, ["mercury", "venus", "earth", "mars", "uranus", "neptune"]);
  assert.equal(needsMagnifier(EDGE_STOP), false);
});

test("the magnified view fits the free space or is left out", () => {
  assert.equal(magnifierDiameterPx({ freeWidthPx: 900, freeHeightPx: 700 }), MAGNIFIER_MAX_DIAMETER_PX);
  assert.equal(magnifierDiameterPx({ freeWidthPx: 150, freeHeightPx: 700 }), 150);
  assert.equal(magnifierDiameterPx({ freeWidthPx: 900, freeHeightPx: MAGNIFIER_MIN_DIAMETER_PX - 1 }), 0);
});

test("the label gives the real magnification", () => {
  assert.equal(magnification(280, 24), "12");
  assert.equal(magnification(156, 24), "6.5");
  assert.equal(magnification(48, 24), "2");
});
