
import test from "node:test";
import assert from "node:assert/strict";

import {
  geographicToWorld,
  worldToGeographic,
  haversineDistance
} from "../engine/coordinates";

test("geographic coordinates convert to world coordinates", () => {
  const result = geographicToWorld({
    latitude: 0,
    longitude: 0
  });

  assert.ok(Math.abs(result.x - 0.5) < 0.000001);
  assert.ok(Math.abs(result.y - 0.5) < 0.000001);
});

test("world coordinates convert back to geographic coordinates", () => {
  const original = {
    latitude: 17.385,
    longitude: 78.4867
  };

  const world = geographicToWorld(original);
  const result = worldToGeographic(world);

  assert.ok(
    Math.abs(result.latitude - original.latitude) < 0.000001
  );

  assert.ok(
    Math.abs(result.longitude - original.longitude) < 0.000001
  );
});

test("Haversine calculates geographic distance", () => {
  const distance = haversineDistance(
    { latitude: 0, longitude: 0 },
    { latitude: 0, longitude: 1 }
  );

  assert.ok(distance > 111000);
  assert.ok(distance < 112000);
});

test("invalid geographic coordinates are rejected", () => {
  assert.throws(() =>
    geographicToWorld({
      latitude: 100,
      longitude: 0
    })
  );
});
