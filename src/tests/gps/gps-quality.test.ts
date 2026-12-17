
import test from "node:test";
import assert from "node:assert/strict";

import {
  classifyGPSAccuracy,
  evaluateGPSQuality,
  isDuplicateGPSObservation,
  filterGPSObservations
} from "../../engine/gps/gps-quality";

import type { GPSObservation } from "../../engine/gps/gps-types";

function createObservation(
  id: string,
  latitude: number,
  longitude: number,
  accuracy: number
): GPSObservation {
  return {
    id,
    latitude,
    longitude,
    accuracy,
    altitude: null,
    altitudeAccuracy: null,
    heading: null,
    speed: null,
    timestamp: 1797500000000,
    capturedAt: 1797500000100,
    source: "browser-geolocation"
  };
}

test("classifies high GPS accuracy", () => {
  assert.equal(classifyGPSAccuracy(5), "high");
  assert.equal(classifyGPSAccuracy(10), "high");
});

test("classifies medium GPS accuracy", () => {
  assert.equal(classifyGPSAccuracy(15), "medium");
  assert.equal(classifyGPSAccuracy(30), "medium");
});

test("classifies low GPS accuracy", () => {
  assert.equal(classifyGPSAccuracy(50), "low");
  assert.equal(classifyGPSAccuracy(127), "low");
});

test("rejects invalid accuracy values", () => {
  assert.throws(() => classifyGPSAccuracy(-1));
  assert.throws(() => classifyGPSAccuracy(Number.NaN));
});

test("evaluates road survey suitability", () => {
  const observation = createObservation(
    "gps-001",
    17.385,
    78.4867,
    8
  );

  const result = evaluateGPSQuality(observation, 15);

  assert.equal(result.quality, "high");
  assert.equal(result.suitableForRoadSurvey, true);
});

test("rejects low-quality observations for road survey", () => {
  const observation = createObservation(
    "gps-002",
    17.385,
    78.4867,
    95
  );

  const result = evaluateGPSQuality(observation, 15);

  assert.equal(result.quality, "low");
  assert.equal(result.suitableForRoadSurvey, false);
});

test("detects repeated coordinates within minimum distance", () => {
  const first = createObservation(
    "gps-001",
    17.385,
    78.4867,
    5
  );

  const second = createObservation(
    "gps-002",
    17.385,
    78.4867,
    5
  );

  assert.equal(
    isDuplicateGPSObservation(first, second, 1),
    true
  );
});

test("keeps observations separated by sufficient distance", () => {
  const first = createObservation(
    "gps-001",
    17.385,
    78.4867,
    5
  );

  const second = createObservation(
    "gps-002",
    17.386,
    78.4867,
    5
  );

  assert.equal(
    isDuplicateGPSObservation(first, second, 1),
    false
  );
});

test("filters inaccurate and repeated observations", () => {
  const observations = [
    createObservation("gps-001", 17.385, 78.4867, 5),
    createObservation("gps-002", 17.385, 78.4867, 5),
    createObservation("gps-003", 17.386, 78.4867, 8),
    createObservation("gps-004", 17.387, 78.4867, 95)
  ];

  const result = filterGPSObservations(observations, {
    maximumAccuracy: 15,
    minimumDistance: 1
  });

  assert.equal(result.length, 2);
  assert.equal(result[0].id, "gps-001");
  assert.equal(result[1].id, "gps-003");
});

test("rejects invalid filter settings", () => {
  assert.throws(() =>
    filterGPSObservations([], {
      maximumAccuracy: -1,
      minimumDistance: 1
    })
  );

  assert.throws(() =>
    filterGPSObservations([], {
      maximumAccuracy: 15,
      minimumDistance: -1
    })
  );
});
