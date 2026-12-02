import { test } from "node:test";
import assert from "node:assert/strict";
import {
  formatDistanceFromSun,
  formatDiameter,
  formatSolarDay,
  formatYear,
  formatTemperature,
  formatMoons,
} from "../src/format.js";
import { PLANETS } from "../src/data/planets.js";

const EXPECTED_BY_PLANET_ID = {
  mercury: {
    distance: "57,900,000 km · 0.387 AU",
    diameter: "4,879 km",
    day: "175.9 Earth days",
    year: "88.0 days",
    temperature: "167 °C (averaged over day and night)",
    moons: "None",
  },
  venus: {
    distance: "108,200,000 km · 0.723 AU",
    diameter: "12,104 km",
    day: "116.8 Earth days",
    year: "224.7 days",
    temperature: "464 °C",
    moons: "None",
  },
  earth: {
    distance: "149,600,000 km · 1.000 AU",
    diameter: "12,756 km",
    day: "24.0 hours",
    year: "365.2 days",
    temperature: "15 °C",
    moons: "1",
  },
  mars: {
    distance: "228,000,000 km · 1.524 AU",
    diameter: "6,792 km",
    day: "24.7 hours",
    year: "687.0 days",
    temperature: "-65 °C",
    moons: "2 (as of December 2026)",
  },
  jupiter: {
    distance: "778,500,000 km · 5.204 AU",
    diameter: "142,984 km",
    day: "9.9 hours",
    year: "11.86 Earth years",
    temperature: "-110 °C (at 1 bar pressure)",
    moons: "115 (as of December 2026)",
  },
  saturn: {
    distance: "1,432,000,000 km · 9.572 AU",
    diameter: "120,536 km",
    day: "10.7 hours",
    year: "29.42 Earth years",
    temperature: "-140 °C (at 1 bar pressure)",
    moons: "293 (as of December 2026)",
  },
  uranus: {
    distance: "2,867,000,000 km · 19.165 AU",
    diameter: "51,118 km",
    day: "17.2 hours",
    year: "83.75 Earth years",
    temperature: "-195 °C (at 1 bar pressure)",
    moons: "29 (as of December 2026)",
  },
  neptune: {
    distance: "4,515,000,000 km · 30.181 AU",
    diameter: "49,528 km",
    day: "16.1 hours",
    year: "163.72 Earth years",
    temperature: "-200 °C (at 1 bar pressure)",
    moons: "16 (as of December 2026)",
  },
};

test("every planet in the dataset has an expected card entry", () => {
  assert.deepEqual(Object.keys(EXPECTED_BY_PLANET_ID), PLANETS.map((planet) => planet.id));
});

for (const planet of PLANETS) {
  test(`${planet.id} formats every card value from the dataset`, () => {
    const expected = EXPECTED_BY_PLANET_ID[planet.id];
    assert.equal(formatDistanceFromSun(planet.distanceFromSunKm), expected.distance);
    assert.equal(formatDiameter(planet.diameterKm), expected.diameter);
    assert.equal(formatSolarDay(planet.solarDayHours), expected.day);
    assert.equal(formatYear(planet.orbitalPeriodDays), expected.year);
    assert.equal(formatTemperature(planet.meanTemperatureCelsius, planet.temperatureNote), expected.temperature);
    assert.equal(formatMoons(planet.moonCount), expected.moons);
  });
}

test("solar day switches to Earth days at 100 hours", () => {
  assert.equal(formatSolarDay(99.9), "99.9 hours");
  assert.equal(formatSolarDay(100), "4.2 Earth days");
});

test("year switches to Earth years at 1,000 days", () => {
  assert.equal(formatYear(999.9), "999.9 days");
  assert.equal(formatYear(1000), "2.74 Earth years");
});

test("temperature omits the note when there is none", () => {
  assert.equal(formatTemperature(15, null), "15 °C");
});

test("formatted values contain no em dashes", () => {
  for (const planet of PLANETS) {
    const text = [
      formatDistanceFromSun(planet.distanceFromSunKm),
      formatTemperature(planet.meanTemperatureCelsius, planet.temperatureNote),
      formatMoons(planet.moonCount),
    ].join(" ");
    assert.ok(!text.includes("\u2014"));
  }
});
