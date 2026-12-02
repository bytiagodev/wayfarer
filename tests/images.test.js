import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { PLANETS } from "../src/data/planets.js";
import { shouldPreloadNextStop, createVoyageState, PRELOAD_DISTANCE_KM, PHASE_BRAKING, orbitPositionKm } from "../src/arrival.js";

const repoPath = (relativePath) => fileURLToPath(new URL(`../${relativePath}`, import.meta.url));

test("every planet has an image that exists with alt text, credit and an https source", () => {
  for (const planet of PLANETS) {
    const { path, alt, credit, sourceUrl } = planet.image;
    assert.ok(existsSync(repoPath(path)), `${planet.id} file`);
    assert.ok(statSync(repoPath(path)).size > 0, `${planet.id} size`);
    assert.equal(path, `assets/planets/${planet.id}.webp`);
    assert.ok(alt.trim().length > 0, `${planet.id} alt`);
    assert.ok(credit.trim().length > 0, `${planet.id} credit`);
    assert.match(sourceUrl, /^https:\/\//, `${planet.id} sourceUrl`);
    assert.ok(!(alt + credit).includes(String.fromCharCode(0x2014)), `${planet.id} dash`);
  }
});

test("the next stop is preloaded only when close or braking", () => {
  const state = createVoyageState();
  assert.equal(shouldPreloadNextStop(state), false);
  const nearMercury = { ...state, positionKm: orbitPositionKm(PLANETS[0]) - PRELOAD_DISTANCE_KM };
  assert.equal(shouldPreloadNextStop(nearMercury), true);
  assert.equal(shouldPreloadNextStop({ ...state, phase: PHASE_BRAKING }), true);
  assert.equal(shouldPreloadNextStop({ ...state, nextStopIndex: PLANETS.length }), false);
});
