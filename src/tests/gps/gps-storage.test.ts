
import test from "node:test";
import assert from "node:assert/strict";

import {
  getGPSObservations,
  saveGPSObservation,
  deleteGPSObservation,
  clearGPSObservations
} from "../../engine/gps/gps-storage";

import type { GPSObservation } from "../../engine/gps/gps-types";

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

test("returns an empty list when no observations exist", () => {
  const storage = createMockStorage();

  assert.deepEqual(getGPSObservations(storage), []);
});

test("saves and retrieves a GPS observation", () => {
  const storage = createMockStorage();
  const observation = createObservation("gps-001");

  saveGPSObservation(observation, storage);

  assert.deepEqual(
    getGPSObservations(storage),
    [observation]
  );
});

test("rejects duplicate observation IDs", () => {
  const storage = createMockStorage();
  const observation = createObservation("gps-001");

  saveGPSObservation(observation, storage);

  assert.throws(
    () => saveGPSObservation(observation, storage),
    /already exists/
  );
});

test("rejects invalid GPS observations", () => {
  const storage = createMockStorage();

  const invalid = {
    ...createObservation("gps-invalid"),
    latitude: 100
  };

  assert.throws(
    () => saveGPSObservation(invalid, storage),
    /Cannot save invalid GPS observation/
  );
});

test("deletes an observation by ID", () => {
  const storage = createMockStorage();

  saveGPSObservation(createObservation("gps-001"), storage);
  saveGPSObservation(createObservation("gps-002"), storage);

  const remaining = deleteGPSObservation("gps-001", storage);

  assert.equal(remaining.length, 1);
  assert.equal(remaining[0].id, "gps-002");
});

test("clears all GPS observations", () => {
  const storage = createMockStorage();

  saveGPSObservation(createObservation("gps-001"), storage);
  saveGPSObservation(createObservation("gps-002"), storage);

  clearGPSObservations(storage);

  assert.deepEqual(getGPSObservations(storage), []);
});

test("rejects corrupted GPS storage JSON", () => {
  const storage = createMockStorage();

  storage.setItem("atlas-gps-observations", "{invalid-json");

  assert.throws(
    () => getGPSObservations(storage),
    /invalid JSON/
  );
});
