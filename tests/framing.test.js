import { test } from "node:test";
import assert from "node:assert/strict";
import {
  anchorFractionForWidth,
  departureAnchorPx,
  bodyClearanceAnchorPx,
  verticalCenterPx,
  framingTarget,
  easeToward,
  easeFraming,
  minimumAnchorPx,
  isNarrowScreen,
  NARROW_ANCHOR_FRACTION,
} from "../src/framing.js";
import { CAMERA_ANCHOR_FRACTION, createCamera, worldToScreenX } from "../src/camera.js";
import { departurePositionKm, sunRadiusPx } from "../src/sun.js";
import { KM_PER_PIXEL, bodyDiameterPx } from "../src/scale.js";
import { orbitPositionKm } from "../src/arrival.js";
import { visualExtentRadiusPx } from "../src/planets.js";
import { PLANETS } from "../src/data/planets.js";

const saturn = PLANETS.find((planet) => planet.id === "saturn");
const saturnBody = {
  distanceFromSunKm: saturn.distanceFromSunKm,
  extentRadiusPx: visualExtentRadiusPx("saturn", bodyDiameterPx(saturn.diameterKm) / 2),
};

function sunLimbScreenX(anchorPx, positionKm) {
  return anchorPx - (positionKm / KM_PER_PIXEL - sunRadiusPx());
}

test("the ship sits further left on upright phones only", () => {
  assert.equal(anchorFractionForWidth(390), NARROW_ANCHOR_FRACTION);
  assert.equal(anchorFractionForWidth(700), NARROW_ANCHOR_FRACTION);
  assert.equal(anchorFractionForWidth(701), CAMERA_ANCHOR_FRACTION);
  assert.equal(isNarrowScreen(390, 844), true);
  assert.equal(isNarrowScreen(667, 375), false);
});

test("sun limb is on screen at departure on phones and desktops", () => {
  for (const widthPx of [360, 390, 768, 1280, 1920]) {
    const target = framingTarget({
      widthPx,
      heightPx: 800,
      positionKm: departurePositionKm(),
      kmPerPixel: KM_PER_PIXEL,
    });
    const limbX = sunLimbScreenX(target.anchorPx, departurePositionKm());
    assert.ok(limbX >= 0 && limbX < widthPx, `limb ${limbX} at width ${widthPx}`);
    assert.ok(target.anchorPx + minimumAnchorPx() <= widthPx);
  }
});

test("departure framing relaxes to the base anchor once the ship is far from the sun", () => {
  const baseAnchorPx = NARROW_ANCHOR_FRACTION * 390;
  const farKm = 80_000_000;
  assert.equal(
    departureAnchorPx({ widthPx: 390, positionKm: farKm, kmPerPixel: KM_PER_PIXEL, baseAnchorPx }),
    baseAnchorPx,
  );
});

test("departure anchor never drops below the base anchor and is continuous in position", () => {
  const baseAnchorPx = NARROW_ANCHOR_FRACTION * 390;
  let previous = null;
  for (let positionKm = departurePositionKm(); positionKm < 80_000_000; positionKm += 100_000) {
    const anchorPx = departureAnchorPx({ widthPx: 390, positionKm, kmPerPixel: KM_PER_PIXEL, baseAnchorPx });
    assert.ok(anchorPx >= baseAnchorPx);
    if (previous !== null) assert.ok(Math.abs(anchorPx - previous) < 4);
    previous = anchorPx;
  }
});

test("framing never changes world positions, only the screen anchor", () => {
  const positionKm = departurePositionKm();
  const wide = framingTarget({ widthPx: 1280, heightPx: 720, positionKm, kmPerPixel: KM_PER_PIXEL });
  const narrow = framingTarget({ widthPx: 390, heightPx: 844, positionKm, kmPerPixel: KM_PER_PIXEL });
  const wideCamera = createCamera({ positionKm, kmPerPixel: KM_PER_PIXEL, anchorFraction: wide.anchorPx / 1280 });
  const narrowCamera = createCamera({ positionKm, kmPerPixel: KM_PER_PIXEL, anchorFraction: narrow.anchorPx / 390 });
  const sunGapWide = worldToScreenX(wideCamera, 0, 1280) - worldToScreenX(wideCamera, positionKm, 1280);
  const sunGapNarrow = worldToScreenX(narrowCamera, 0, 390) - worldToScreenX(narrowCamera, positionKm, 390);
  assert.ok(Math.abs(sunGapWide - sunGapNarrow) < 1e-6);
});

