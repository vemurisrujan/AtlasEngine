
import test from "node:test";
import assert from "node:assert/strict";

import { validateGPSObservation } from "../../engine/gps/gps-validation";
import type { GPSObservation } from "../../engine/gps/gps-types";

const validObservation: GPSObservation = {
  id: "gps-001",
  latitude: 17.385,
  longitude: 78.4867,
  accuracy: 8,
  altitude: 540,
  altitudeAccuracy: 5,
  heading: 90,
  speed: 2.5,
  timestamp: 1797500000000,
  capturedAt: 1797500000100,
  source: "browser-geolocation"
};

test("accepts a valid GPS observation", () => {
  const result = validateGPSObservation(validObservation);
  assert.equal(result.valid, true);
  assert.deepEqual(result.errors, []);
});

test("rejects latitude outside valid range", () => {
  const result = validateGPSObservation({
    ...validObservation,
    latitude: 95
  });

  assert.equal(result.valid, false);
  assert.ok(result.errors.some(error => error.includes("Latitude")));
});

test("rejects longitude outside valid range", () => {
  const result = validateGPSObservation({
    ...validObservation,
    longitude: 200
  });

  assert.equal(result.valid, false);
  assert.ok(result.errors.some(error => error.includes("Longitude")));
});

test("rejects negative GPS accuracy", () => {
  const result = validateGPSObservation({
    ...validObservation,
    accuracy: -5
  });

  assert.equal(result.valid, false);
});

test("accepts null optional measurements", () => {
  const result = validateGPSObservation({
    ...validObservation,
    altitude: null,
    altitudeAccuracy: null,
    heading: null,
    speed: null
  });

  assert.equal(result.valid, true);
});

test("rejects invalid heading", () => {
  const result = validateGPSObservation({
    ...validObservation,
    heading: 360
  });

  assert.equal(result.valid, false);
});

test("rejects negative speed", () => {
  const result = validateGPSObservation({
    ...validObservation,
    speed: -1
  });

  assert.equal(result.valid, false);
});
