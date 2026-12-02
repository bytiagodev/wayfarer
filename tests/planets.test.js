import { test } from "node:test";
import assert from "node:assert/strict";
import {
  PLANET_SHADING,
  ringOuterRadiusPx,
  ringInnerRadiusPx,
  highlightOffsetPx,
  visualExtentRadiusPx,
  isVisibleOnScreen,
} from "../src/planets.js";
import { bodyDiameterPx } from "../src/scale.js";
import { PLANETS } from "../src/data/planets.js";

const planetById = (id) => PLANETS.find((planet) => planet.id === id);

test("every planet has a shading entry", () => {
  for (const planet of PLANETS) {
    assert.ok(PLANET_SHADING[planet.id], planet.id);
    assert.match(PLANET_SHADING[planet.id].highlight, /^#[0-9a-f]{6}$/);
    assert.match(PLANET_SHADING[planet.id].shadow, /^#[0-9a-f]{6}$/);
  }
});

test("highlight is offset toward the Sun on the left", () => {
  assert.ok(highlightOffsetPx(50) < 0);
  assert.equal(highlightOffsetPx(100), 2 * highlightOffsetPx(50));
  assert.ok(Math.abs(highlightOffsetPx(50)) < 50);
});

test("Saturn ring reaches about 2.3 planet radii and has a hole", () => {
  assert.ok(Math.abs(ringOuterRadiusPx(100) - 230) < 1e-9);
  assert.ok(ringInnerRadiusPx(100) > 100);
  assert.ok(ringInnerRadiusPx(100) < ringOuterRadiusPx(100));
});

test("only Saturn extends past its disc", () => {
  assert.equal(visualExtentRadiusPx("saturn", 10), 23);
  assert.equal(visualExtentRadiusPx("earth", 10), 10);
});

test("culling uses the radius so nothing pops at the edges", () => {
  assert.equal(isVisibleOnScreen(500, 10, 1000), true);
  assert.equal(isVisibleOnScreen(-5, 10, 1000), true);
  assert.equal(isVisibleOnScreen(-50, 10, 1000), false);
  assert.equal(isVisibleOnScreen(1005, 10, 1000), true);
  assert.equal(isVisibleOnScreen(1050, 10, 1000), false);
  assert.equal(isVisibleOnScreen(-50, 100, 1000), true);
});

test("Neptune is about 30 times Earth's distance", () => {
  const ratio = planetById("neptune").distanceFromSunKm / planetById("earth").distanceFromSunKm;
  assert.ok(Math.abs(ratio - 30.18) < 0.05);
});

test("on-screen sizes keep their ratios to each other", () => {
  const sizePx = (id) => bodyDiameterPx(planetById(id).diameterKm);
  assert.equal(sizePx("earth"), 24);
  assert.ok(sizePx("mercury") >= 9);
  for (const planet of PLANETS) {
    const expectedRatio = planet.diameterKm / planetById("earth").diameterKm;
    assert.ok(Math.abs(sizePx(planet.id) / sizePx("earth") - expectedRatio) < 1e-12, planet.id);
  }
  assert.ok(sizePx("jupiter") > sizePx("saturn"));
  assert.ok(sizePx("saturn") > sizePx("uranus"));
  assert.ok(sizePx("uranus") > sizePx("neptune"));
});
