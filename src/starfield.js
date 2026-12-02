export const LAYERS = [
  { name: "far", speedRatio: 0.04, density: 0.0004, starSizePx: 1, minAlpha: 0.25, maxAlpha: 0.6 },
  { name: "middle", speedRatio: 0.12, density: 0.00015, starSizePx: 1.5, minAlpha: 0.4, maxAlpha: 0.8 },
  { name: "near", speedRatio: 0.35, density: 0.00003, starSizePx: 2, minAlpha: 0.6, maxAlpha: 1 },
];

export const REDUCED_MOTION_SPEED_BLEND = 0.85;

export const STAR_SCROLL_DRIFT_PX_PER_SECOND = 10;
export const STAR_SCROLL_MAX_PX_PER_SECOND = 1200;

const MAX_STARS_PER_LAYER = 4000;
const STAR_SCROLL_SLOWEST_LOG10 = -4;
const STAR_SCROLL_FASTEST_LOG10 = 3;
const STAR_SCROLL_REST_LOG10 = -6;
const ALPHA_STEP_COUNT = 8;
const STAR_TINTS = [
  [255, 255, 255],
  [235, 242, 255],
  [200, 220, 255],
  [170, 200, 255],
];

export function wrapOffset(value, size) {
  if (size <= 0) return 0;
  return ((value % size) + size) % size;
}

export function layerSpeedRatio(layerSpeedRatioNormal, farSpeedRatio, reducedMotion) {
  if (!reducedMotion) return layerSpeedRatioNormal;
  return (
    layerSpeedRatioNormal +
    (farSpeedRatio - layerSpeedRatioNormal) * REDUCED_MOTION_SPEED_BLEND
  );
}

export function starCountForArea(widthPx, heightPx, density, maxCount) {
  const count = Math.round(widthPx * heightPx * density);
  return Math.max(0, Math.min(maxCount, count));
}

export function createSeededRandom(seed) {
  let state = seed >>> 0;
  return function nextRandom() {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = state;
    mixed = Math.imul(mixed ^ (mixed >>> 15), mixed | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

function buildAlphaSteps(layer) {
  const alphaSteps = [];
  for (let stepIndex = 0; stepIndex < ALPHA_STEP_COUNT; stepIndex += 1) {
    const mix = stepIndex / (ALPHA_STEP_COUNT - 1);
    alphaSteps.push(layer.minAlpha + (layer.maxAlpha - layer.minAlpha) * mix);
  }
  return alphaSteps;
}

function buildFillStyles(alphaSteps) {
  const fillStyles = [];
  for (const [red, green, blue] of STAR_TINTS) {
    for (const alpha of alphaSteps) {
      fillStyles.push(`rgba(${red}, ${green}, ${blue}, ${alpha.toFixed(3)})`);
    }
  }
  return fillStyles;
}

function createLayerStars(layer, layerIndex) {
  const random = createSeededRandom(1013 + layerIndex * 7919);
  const fillStyles = buildFillStyles(buildAlphaSteps(layer));
  const normalizedX = new Float32Array(MAX_STARS_PER_LAYER);
  const normalizedY = new Float32Array(MAX_STARS_PER_LAYER);
  const fillStyleIndex = new Uint16Array(MAX_STARS_PER_LAYER);

  for (let index = 0; index < MAX_STARS_PER_LAYER; index += 1) {
    normalizedX[index] = random();
    normalizedY[index] = random();
    fillStyleIndex[index] = Math.floor(random() * fillStyles.length);
  }

  return { layer, normalizedX, normalizedY, fillStyleIndex, fillStyles, visibleCount: 0 };
}

export function createStarfield() {
  const layerStars = LAYERS.map(createLayerStars);
  const farSpeedRatio = LAYERS[0].speedRatio;
  let lastWidth = -1;
  let lastHeight = -1;

  function updateVisibleCounts(width, height) {
    for (const stars of layerStars) {
      stars.visibleCount = Math.min(
        stars.normalizedX.length,
        starCountForArea(width, height, stars.layer.density, MAX_STARS_PER_LAYER),
      );
    }
    lastWidth = width;
    lastHeight = height;
  }

  function render(context, width, height, cameraX, reducedMotion) {
    if (width !== lastWidth || height !== lastHeight) updateVisibleCounts(width, height);

    for (const stars of layerStars) {
      const { layer, normalizedX, normalizedY, fillStyleIndex, fillStyles, visibleCount } = stars;
      const ratio = layerSpeedRatio(layer.speedRatio, farSpeedRatio, reducedMotion);
      const scrollPx = cameraX * ratio;
      const size = layer.starSizePx;

      for (let index = 0; index < visibleCount; index += 1) {
        context.fillStyle = fillStyles[fillStyleIndex[index]];
        const screenX = wrapOffset(normalizedX[index] * width - scrollPx, width);
        context.fillRect(screenX, normalizedY[index] * height, size, size);
      }
    }
  }

  return { render };
}

export function starScrollSpeedPxPerSecond(lightSpeedMultiple) {
  if (!(lightSpeedMultiple > 0)) return 0;
  const speedLog10 = Math.log10(lightSpeedMultiple);
  if (speedLog10 <= STAR_SCROLL_REST_LOG10) return 0;
  if (speedLog10 < STAR_SCROLL_SLOWEST_LOG10) {
    const fade =
      (speedLog10 - STAR_SCROLL_REST_LOG10) / (STAR_SCROLL_SLOWEST_LOG10 - STAR_SCROLL_REST_LOG10);
    return STAR_SCROLL_DRIFT_PX_PER_SECOND * fade;
  }
  const clampedLog10 = Math.min(speedLog10, STAR_SCROLL_FASTEST_LOG10);
  const mix = (clampedLog10 - STAR_SCROLL_SLOWEST_LOG10) / (STAR_SCROLL_FASTEST_LOG10 - STAR_SCROLL_SLOWEST_LOG10);
  return (
    STAR_SCROLL_DRIFT_PX_PER_SECOND +
    (STAR_SCROLL_MAX_PX_PER_SECOND - STAR_SCROLL_DRIFT_PX_PER_SECOND) * mix
  );
}
