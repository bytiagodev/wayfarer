export const CAMERA_ANCHOR_FRACTION = 0.35;

export function createCamera({ positionKm = 0, kmPerPixel, anchorFraction = CAMERA_ANCHOR_FRACTION }) {
  return { positionKm, kmPerPixel, anchorFraction };
}

export function worldToScreenX(camera, worldKm, screenWidthPx) {
  return camera.anchorFraction * screenWidthPx + (worldKm - camera.positionKm) / camera.kmPerPixel;
}

export function screenToWorldX(camera, screenXPx, screenWidthPx) {
  return camera.positionKm + (screenXPx - camera.anchorFraction * screenWidthPx) * camera.kmPerPixel;
}
