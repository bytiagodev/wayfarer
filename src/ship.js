export const SHIP_WIDTH_PX = 104;
export const BOB_AMPLITUDE_PX = 2;
export const BOB_PERIOD_SECONDS = 7;
export const FLICKER_AMPLITUDE = 0.08;

export const SHIP_PHOTO_URL = "assets/ship/ship.webp";
const SHIP_PHOTO_WIDTH_PX = 109;
const SHIP_PHOTO_HEIGHT_PX = 57;
const SHIP_PHOTO_RAISED_PX = 1.5;
const ENGINE_X_PX = -SHIP_WIDTH_PX * 0.44;
const ENGINE_HALF_WIDTH_PX = 11;

let shipPhoto = null;
if (typeof Image !== "undefined") {
  shipPhoto = new Image();
  shipPhoto.src = SHIP_PHOTO_URL;
}

export function idleBobOffsetPx(timeSeconds, reducedMotion) {
  if (reducedMotion) return 0;
  return BOB_AMPLITUDE_PX * Math.sin((2 * Math.PI * timeSeconds) / BOB_PERIOD_SECONDS);
}

export function thrusterFlickerFactor(timeSeconds, reducedMotion) {
  if (reducedMotion) return 1;
  const wobble = 0.6 * Math.sin(timeSeconds * 31) + 0.4 * Math.sin(timeSeconds * 53 + 1.7);
  return 1 + FLICKER_AMPLITUDE * wobble;
}

const PLUME_TEXTURE_WIDTH = 160;
const PLUME_TEXTURE_HEIGHT = 96;
const PLUME_NOZZLE_SHARE = 0.24;

let plumeTexture = null;

// In space nothing holds an engine's exhaust together: it spreads and fades.
function buildPlumeTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = PLUME_TEXTURE_WIDTH;
  canvas.height = PLUME_TEXTURE_HEIGHT;
  const context = canvas.getContext("2d");
  const pixels = context.createImageData(PLUME_TEXTURE_WIDTH, PLUME_TEXTURE_HEIGHT);
  for (let y = 0; y < PLUME_TEXTURE_HEIGHT; y += 1) {
    const fromAxis = Math.abs((2 * (y + 0.5)) / PLUME_TEXTURE_HEIGHT - 1);
    for (let x = 0; x < PLUME_TEXTURE_WIDTH; x += 1) {
      const away = 1 - (x + 0.5) / PLUME_TEXTURE_WIDTH;
      const halfWidth = PLUME_NOZZLE_SHARE + (0.75 - PLUME_NOZZLE_SHARE) * away;
      const across = Math.exp(-3.2 * (fromAxis / halfWidth) ** 2);
      const alpha = across * (1 - away) ** 2.4 * (0.45 + 0.55 * Math.exp(-9 * away));
      const index = 4 * (y * PLUME_TEXTURE_WIDTH + x);
      pixels.data[index] = 255 - 60 * Math.min(1, away * 2);
      pixels.data[index + 1] = 244 - 26 * Math.min(1, away * 2);
      pixels.data[index + 2] = 228 + 27 * Math.min(1, away * 2);
      pixels.data[index + 3] = 255 * alpha;
    }
  }
  context.putImageData(pixels, 0, 0);
  return canvas;
}

function drawPlume(context, thrustLevel, flickerFactor) {
  plumeTexture ??= buildPlumeTexture();
  const lengthPx = 30 + 130 * thrustLevel * flickerFactor;
  const heightPx = (2 * ENGINE_HALF_WIDTH_PX) / PLUME_NOZZLE_SHARE;
  context.globalAlpha = Math.min(1, 0.35 + thrustLevel);
  context.drawImage(plumeTexture, ENGINE_X_PX + 4 - lengthPx, -heightPx / 2, lengthPx, heightPx);
  context.globalAlpha = 1;
}

export function renderShip(context, { anchorX, centerY, thrustLevel, timeSeconds, reducedMotion }) {
  context.save();
  context.translate(anchorX, centerY + idleBobOffsetPx(timeSeconds, reducedMotion));
  if (thrustLevel > 0) drawPlume(context, thrustLevel, thrusterFlickerFactor(timeSeconds, reducedMotion));
  if (shipPhoto?.naturalWidth > 0) {
    context.imageSmoothingQuality = "high";
    context.drawImage(
      shipPhoto,
      -SHIP_PHOTO_WIDTH_PX / 2,
      -SHIP_PHOTO_HEIGHT_PX / 2 + SHIP_PHOTO_RAISED_PX,
      SHIP_PHOTO_WIDTH_PX,
      SHIP_PHOTO_HEIGHT_PX,
    );
  }
  context.restore();
}
