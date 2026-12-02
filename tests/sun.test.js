import { test } from "node:test";
import assert from "node:assert/strict";
import {
  sunRadiusPx,
  sunGlowExtentPx,
  sunVisualExtentRadiusPx,
  isSunVisible,
  departurePositionKm,
  SUN_CLEARANCE_BEYOND_GLOW_PX,
} from "../src/sun.js";
import { createCamera, worldToScreenX, CAMERA_ANCHOR_FRACTION } from "../src/camera.js";
import { bodyDiameterPx, KM_PER_PIXEL } from "../src/scale.js";
import { PLANETS } from "../src/data/planets.js";

const SCREEN_WIDTH_PX = 1280;
const MINIMUM_MARGIN_PX = 200;
const mercury = PLANETS.find((planet) => planet.id === "mercury");

test("Sun radius is its enlarged radius at the display scale", () => {
  assert.ok(Math.abs(sunRadiusPx() - 436.3) < 2);
});

test("glow extends past the edge and is included in the visual extent", () => {
  assert.ok(sunGlowExtentPx(1000) > 0);
  assert.equal(sunVisualExtentRadiusPx(1000), 1000 + sunGlowExtentPx(1000));
});

test("Mercury stays clear of the Sun at the fixed zoom", () => {
  const mercuryScreenDistancePx = mercury.distanceFromSunKm / KM_PER_PIXEL;
  const mercuryRadiusPx = bodyDiameterPx(mercury.diameterKm) / 2;
  assert.ok(sunRadiusPx() + mercuryRadiusPx + MINIMUM_MARGIN_PX <= mercuryScreenDistancePx);
});

test("departure leaves open space before Mercury", () => {
  const mercuryDistancePx = (mercury.distanceFromSunKm - departurePositionKm()) / KM_PER_PIXEL;
  assert.ok(mercuryDistancePx >= 800);
});

test("Sun is culled only when its glow is fully off screen", () => {
  const extent = sunVisualExtentRadiusPx(1000);
  assert.equal(isSunVisible(-extent - 10, SCREEN_WIDTH_PX, 1000), false);
  assert.equal(isSunVisible(-extent + 10, SCREEN_WIDTH_PX, 1000), true);
  assert.equal(isSunVisible(SCREEN_WIDTH_PX + extent + 10, SCREEN_WIDTH_PX, 1000), false);
  assert.equal(isSunVisible(SCREEN_WIDTH_PX / 2, SCREEN_WIDTH_PX, 1000), true);
});

test("departure puts the glow clear of the camera anchor", () => {
  const camera = createCamera({ positionKm: departurePositionKm(), kmPerPixel: KM_PER_PIXEL });
  const sunCenterX = worldToScreenX(camera, 0, SCREEN_WIDTH_PX);
  const glowEdgeX = sunCenterX + sunVisualExtentRadiusPx();
  const anchorX = CAMERA_ANCHOR_FRACTION * SCREEN_WIDTH_PX;
  assert.ok(Math.abs(anchorX - glowEdgeX - SUN_CLEARANCE_BEYOND_GLOW_PX) < 1e-6);
  assert.ok(sunCenterX + sunRadiusPx() > 0);
});

test("departure position scales with radius and zoom", () => {
  assert.equal(departurePositionKm(1000, 10), (1000 + sunGlowExtentPx(1000) + SUN_CLEARANCE_BEYOND_GLOW_PX) * 10);
});
