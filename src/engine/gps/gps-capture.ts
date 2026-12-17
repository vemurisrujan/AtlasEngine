
import {
  DEFAULT_GPS_OPTIONS,
  type GPSCaptureOptions,
  type GPSObservation
} from "./gps-types";

import { validateGPSObservation } from "./gps-validation";

export class GPSCaptureError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "GPSCaptureError";
  }
}

function createObservationId(): string {
  if (
    typeof globalThis.crypto !== "undefined" &&
    typeof globalThis.crypto.randomUUID === "function"
  ) {
    return globalThis.crypto.randomUUID();
  }

  return `gps-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function mapPositionToObservation(
  position: GeolocationPosition
): GPSObservation {
  const observation: GPSObservation = {
    id: createObservationId(),
    latitude: position.coords.latitude,
    longitude: position.coords.longitude,
    accuracy: position.coords.accuracy,
    altitude: position.coords.altitude,
    altitudeAccuracy: position.coords.altitudeAccuracy,
    heading: position.coords.heading,
    speed: position.coords.speed,
    timestamp: position.timestamp,
    capturedAt: Date.now(),
    source: "browser-geolocation"
  };

  const validation = validateGPSObservation(observation);

  if (!validation.valid) {
    throw new GPSCaptureError(
      `Invalid GPS observation: ${validation.errors.join(" ")}`
    );
  }

  return observation;
}

export function captureCurrentGPSPosition(
  options: GPSCaptureOptions = DEFAULT_GPS_OPTIONS,
  geolocation?: Geolocation
): Promise<GPSObservation> {
  const gps = geolocation ??
    (typeof navigator !== "undefined"
      ? navigator.geolocation
      : undefined);

  if (!gps) {
    return Promise.reject(
      new GPSCaptureError("Browser geolocation is not available.")
    );
  }

  return new Promise((resolve, reject) => {
    gps.getCurrentPosition(
      (position) => {
        try {
          resolve(mapPositionToObservation(position));
        } catch (error) {
          reject(
            error instanceof Error
              ? error
              : new GPSCaptureError("Unable to process GPS position.")
          );
        }
      },
      (error) => {
        let message = "Unable to retrieve GPS position.";

        switch (error.code) {
          case 1:
            message = "Location permission was denied.";
            break;
          case 2:
            message = "GPS position is unavailable.";
            break;
          case 3:
            message = "GPS request timed out.";
            break;
        }

        reject(new GPSCaptureError(message));
      },
      {
        enableHighAccuracy: options.enableHighAccuracy,
        timeout: options.timeout,
        maximumAge: options.maximumAge
      }
    );
  });
}
