import { test } from "node:test";
import assert from "node:assert/strict";
import { CAMERA_ANCHOR_FRACTION, createCamera, worldToScreenX, screenToWorldX } from "../src/camera.js";
import { PLANETS } from "../src/data/planets.js";

const SCREEN_WIDTH_PX = 1280;
const KM_PER_PIXEL = 120_000;
const planetById = (id) => PLANETS.find((planet) => planet.id === id);

test("anchor fraction is about 0.35", () => {
  assert.equal(CAMERA_ANCHOR_FRACTION, 0.35);
});

test("camera position draws at the anchor", () => {
  const camera = createCamera({ positionKm: 123_456_789, kmPerPixel: KM_PER_PIXEL });
  assert.equal(worldToScreenX(camera, camera.positionKm, SCREEN_WIDTH_PX), CAMERA_ANCHOR_FRACTION * SCREEN_WIDTH_PX);
});

test("worldToScreenX and screenToWorldX round trip", () => {
  const camera = createCamera({ positionKm: 2_867_000_000, kmPerPixel: KM_PER_PIXEL });
  for (const planet of PLANETS) {
    const screenX = worldToScreenX(camera, planet.distanceFromSunKm, SCREEN_WIDTH_PX);
    const worldKm = screenToWorldX(camera, screenX, SCREEN_WIDTH_PX);
    assert.ok(Math.abs(worldKm - planet.distanceFromSunKm) < 1e-3);
  }
  for (const screenX of [-500, 0, 448, 1280, 4000]) {
    const roundTripped = worldToScreenX(camera, screenToWorldX(camera, screenX, SCREEN_WIDTH_PX), SCREEN_WIDTH_PX);
    assert.ok(Math.abs(roundTripped - screenX) < 1e-6);
  }
});

test("camera at Mercury puts Mercury at the anchor", () => {
  const mercury = planetById("mercury");
  const camera = createCamera({ positionKm: mercury.distanceFromSunKm, kmPerPixel: KM_PER_PIXEL });
  assert.equal(worldToScreenX(camera, mercury.distanceFromSunKm, SCREEN_WIDTH_PX), CAMERA_ANCHOR_FRACTION * SCREEN_WIDTH_PX);
});

test("camera at Neptune puts Neptune at the anchor", () => {
  const neptune = planetById("neptune");
  const camera = createCamera({ positionKm: neptune.distanceFromSunKm, kmPerPixel: KM_PER_PIXEL });
  assert.equal(worldToScreenX(camera, neptune.distanceFromSunKm, SCREEN_WIDTH_PX), CAMERA_ANCHOR_FRACTION * SCREEN_WIDTH_PX);
});

test("screen gap between planets is the km gap over kmPerPixel", () => {
  const camera = createCamera({ positionKm: 0, kmPerPixel: KM_PER_PIXEL });
  for (let index = 1; index < PLANETS.length; index += 1) {
    const inner = PLANETS[index - 1];
    const outer = PLANETS[index];
    const screenGapPx =
      worldToScreenX(camera, outer.distanceFromSunKm, SCREEN_WIDTH_PX) -
      worldToScreenX(camera, inner.distanceFromSunKm, SCREEN_WIDTH_PX);
    const expectedGapPx = (outer.distanceFromSunKm - inner.distanceFromSunKm) / KM_PER_PIXEL;
    assert.ok(Math.abs(screenGapPx - expectedGapPx) < 1e-6);
  }
});

test("zoom changes spacing but not the anchor", () => {
  const camera = createCamera({ positionKm: 57_900_000, kmPerPixel: KM_PER_PIXEL });
  const venusKm = planetById("venus").distanceFromSunKm;
  const before = worldToScreenX(camera, venusKm, SCREEN_WIDTH_PX) - CAMERA_ANCHOR_FRACTION * SCREEN_WIDTH_PX;
  camera.kmPerPixel = KM_PER_PIXEL * 2;
  const after = worldToScreenX(camera, venusKm, SCREEN_WIDTH_PX) - CAMERA_ANCHOR_FRACTION * SCREEN_WIDTH_PX;
  assert.ok(Math.abs(before - after * 2) < 1e-9);
});
