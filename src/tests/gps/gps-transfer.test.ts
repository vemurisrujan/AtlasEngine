
import test from "node:test";
import assert from "node:assert/strict";

import {
  exportGPSData,
  importGPSData
} from "../../engine/gps/gps-transfer";

import {
  getGPSObservations,
  saveGPSObservation,
  clearGPSObservations
} from "../../engine/gps/gps-storage";

import type { GPSObservation } from "../../engine/gps/gps-types";

function createObservation(id: string): GPSObservation {
  return {
    id,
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
}

function createExport(observations: GPSObservation[]): string {
  return JSON.stringify({
    version: 1,
    exportedAt: Date.now(),
    observations
  });
}

function createMockStorage(): Storage {
  const values = new Map<string, string>();

  return {
    getItem: (key: string) => values.get(key) ?? null,

    setItem: (key: string, value: string) => {
      values.set(key, value);
    },

    removeItem: (key: string) => {
      values.delete(key);
    }
  } as Storage;
}

test("exports saved GPS observations as JSON", () => {
  const storage = createMockStorage();

  saveGPSObservation(createObservation("gps-001"), storage);

  const exported = JSON.parse(exportGPSData(storage));

  assert.equal(exported.version, 1);
  assert.equal(exported.observations.length, 1);
  assert.equal(exported.observations[0].id, "gps-001");

  clearGPSObservations(storage);
});

test("imports new GPS observations", () => {
  const storage = createMockStorage();

  const result = importGPSData(
    createExport([
      createObservation("gps-001"),
      createObservation("gps-002")
    ]),
    storage
  );

  assert.equal(result.imported, 2);
  assert.equal(result.skipped, 0);
  assert.equal(getGPSObservations(storage).length, 2);

  clearGPSObservations(storage);
});

test("skips duplicate observation IDs", () => {
  const storage = createMockStorage();

  saveGPSObservation(createObservation("gps-001"), storage);

  const result = importGPSData(
    createExport([
      createObservation("gps-001"),
      createObservation("gps-002")
    ]),
    storage
  );

  assert.equal(result.imported, 1);
  assert.equal(result.skipped, 1);
  assert.equal(getGPSObservations(storage).length, 2);

  clearGPSObservations(storage);
});

test("skips duplicate IDs within the imported file", () => {
  const storage = createMockStorage();

  const result = importGPSData(
    createExport([
      createObservation("gps-001"),
      createObservation("gps-001")
    ]),
    storage
  );

  assert.equal(result.imported, 1);
  assert.equal(result.skipped, 1);
  assert.equal(getGPSObservations(storage).length, 1);

  clearGPSObservations(storage);
});

test("rejects corrupted JSON", () => {
  const storage = createMockStorage();

  assert.throws(
    () => importGPSData("{invalid-json", storage),
    /Invalid GPS JSON/
  );

  assert.equal(getGPSObservations(storage).length, 0);
});

test("rejects invalid observations without partial import", () => {
  const storage = createMockStorage();

  const valid = createObservation("gps-001");

  const invalid = {
    ...createObservation("gps-002"),
    latitude: 100
  };

  assert.throws(
    () => importGPSData(
      createExport([valid, invalid]),
      storage
    ),
    /Invalid imported GPS observation/
  );

  assert.equal(getGPSObservations(storage).length, 0);
});

test("rejects unsupported dataset versions", () => {
  const storage = createMockStorage();

  const unsupported = JSON.stringify({
    version: 2,
    observations: []
  });

  assert.throws(
    () => importGPSData(unsupported, storage),
    /Unsupported GPS dataset/
  );

  assert.equal(getGPSObservations(storage).length, 0);
});
