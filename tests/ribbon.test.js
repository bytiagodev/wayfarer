import { test } from "node:test";
import assert from "node:assert/strict";
import { ribbonFraction, RIBBON_END_KM } from "../src/ribbon.js";
import { PLANETS } from "../src/data/planets.js";

const distanceOf = (planetId) => PLANETS.find((planet) => planet.id === planetId).distanceFromSunKm;

test("Earth sits about 3.2% along the ribbon", () => {
  assert.ok(Math.abs(ribbonFraction(distanceOf("earth")) - 0.032) < 0.0005);
});

test("Neptune sits just short of the end of the ribbon", () => {
  assert.ok(Math.abs(ribbonFraction(distanceOf("neptune")) - 0.971) < 0.0005);
});

test("Neptune is 3% short of the ribbon end", () => {
  assert.ok(Math.abs(ribbonFraction(distanceOf("neptune")) - 1 / 1.03) < 1e-9);
  assert.ok(Math.abs(RIBBON_END_KM - distanceOf("neptune") * 1.03) < 1);
});

test("fraction is clamped to zero before the Sun", () => {
  assert.equal(ribbonFraction(0), 0);
  assert.equal(ribbonFraction(-1_000_000), 0);
});

test("fraction is clamped to one past the end of the ribbon", () => {
  assert.equal(ribbonFraction(RIBBON_END_KM), 1);
  assert.equal(ribbonFraction(RIBBON_END_KM * 2), 1);
});

test("fraction is linear in distance", () => {
  const halfwayKm = RIBBON_END_KM / 2;
  assert.ok(Math.abs(ribbonFraction(halfwayKm) - 0.5) < 1e-12);
});
