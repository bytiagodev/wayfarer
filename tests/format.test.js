import { test } from "node:test";
import assert from "node:assert/strict";
import {
  formatDistanceFromSun,
  formatDiameter,
  formatSolarDay,
  formatYear,
  formatTemperature,
  formatMoons,
  formatLightTime,
  formatSunlightAge,
  formatDuration,
  distanceToPlanetKm,
} from "../src/format.js";
import { PLANETS } from "../src/data/planets.js";

const EXPECTED_BY_PLANET_ID = {
  mercury: {
    distance: "57,900,000 km",
    diameter: "4,879 km",
    day: "175.9 Earth days",
    year: "88.0 days",
    temperature: "167 °C (averaged over day and night)",
    moons: "None",
  },
  venus: {
    distance: "108,200,000 km",
    diameter: "12,104 km",
    day: "116.8 Earth days",
    year: "224.7 days",
    temperature: "464 °C",
    moons: "None",
  },
  earth: {
    distance: "149,600,000 km",
    diameter: "12,756 km",
    day: "24.0 hours",
    year: "365.2 days",
    temperature: "15 °C",
    moons: "1",
  },
  mars: {
    distance: "228,000,000 km",
    diameter: "6,792 km",
    day: "24.7 hours",
    year: "687.0 days",
    temperature: "-65 °C",
    moons: "2 (as of December 2026)",
  },
  jupiter: {
    distance: "778,500,000 km",
    diameter: "142,984 km",
    day: "9.9 hours",
    year: "11.86 Earth years",
    temperature: "-110 °C (at 1 bar pressure)",
    moons: "115 (as of December 2026)",
  },
  saturn: {
    distance: "1,432,000,000 km",
    diameter: "120,536 km",
    day: "10.7 hours",
    year: "29.42 Earth years",
    temperature: "-140 °C (at 1 bar pressure)",
    moons: "293 (as of December 2026)",
  },
  uranus: {
    distance: "2,867,000,000 km",
    diameter: "51,118 km",
    day: "17.2 hours",
    year: "83.75 Earth years",
    temperature: "-195 °C (at 1 bar pressure)",
    moons: "29 (as of December 2026)",
  },
  neptune: {
    distance: "4,515,000,000 km",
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

test("light time uses seconds under a minute", () => {
  assert.equal(formatLightTime(0), "0 seconds");
  assert.equal(formatLightTime(299_792.458), "1 second");
  assert.equal(formatLightTime(299_792.458 * 30), "30 seconds");
});

test("light time rolls 59.6 seconds over to minutes", () => {
  assert.equal(formatLightTime(299_792.458 * 59.6), "1.0 minutes");
});

test("light time uses minutes with one decimal under an hour", () => {
  assert.equal(formatLightTime(20_100_000), "1.1 minutes");
  assert.equal(formatLightTime(149_600_000), "8.3 minutes");
  assert.equal(formatLightTime(778_500_000), "43.3 minutes");
});

test("light time uses hours and minutes beyond an hour", () => {
  assert.equal(formatLightTime(4_515_000_000), "4 h 11 min");
  assert.equal(formatLightTime(299_792.458 * 3600), "1 h 0 min");
  assert.equal(formatLightTime(299_792.458 * 3599.9), "1 h 0 min");
});

test("sunlight age wraps the light time in a sentence", () => {
  assert.equal(formatSunlightAge(149_600_000), "Sunlight takes 8.3 minutes to get here.");
});

test("distance to a planet is measured to its world position and never negative", () => {
  const mars = PLANETS.find((planet) => planet.id === "mars");
  assert.equal(distanceToPlanetKm(200_000_000, mars), 28_000_000);
  assert.equal(distanceToPlanetKm(300_000_000, mars), 0);
});

test("travel times use the largest unit that fits", () => {
  assert.equal(formatDuration(0.4), "under a second");
  assert.equal(formatDuration(1), "1 second");
  assert.equal(formatDuration(45), "45 seconds");
  assert.equal(formatDuration(126), "2 minutes");
  assert.equal(formatDuration(3_600), "1 hour");
  assert.equal(formatDuration(13 * 86_400), "13 days");
  assert.equal(formatDuration(1.7 * 31_557_600), "1.7 years");
  assert.equal(formatDuration(52 * 31_557_600), "52 years");
});
