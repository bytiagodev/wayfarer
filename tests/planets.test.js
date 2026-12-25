import { test } from "node:test";
import assert from "node:assert/strict";
import {
  PLANET_COLORS,
  visualExtentRadiusPx,
  isVisibleOnScreen,
} from "../src/planets.js";
import { bodyDiameterPx } from "../src/scale.js";
import { PLANETS } from "../src/data/planets.js";

const planetById = (id) => PLANETS.find((planet) => planet.id === id);

test("every planet has a colour to show until its photograph loads", () => {
  for (const planet of PLANETS) assert.match(PLANET_COLORS[planet.id], /^#[0-9a-f]{6}$/, planet.id);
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
