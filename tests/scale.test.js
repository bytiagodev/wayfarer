import { test } from "node:test";
import assert from "node:assert/strict";
import {
  KM_PER_AU,
  SPEED_OF_LIGHT_KM_PER_SECOND,
  EARTH_DIAMETER_PX,
  kmToAu,
  auToKm,
  kmToLightSeconds,
  kmPerSecondToLightSpeedMultiple,
  lightSpeedMultipleToKmPerSecond,
  bodyDiameterPx,
} from "../src/scale.js";
import { SUN, PLANETS } from "../src/data/planets.js";

const planetById = (id) => PLANETS.find((planet) => planet.id === id);

test("constants match the exact definitions", () => {
  assert.equal(KM_PER_AU, 149_597_870.7);
  assert.equal(SPEED_OF_LIGHT_KM_PER_SECOND, 299_792.458);
  assert.equal(EARTH_DIAMETER_PX, 24);
});

test("km and AU convert both ways", () => {
  assert.equal(kmToAu(KM_PER_AU), 1);
  assert.equal(auToKm(1), KM_PER_AU);
  assert.ok(Math.abs(kmToAu(auToKm(30.07)) - 30.07) < 1e-12);
  assert.ok(Math.abs(kmToAu(planetById("neptune").distanceFromSunKm) - 30.18) < 0.02);
});

test("km to light seconds", () => {
  assert.equal(kmToLightSeconds(SPEED_OF_LIGHT_KM_PER_SECOND), 1);
  assert.ok(Math.abs(kmToLightSeconds(planetById("earth").distanceFromSunKm) - 499) < 1);
});

test("1 AU of travel at 1c takes about 499 seconds", () => {
  const speedKmPerSecond = lightSpeedMultipleToKmPerSecond(1);
  const travelSeconds = KM_PER_AU / speedKmPerSecond;
  assert.ok(Math.abs(travelSeconds - 499.0) < 0.1);
});

test("km/s and multiples of c convert both ways", () => {
  assert.equal(lightSpeedMultipleToKmPerSecond(1), SPEED_OF_LIGHT_KM_PER_SECOND);
  assert.equal(kmPerSecondToLightSpeedMultiple(SPEED_OF_LIGHT_KM_PER_SECOND), 1);
  assert.ok(Math.abs(kmPerSecondToLightSpeedMultiple(lightSpeedMultipleToKmPerSecond(0.0001)) - 0.0001) < 1e-18);
  assert.ok(Math.abs(lightSpeedMultipleToKmPerSecond(1000) - 299_792_458) < 1e-6);
});

test("body sizes are relative to Earth at 24px", () => {
  assert.equal(bodyDiameterPx(planetById("earth").diameterKm), 24);
  assert.ok(Math.abs(bodyDiameterPx(planetById("mercury").diameterKm) - 9.18) < 0.01);
  assert.ok(Math.abs(bodyDiameterPx(SUN.diameterKm) - 2618) < 1);
});

test("body sizes keep their ratios", () => {
  const jupiterToEarth = bodyDiameterPx(planetById("jupiter").diameterKm) / bodyDiameterPx(planetById("earth").diameterKm);
  assert.ok(Math.abs(jupiterToEarth - 142_984 / 12_756) < 1e-12);
});