test("saturn ring stays left of the card at 1280 wide", () => {
  const cardLeftPx = 1280 - 24 - 360;
  const positionKm = orbitPositionKm(saturn);
  const target = framingTarget({
    widthPx: 1280,
    heightPx: 720,
    positionKm,
    kmPerPixel: KM_PER_PIXEL,
    body: saturnBody,
    cardLeftPx,
  });
  const ringRightPx = target.anchorPx + (saturn.distanceFromSunKm - positionKm) / KM_PER_PIXEL + saturnBody.extentRadiusPx;
  assert.ok(ringRightPx <= cardLeftPx);
  assert.ok(target.anchorPx >= minimumAnchorPx());
  assert.ok(target.anchorPx < CAMERA_ANCHOR_FRACTION * 1280);
});

test("wide screens keep the base anchor when the body already clears the card", () => {
  const anchorPx = bodyClearanceAnchorPx({
    anchorPx: 672,
    visibleRightPx: 1900,
    bodyOffsetKm: 100 * KM_PER_PIXEL,
    bodyExtentRadiusPx: 50,
    kmPerPixel: KM_PER_PIXEL,
  });
  assert.equal(anchorPx, 672);
});

test("body clearance never pushes the ship off the left edge", () => {
  const anchorPx = bodyClearanceAnchorPx({
    anchorPx: 200,
    visibleRightPx: 300,
    bodyOffsetKm: 400 * KM_PER_PIXEL,
    bodyExtentRadiusPx: 400,
    kmPerPixel: KM_PER_PIXEL,
  });
  assert.equal(anchorPx, minimumAnchorPx());
});

test("vertical center is the screen middle without a sheet", () => {
  assert.equal(verticalCenterPx({ heightPx: 844, topClearancePx: 100, sheetTopPx: null }), 422);
  assert.equal(verticalCenterPx({ heightPx: 844, topClearancePx: 100, sheetTopPx: 0 }), 422);
});

test("vertical center rises above the bottom sheet", () => {
  const centerPx = verticalCenterPx({ heightPx: 844, topClearancePx: 100, sheetTopPx: 400 });
  assert.ok(centerPx < 400);
  assert.ok(centerPx > 100);
  assert.ok(centerPx < 422);
});

test("vertical center never goes below the screen middle", () => {
  assert.equal(verticalCenterPx({ heightPx: 400, topClearancePx: 50, sheetTopPx: 900 }), 200);
});

test("phone sheet raises the world center line in the full target", () => {
  const target = framingTarget({
    widthPx: 390,
    heightPx: 844,
    positionKm: orbitPositionKm(saturn),
    kmPerPixel: KM_PER_PIXEL,
    body: saturnBody,
    sheetTopPx: 420,
    topClearancePx: 120,
  });
  assert.ok(target.centerYPx < 420);
});

test("easeToward moves toward the target without overshooting", () => {
  let value = 0;
  for (let step = 0; step < 200; step += 1) {
    const next = easeToward(value, 100, 1 / 60, false);
    assert.ok(next >= value && next <= 100);
    value = next;
  }
  assert.equal(value, 100);
});

test("easeToward is instant under reduced motion", () => {
  assert.equal(easeToward(0, 100, 1 / 60, true), 100);
});

test("easeFraming starts at the target and eases both axes", () => {
  const target = { anchorPx: 300, centerYPx: 200 };
  assert.deepEqual(easeFraming(null, target, 0.016, false), target);
  const eased = easeFraming({ anchorPx: 100, centerYPx: 400 }, target, 0.016, false);
  assert.ok(eased.anchorPx > 100 && eased.anchorPx < 300);
  assert.ok(eased.centerYPx < 400 && eased.centerYPx > 200);
  assert.deepEqual(easeFraming({ anchorPx: 100, centerYPx: 400 }, target, 0.016, true), target);
});
