
import test from "node:test";
import assert from "node:assert/strict";

import {
  captureCurrentGPSPosition,
  GPSCaptureError
} from "../../engine/gps/gps-capture";

import type { GPSCaptureOptions } from "../../engine/gps/gps-types";

const options: GPSCaptureOptions = {
  enableHighAccuracy: true,
  timeout: 15000,
  maximumAge: 0
};

function createMockPosition(): GeolocationPosition {
  return {
    coords: {
      latitude: 17.385,
      longitude: 78.4867,
      accuracy: 8,
      altitude: 540,
      altitudeAccuracy: 5,
      heading: 90,
      speed: 2.5,
      toJSON: () => ({})
    },
    timestamp: 1797500000000,
    toJSON: () => ({})
  } as GeolocationPosition;
}

function createMockGeolocation(
  callback: (success: PositionCallback, error: PositionErrorCallback | null) => void
): Geolocation {
  return {
    getCurrentPosition: callback,
    watchPosition: () => 1,
    clearWatch: () => {}
  } as Geolocation;
}

test("captures a valid GPS observation", async () => {
  const mockGPS = createMockGeolocation((success) => {
    success(createMockPosition());
  });

  const result = await captureCurrentGPSPosition(options, mockGPS);

  assert.equal(result.latitude, 17.385);
  assert.equal(result.longitude, 78.4867);
  assert.equal(result.accuracy, 8);
  assert.equal(result.source, "browser-geolocation");
  assert.ok(result.id.length > 0);
  assert.ok(result.capturedAt > 0);
});

test("captures unavailable optional measurements as null", async () => {
  const position = createMockPosition();

  const mockPosition = {
    ...position,
    coords: {
      ...position.coords,
      altitude: null,
      altitudeAccuracy: null,
      heading: null,
      speed: null
    }
  } as GeolocationPosition;

  const mockGPS = createMockGeolocation((success) => {
    success(mockPosition);
  });

  const result = await captureCurrentGPSPosition(options, mockGPS);

  assert.equal(result.altitude, null);
  assert.equal(result.heading, null);
  assert.equal(result.speed, null);
});

test("reports denied location permission", async () => {
  const mockGPS = createMockGeolocation((success, error) => {
    error?.({
      code: 1,
      message: "Permission denied",
      PERMISSION_DENIED: 1,
      POSITION_UNAVAILABLE: 2,
      TIMEOUT: 3
    } as GeolocationPositionError);
  });

  await assert.rejects(
    captureCurrentGPSPosition(options, mockGPS),
    (error: Error) =>
      error instanceof GPSCaptureError &&
      error.message === "Location permission was denied."
  );
});

test("rejects invalid GPS coordinates", async () => {
  const position = createMockPosition();

  const invalidPosition = {
    ...position,
    coords: {
      ...position.coords,
      latitude: 95
    }
  } as GeolocationPosition;

  const mockGPS = createMockGeolocation((success) => {
    success(invalidPosition);
  });

  await assert.rejects(
    captureCurrentGPSPosition(options, mockGPS),
    /Invalid GPS observation/
  );
});
