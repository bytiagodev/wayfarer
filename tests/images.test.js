import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { PLANETS } from "../src/data/planets.js";
import { SUN_PHOTO_URL } from "../src/sun.js";
import { SHIP_PHOTO_URL } from "../src/ship.js";

const repoPath = (relativePath) => fileURLToPath(new URL(`../${relativePath}`, import.meta.url));

test("every planet has an image that exists with alt text, credit and an https source", () => {
  for (const planet of PLANETS) {
    const { path, alt, credit, sourceUrl } = planet.image;
    assert.ok(existsSync(repoPath(path)), `${planet.id} file`);
    assert.ok(statSync(repoPath(path)).size > 0, `${planet.id} size`);
    assert.equal(path, `assets/planets/${planet.id}.webp`);
    assert.ok(alt.trim().length > 0, `${planet.id} alt`);
    assert.ok(credit.trim().length > 0, `${planet.id} credit`);
    assert.match(sourceUrl, /^https:\/\//, `${planet.id} sourceUrl`);
    assert.ok(!(alt + credit).includes(String.fromCharCode(0x2014)), `${planet.id} dash`);
  }
});

test("the photographs of the Sun and the ship exist", () => {
  for (const path of [SUN_PHOTO_URL, SHIP_PHOTO_URL]) assert.ok(statSync(repoPath(path)).size > 0, path);
});

test("the About page credits every planet with the source in the data", () => {
  const about = readFileSync(repoPath("about.html"), "utf8");
  for (const planet of PLANETS) {
    assert.ok(about.includes(`<strong>${planet.name}</strong>${planet.image.credit}.`), `${planet.id} credit`);
    assert.ok(about.includes(`href="${planet.image.sourceUrl}"`), `${planet.id} source`);
  }
});

test("every local file the pages and styles name exists", () => {
  for (const file of ["index.html", "about.html", "styles/font.css"]) {
    const text = readFileSync(repoPath(file), "utf8");
    const paths = [...text.matchAll(/(?:href|src)="([^":#]+)"|url\("\.\.\/([^"]+)"\)/g)].map((match) => match[1] ?? match[2]);
    assert.ok(paths.length > 0, file);
    for (const path of paths) assert.ok(existsSync(repoPath(path)), `${file}: ${path}`);
  }
});
