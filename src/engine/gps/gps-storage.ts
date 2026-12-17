
import type { GPSObservation } from "./gps-types";
import { validateGPSObservation } from "./gps-validation";

const GPS_STORAGE_KEY = "atlas-gps-observations";
const GPS_STORAGE_VERSION = 1;

interface GPSStorageDataset {
  version: number;
  observations: GPSObservation[];
}

type GPSStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

function resolveStorage(storage?: GPSStorage): GPSStorage {
  if (storage) return storage;

  if (typeof window === "undefined" || !window.localStorage) {
    throw new Error("Browser local storage is not available.");
  }

  return window.localStorage;
}

function readDataset(storage: GPSStorage): GPSStorageDataset {
  const saved = storage.getItem(GPS_STORAGE_KEY);

  if (!saved) {
    return {
      version: GPS_STORAGE_VERSION,
      observations: []
    };
  }

  let parsed: unknown;

  try {
    parsed = JSON.parse(saved);
  } catch {
    throw new Error("GPS storage contains invalid JSON.");
  }

  if (
    typeof parsed !== "object" ||
    parsed === null ||
    !("version" in parsed) ||
    !("observations" in parsed)
  ) {
    throw new Error("Invalid GPS storage dataset.");
  }

  const dataset = parsed as GPSStorageDataset;

  if (
    dataset.version !== GPS_STORAGE_VERSION ||
    !Array.isArray(dataset.observations)
  ) {
    throw new Error("Unsupported GPS storage format.");
  }

  for (const observation of dataset.observations) {
    const result = validateGPSObservation(observation);

    if (!result.valid) {
      throw new Error(
        `Invalid stored GPS observation: ${result.errors.join(" ")}`
      );
    }
  }

  return dataset;
}

function writeDataset(
  storage: GPSStorage,
  observations: GPSObservation[]
): void {
  const dataset: GPSStorageDataset = {
    version: GPS_STORAGE_VERSION,
    observations
  };

  storage.setItem(GPS_STORAGE_KEY, JSON.stringify(dataset));
}

export function getGPSObservations(
  storage?: GPSStorage
): GPSObservation[] {
  const target = resolveStorage(storage);
  return readDataset(target).observations;
}

export function saveGPSObservation(
  observation: GPSObservation,
  storage?: GPSStorage
): GPSObservation[] {
  const target = resolveStorage(storage);

  const validation = validateGPSObservation(observation);

  if (!validation.valid) {
    throw new Error(
      `Cannot save invalid GPS observation: ${validation.errors.join(" ")}`
    );
  }

  const dataset = readDataset(target);

  if (dataset.observations.some(item => item.id === observation.id)) {
    throw new Error("GPS observation already exists.");
  }

  const updated = [...dataset.observations, observation];

  writeDataset(target, updated);

  return updated;
}

export function deleteGPSObservation(
  observationId: string,
  storage?: GPSStorage
): GPSObservation[] {
  const target = resolveStorage(storage);
  const dataset = readDataset(target);

  const updated = dataset.observations.filter(
    item => item.id !== observationId
  );

  writeDataset(target, updated);

  return updated;
}

export function clearGPSObservations(
  storage?: GPSStorage
): void {
  const target = resolveStorage(storage);
  target.removeItem(GPS_STORAGE_KEY);
}
