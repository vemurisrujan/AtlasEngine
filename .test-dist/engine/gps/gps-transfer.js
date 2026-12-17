"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.exportGPSData = exportGPSData;
exports.importGPSData = importGPSData;
const gps_storage_1 = require("./gps-storage");
const gps_validation_1 = require("./gps-validation");
function exportGPSData(storage) {
    const dataset = {
        version: 1,
        exportedAt: Date.now(),
        observations: (0, gps_storage_1.getGPSObservations)(storage)
    };
    return JSON.stringify(dataset, null, 2);
}
function importGPSData(json, storage) {
    let parsed;
    try {
        parsed = JSON.parse(json);
    }
    catch {
        throw new Error("Invalid GPS JSON file.");
    }
    if (typeof parsed !== "object" ||
        parsed === null ||
        !("version" in parsed) ||
        !("observations" in parsed)) {
        throw new Error("Invalid GPS dataset format.");
    }
    const dataset = parsed;
    if (dataset.version !== 1 ||
        !Array.isArray(dataset.observations)) {
        throw new Error("Unsupported GPS dataset version or format.");
    }
    for (const observation of dataset.observations) {
        const validation = (0, gps_validation_1.validateGPSObservation)(observation);
        if (!validation.valid) {
            throw new Error(`Invalid imported GPS observation: ${validation.errors.join(" ")}`);
        }
    }
    const existing = (0, gps_storage_1.getGPSObservations)(storage);
    const existingIds = new Set(existing.map(item => item.id));
    let imported = 0;
    let skipped = 0;
    for (const observation of dataset.observations) {
        if (existingIds.has(observation.id)) {
            skipped++;
            continue;
        }
        (0, gps_storage_1.saveGPSObservation)(observation, storage);
        existingIds.add(observation.id);
        imported++;
    }
    return {
        imported,
        skipped,
        total: existing.length + imported
    };
}
