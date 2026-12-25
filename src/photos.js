import { PLANETS } from "./data/planets.js";

// Each photograph is cut out on a transparent ground and lit from the left,
// where the Sun is. Saturn's includes its rings, so its globe is a smaller
// share of the picture.
const SATURN_GLOBE_SHARE = 0.4344;

const photos = new Map();

export function loadPhoto(planetId) {
  if (photos.has(planetId)) return;
  const planet = PLANETS.find((candidate) => candidate.id === planetId);
  if (!planet) return;
  const image = new Image();
  image.addEventListener("error", () => photos.delete(planetId), { once: true });
  image.src = planet.image.path;
  photos.set(planetId, image);
}

function isReady(image) {
  return Boolean(image?.complete && image.naturalWidth > 0);
}

export function drawPhoto(context, planetId, centerX, centerY, radiusPx) {
  const image = photos.get(planetId);
  if (!isReady(image)) return false;
  const globeShare = planetId === "saturn" ? SATURN_GLOBE_SHARE : 1;
  const widthPx = (2 * radiusPx) / globeShare;
  const heightPx = (widthPx * image.naturalHeight) / image.naturalWidth;
  context.imageSmoothingQuality = "high";
  context.drawImage(image, centerX - widthPx / 2, centerY - heightPx / 2, widthPx, heightPx);
  return true;
}
