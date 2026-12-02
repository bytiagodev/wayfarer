export const LAYERS = [
  { name: "far", speedRatio: 0.04, density: 0.0004, starSizePx: 1, minAlpha: 0.25, maxAlpha: 0.6 },
  { name: "middle", speedRatio: 0.12, density: 0.00015, starSizePx: 1.5, minAlpha: 0.4, maxAlpha: 0.8 },
  { name: "near", speedRatio: 0.35, density: 0.00003, starSizePx: 2, minAlpha: 0.6, maxAlpha: 1 },
];

export const REDUCED_MOTION_SPEED_BLEND = 0.85;

const MAX_STARS_PER_LAYER = 4000;
const COLOR_BUCKET_COUNT = 8;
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

function buildColorBuckets(layer) {
  const buckets = [];
  for (let index = 0; index < COLOR_BUCKET_COUNT; index += 1) {
    const mix = index / (COLOR_BUCKET_COUNT - 1);
    const alpha = layer.minAlpha + (layer.maxAlpha - layer.minAlpha) * mix;
    buckets.push({ alpha });
  }
  return buckets;
}

function createLayerStars(layer, layerIndex) {
  const random = createSeededRandom(1013 + layerIndex * 7919);
  const buckets = buildColorBuckets(layer);
  const stars = [];
  for (let index = 0; index < MAX_STARS_PER_LAYER; index += 1) {
    const alphaBucket = Math.floor(random() * COLOR_BUCKET_COUNT);
    const tintIndex = Math.floor(random() * STAR_TINTS.length);
    stars.push({
      normalizedX: random(),
      normalizedY: random(),
      colorIndex: tintIndex * COLOR_BUCKET_COUNT + alphaBucket,
      alpha: buckets[alphaBucket].alpha,
      tintIndex,
    });
  }

  const count = stars.length;
  const normalizedX = new Float32Array(count);
  const normalizedY = new Float32Array(count);
  const colorIndex = new Uint16Array(count);
  stars.forEach((star, index) => {
    normalizedX[index] = star.normalizedX;
    normalizedY[index] = star.normalizedY;
    colorIndex[index] = star.colorIndex;
  });

  const fillStyles = [];
  for (let tintIndex = 0; tintIndex < STAR_TINTS.length; tintIndex += 1) {
    const [red, green, blue] = STAR_TINTS[tintIndex];
    for (let bucketIndex = 0; bucketIndex < COLOR_BUCKET_COUNT; bucketIndex += 1) {
      fillStyles.push(`rgba(${red}, ${green}, ${blue}, ${buckets[bucketIndex].alpha.toFixed(3)})`);
    }
  }

  return { layer, normalizedX, normalizedY, colorIndex, fillStyles, visibleCount: 0 };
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
      const { layer, normalizedX, normalizedY, colorIndex, fillStyles, visibleCount } = stars;
      const ratio = layerSpeedRatio(layer.speedRatio, farSpeedRatio, reducedMotion);
      const scrollPx = cameraX * ratio;
      const size = layer.starSizePx;
      let activeColorIndex = -1;

      for (let index = 0; index < visibleCount; index += 1) {
        if (colorIndex[index] !== activeColorIndex) {
          activeColorIndex = colorIndex[index];
          context.fillStyle = fillStyles[activeColorIndex];
        }
        const x = wrapOffset(normalizedX[index] * width - scrollPx, width);
        context.fillRect(x, normalizedY[index] * height, size, size);
      }
    }
  }

  return { render };
}
