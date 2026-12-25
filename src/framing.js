import { CAMERA_ANCHOR_FRACTION } from "./camera.js";
import { sunRadiusPx, departurePositionKm } from "./sun.js";
import { SHIP_WIDTH_PX } from "./ship.js";

export const NARROW_MAX_WIDTH_PX = 700;
export const NARROW_ANCHOR_FRACTION = 0.2;
export const DEPARTURE_LIMB_MARGIN_FRACTION = 0.06;
export const DEPARTURE_ANCHOR_MAX_FRACTION = 0.8;
export const FRAMING_EDGE_MARGIN_PX = 16;
export const SHEET_TOP_CLEARANCE_PX = 12;
export const FRAMING_EASE_TIME_CONSTANT_SECONDS = 0.35;
export const FRAMING_SNAP_THRESHOLD_PX = 0.5;

// An upright phone. The stylesheet switches at the same point.
export function isNarrowScreen(widthPx, heightPx = Infinity) {
  return widthPx <= NARROW_MAX_WIDTH_PX && heightPx >= widthPx;
}

export function anchorFractionForWidth(widthPx) {
  return isNarrowScreen(widthPx) ? NARROW_ANCHOR_FRACTION : CAMERA_ANCHOR_FRACTION;
}

export function minimumAnchorPx() {
  return SHIP_WIDTH_PX / 2 + FRAMING_EDGE_MARGIN_PX;
}

export function departureAnchorPx({ widthPx, positionKm, kmPerPixel, baseAnchorPx }) {
  const limbDistanceAtDeparturePx = departurePositionKm() / kmPerPixel - sunRadiusPx();
  const travelledPx = Math.max(0, (positionKm - departurePositionKm()) / kmPerPixel);
  const departureAnchorPx = Math.min(
    DEPARTURE_LIMB_MARGIN_FRACTION * widthPx + limbDistanceAtDeparturePx,
    DEPARTURE_ANCHOR_MAX_FRACTION * widthPx,
  );
  return Math.max(baseAnchorPx, departureAnchorPx - travelledPx);
}

export function bodyClearanceAnchorPx({ anchorPx, visibleRightPx, bodyOffsetKm, bodyExtentRadiusPx, kmPerPixel }) {
  const bodyRightEdgeFromAnchorPx = bodyOffsetKm / kmPerPixel + bodyExtentRadiusPx;
  const clearAnchorPx = visibleRightPx - FRAMING_EDGE_MARGIN_PX - bodyRightEdgeFromAnchorPx;
  return Math.max(minimumAnchorPx(), Math.min(anchorPx, clearAnchorPx));
}

export function verticalCenterPx({ heightPx, topClearancePx, sheetTopPx }) {
  if (!(sheetTopPx > 0)) return heightPx / 2;
  const raisedCenterPx = (topClearancePx + sheetTopPx - SHEET_TOP_CLEARANCE_PX) / 2;
  return Math.min(heightPx / 2, Math.max(raisedCenterPx, 0));
}

export function framingTarget({
  widthPx,
  heightPx,
  positionKm,
  kmPerPixel,
  body = null,
  cardLeftPx = null,
  sheetTopPx = null,
  topClearancePx = 0,
}) {
  const baseAnchorPx = anchorFractionForWidth(widthPx) * widthPx;
  let anchorPx = departureAnchorPx({ widthPx, positionKm, kmPerPixel, baseAnchorPx });
  if (body) {
    const visibleRightPx = cardLeftPx === null ? widthPx : cardLeftPx;
    anchorPx = bodyClearanceAnchorPx({
      anchorPx,
      visibleRightPx,
      bodyOffsetKm: body.distanceFromSunKm - positionKm,
      bodyExtentRadiusPx: body.extentRadiusPx,
      kmPerPixel,
    });
  }
  return {
    anchorPx,
    centerYPx: verticalCenterPx({ heightPx, topClearancePx, sheetTopPx }),
  };
}

export function easeToward(currentValue, targetValue, deltaSeconds, reducedMotion) {
  if (reducedMotion || !(deltaSeconds > 0)) return targetValue;
  const remaining = targetValue - currentValue;
  if (Math.abs(remaining) <= FRAMING_SNAP_THRESHOLD_PX) return targetValue;
  return currentValue + remaining * (1 - Math.exp(-deltaSeconds / FRAMING_EASE_TIME_CONSTANT_SECONDS));
}

export function easeFraming(current, target, deltaSeconds, reducedMotion) {
  if (!current) return target;
  return {
    anchorPx: easeToward(current.anchorPx, target.anchorPx, deltaSeconds, reducedMotion),
    centerYPx: easeToward(current.centerYPx, target.centerYPx, deltaSeconds, reducedMotion),
  };
}
