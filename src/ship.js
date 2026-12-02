export const SHIP_SPRITE_WIDTH_PX = 76;
export const SHIP_WIDTH_PX = SHIP_SPRITE_WIDTH_PX;
export const SHIP_SPRITE_HEIGHT_PX = 42;
export const SHIP_SPRITE_URL = "assets/ship/ship.webp";
export const BOB_AMPLITUDE_PX = 3;
export const BOB_PERIOD_SECONDS = 6;
export const FLICKER_AMPLITUDE = 0.12;

const ENGINE_NOZZLE_INSET_PX = 5;
const ENGINE_X_PX = -SHIP_SPRITE_WIDTH_PX / 2 + ENGINE_NOZZLE_INSET_PX;
const GLOW_BASE_RADIUS_PX = 6;
const GLOW_RADIUS_PER_THRUST_PX = 46;
const FLAME_LENGTH_PER_THRUST_PX = 34;
const FLAME_HALF_WIDTH_PX = 4;
const FALLBACK_THRUSTER_COLOR = "#6fd6ff";

let shipSprite = null;
let shipSpriteLoaded = false;

if (typeof Image !== "undefined") {
  shipSprite = new Image();
  shipSprite.addEventListener("load", () => {
    shipSpriteLoaded = true;
  });
  shipSprite.src = SHIP_SPRITE_URL;
}

let cachedThrusterRgb = null;

function thrusterRgb() {
  if (cachedThrusterRgb) return cachedThrusterRgb;
  let color = FALLBACK_THRUSTER_COLOR;
  if (typeof document !== "undefined") {
    const fromStyles = getComputedStyle(document.documentElement)
      .getPropertyValue("--color-thruster")
      .trim();
    if (/^#[0-9a-f]{6}$/i.test(fromStyles)) color = fromStyles;
  }
  cachedThrusterRgb = [1, 3, 5].map((offset) => parseInt(color.slice(offset, offset + 2), 16));
  return cachedThrusterRgb;
}

function thrusterRgba(alpha) {
  const [red, green, blue] = thrusterRgb();
  return `rgba(${red}, ${green}, ${blue}, ${alpha.toFixed(3)})`;
}

export function idleBobOffsetPx(timeSeconds, reducedMotion) {
  if (reducedMotion) return 0;
  return BOB_AMPLITUDE_PX * Math.sin((2 * Math.PI * timeSeconds) / BOB_PERIOD_SECONDS);
}

export function thrusterFlickerFactor(timeSeconds, reducedMotion) {
  if (reducedMotion) return 1;
  const wobble =
    0.6 * Math.sin(timeSeconds * 31) + 0.4 * Math.sin(timeSeconds * 53 + 1.7);
  return 1 + FLICKER_AMPLITUDE * wobble;
}

function drawThrusterGlow(context, thrustLevel, flickerFactor) {
  const intensity = thrustLevel * flickerFactor;
  const glowRadiusPx = GLOW_BASE_RADIUS_PX + GLOW_RADIUS_PER_THRUST_PX * intensity;
  const glow = context.createRadialGradient(ENGINE_X_PX, 0, 0, ENGINE_X_PX, 0, glowRadiusPx);
  glow.addColorStop(0, thrusterRgba(Math.min(1, 0.9 * intensity + 0.1 * thrustLevel)));
  glow.addColorStop(0.35, thrusterRgba(0.35 * intensity));
  glow.addColorStop(1, thrusterRgba(0));
  context.fillStyle = glow;
  context.beginPath();
  context.arc(ENGINE_X_PX, 0, glowRadiusPx, 0, Math.PI * 2);
  context.fill();

  const flameLengthPx = FLAME_LENGTH_PER_THRUST_PX * intensity;
  const flame = context.createLinearGradient(ENGINE_X_PX, 0, ENGINE_X_PX - flameLengthPx, 0);
  flame.addColorStop(0, "rgba(255, 255, 255, 0.95)");
  flame.addColorStop(0.25, thrusterRgba(0.9));
  flame.addColorStop(1, thrusterRgba(0));
  context.fillStyle = flame;
  context.beginPath();
  context.moveTo(ENGINE_X_PX, -FLAME_HALF_WIDTH_PX);
  context.quadraticCurveTo(
    ENGINE_X_PX - flameLengthPx * 0.5,
    -FLAME_HALF_WIDTH_PX * 0.9,
    ENGINE_X_PX - flameLengthPx,
    0,
  );
  context.quadraticCurveTo(
    ENGINE_X_PX - flameLengthPx * 0.5,
    FLAME_HALF_WIDTH_PX * 0.9,
    ENGINE_X_PX,
    FLAME_HALF_WIDTH_PX,
  );
  context.closePath();
  context.fill();
}

function drawHull(context) {
  if (!shipSpriteLoaded) return;
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = "high";
  context.drawImage(
    shipSprite,
    -SHIP_SPRITE_WIDTH_PX / 2,
    -SHIP_SPRITE_HEIGHT_PX / 2,
    SHIP_SPRITE_WIDTH_PX,
    SHIP_SPRITE_HEIGHT_PX,
  );
}

export function renderShip(context, { anchorX, centerY, thrustLevel, timeSeconds, reducedMotion }) {
  context.save();
  context.translate(anchorX, centerY + idleBobOffsetPx(timeSeconds, reducedMotion));
  if (thrustLevel > 0) {
    drawThrusterGlow(context, thrustLevel, thrusterFlickerFactor(timeSeconds, reducedMotion));
  }
  drawHull(context);
  context.restore();
}
