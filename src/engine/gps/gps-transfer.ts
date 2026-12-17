
import type { GPSObservation } from "./gps-types";

import {
  getGPSObservations,
  saveGPSObservation
} from "./gps-storage";

import { validateGPSObservation } from "./gps-validation";

type GPSStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

interface GPSExportDataset {
  version: 1;
  exportedAt: number;
  observations: GPSObservation[];
}

export interface GPSImportResult {
  imported: number;
  skipped: number;
  total: number;
}

export function exportGPSData(storage?: GPSStorage): string {
  const dataset: GPSExportDataset = {
    version: 1,
    exportedAt: Date.now(),
    observations: getGPSObservations(storage)
  };

  return JSON.stringify(dataset, null, 2);
}

export function importGPSData(
  json: string,
  storage?: GPSStorage
): GPSImportResult {
  let parsed: unknown;

  try {
    parsed = JSON.parse(json);
  } catch {
    throw new Error("Invalid GPS JSON file.");
  }

  if (
    typeof parsed !== "object" ||
    parsed === null ||
    !("version" in parsed) ||
    !("observations" in parsed)
  ) {
    throw new Error("Invalid GPS dataset format.");
  }

  const dataset = parsed as GPSExportDataset;

  if (
    dataset.version !== 1 ||
    !Array.isArray(dataset.observations)
  ) {
    throw new Error("Unsupported GPS dataset version or format.");
  }

  for (const observation of dataset.observations) {
    const validation = validateGPSObservation(observation);

    if (!validation.valid) {
      throw new Error(
        `Invalid imported GPS observation: ${validation.errors.join(" ")}`
      );
    }
  }

  const existing = getGPSObservations(storage);
  const existingIds = new Set(existing.map(item => item.id));

  let imported = 0;
  let skipped = 0;

  for (const observation of dataset.observations) {
    if (existingIds.has(observation.id)) {
      skipped++;
      continue;
    }

    saveGPSObservation(observation, storage);
    existingIds.add(observation.id);
    imported++;
  }

  return {
    imported,
    skipped,
    total: existing.length + imported
  };
}
