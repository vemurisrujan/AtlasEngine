
import { describe, expect, it } from "vitest";

import {
  geographicToWorld,
  worldToGeographic,
  haversineDistance
} from "../engine/coordinates";

describe("Atlas Coordinate Engine", () => {

  it("converts geographic coordinates to world coordinates", () => {
    const result = geographicToWorld({
      latitude: 0,
      longitude: 0
    });

    expect(result.x).toBeCloseTo(0.5);
    expect(result.y).toBeCloseTo(0.5);
  });

  it("converts world coordinates back to geographic coordinates", () => {
    const original = {
      latitude: 17.385,
      longitude: 78.4867
    };

    const world = geographicToWorld(original);
    const result = worldToGeographic(world);

    expect(result.latitude).toBeCloseTo(
      original.latitude,
      6
    );

    expect(result.longitude).toBeCloseTo(
      original.longitude,
      6
    );
  });

  it("calculates the distance between two GPS positions", () => {
    const distance = haversineDistance(
      {
        latitude: 0,
        longitude: 0
      },
      {
        latitude: 0,
        longitude: 1
      }
    );

    expect(distance).toBeGreaterThan(111000);
    expect(distance).toBeLessThan(112000);
  });

  it("rejects invalid geographic coordinates", () => {
    expect(() =>
      geographicToWorld({
        latitude: 100,
        longitude: 0
      })
    ).toThrow();
  });

});
