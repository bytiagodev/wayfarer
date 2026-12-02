import { test } from "node:test";
import assert from "node:assert/strict";
import { buildCreditRows } from "../src/about.js";
import { PLANETS } from "../src/data/planets.js";

const EXPECTED_CREDITS = [
  "NASA/Johns Hopkins University Applied Physics Laboratory/Carnegie Institution of Washington",
  "NASA/JPL-Caltech",
  "NASA",
  "JPL/NASA/STScI",
  "NASA/JPL/University of Arizona",
  "NASA/JPL/Space Science Institute",
  "NASA/JPL-Caltech",
  "NASA/JPL",
];

test("credit rows hold one row per planet with the exact credit strings", () => {
  const rows = buildCreditRows(PLANETS);

  assert.equal(rows.length, PLANETS.length);
  assert.deepEqual(
    rows.map((row) => row.planetName),
    ["Mercury", "Venus", "Earth", "Mars", "Jupiter", "Saturn", "Uranus", "Neptune"],
  );
  assert.deepEqual(rows.map((row) => row.credit), EXPECTED_CREDITS);
  assert.deepEqual(
    rows.map((row) => row.sourceUrl),
    PLANETS.map((planet) => planet.image.sourceUrl),
  );
});
