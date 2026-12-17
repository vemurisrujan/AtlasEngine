
import type { GPSObservation } from "./gps-types";
import { haversineDistance } from "../coordinates";

export type GPSQualityLevel = "high" | "medium" | "low";

export interface GPSQualityResult {
  quality: GPSQualityLevel;
  accuracy: number;
  suitableForRoadSurvey: boolean;
  reason: string;
}

export interface GPSFilterOptions {
  maximumAccuracy: number;
  minimumDistance: number;
}

export const DEFAULT_GPS_FILTER_OPTIONS: GPSFilterOptions = {
  maximumAccuracy: 15,
  minimumDistance: 1
};

export function classifyGPSAccuracy(
  accuracy: number
): GPSQualityLevel {
  if (!Number.isFinite(accuracy) || accuracy < 0) {
    throw new Error("GPS accuracy must be a non-negative finite number.");
  }

  if (accuracy <= 10) return "high";
  if (accuracy <= 30) return "medium";

  return "low";
}

export function evaluateGPSQuality(
  observation: GPSObservation,
  maximumAccuracy = DEFAULT_GPS_FILTER_OPTIONS.maximumAccuracy
): GPSQualityResult {
  if (!Number.isFinite(maximumAccuracy) || maximumAccuracy < 0) {
    throw new Error("Maximum accuracy must be a non-negative finite number.");
  }

  const quality = classifyGPSAccuracy(observation.accuracy);
  const suitableForRoadSurvey =
    observation.accuracy <= maximumAccuracy;

  let reason = "GPS accuracy meets the configured survey threshold.";

  if (!suitableForRoadSurvey) {
    reason = `Accuracy is ${observation.accuracy} metres; maximum allowed is ${maximumAccuracy} metres.`;
  }

  return {
    quality,
    accuracy: observation.accuracy,
    suitableForRoadSurvey,
    reason
  };
}

export function isDuplicateGPSObservation(
  current: GPSObservation,
  previous: GPSObservation,
  minimumDistance = DEFAULT_GPS_FILTER_OPTIONS.minimumDistance
): boolean {
  if (!Number.isFinite(minimumDistance) || minimumDistance < 0) {
    throw new Error("Minimum distance must be a non-negative finite number.");
  }

  const distance = haversineDistance(
    {
      latitude: current.latitude,
      longitude: current.longitude
    },
    {
      latitude: previous.latitude,
      longitude: previous.longitude
    }
  );

  return distance < minimumDistance;
}

export function filterGPSObservations(
  observations: GPSObservation[],
  options: GPSFilterOptions = DEFAULT_GPS_FILTER_OPTIONS
): GPSObservation[] {
  if (
    !Number.isFinite(options.maximumAccuracy) ||
    options.maximumAccuracy < 0
  ) {
    throw new Error("Maximum accuracy must be a non-negative finite number.");
  }

  if (
    !Number.isFinite(options.minimumDistance) ||
    options.minimumDistance < 0
  ) {
    throw new Error("Minimum distance must be a non-negative finite number.");
  }

  const accepted: GPSObservation[] = [];

  for (const observation of observations) {
    if (observation.accuracy > options.maximumAccuracy) {
      continue;
    }

    const previous = accepted[accepted.length - 1];

    if (
      previous &&
      isDuplicateGPSObservation(
        observation,
        previous,
        options.minimumDistance
      )
    ) {
      continue;
    }

    accepted.push(observation);
  }

  return accepted;
}
