"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getGPSObservations = getGPSObservations;
exports.saveGPSObservation = saveGPSObservation;
exports.deleteGPSObservation = deleteGPSObservation;
exports.clearGPSObservations = clearGPSObservations;
const gps_validation_1 = require("./gps-validation");
const GPS_STORAGE_KEY = "atlas-gps-observations";
const GPS_STORAGE_VERSION = 1;
function resolveStorage(storage) {
    if (storage)
        return storage;
    if (typeof window === "undefined" || !window.localStorage) {
        throw new Error("Browser local storage is not available.");
    }
    return window.localStorage;
}
function readDataset(storage) {
    const saved = storage.getItem(GPS_STORAGE_KEY);
    if (!saved) {
        return {
            version: GPS_STORAGE_VERSION,
            observations: []
        };
    }
    let parsed;
    try {
        parsed = JSON.parse(saved);
    }
    catch {
        throw new Error("GPS storage contains invalid JSON.");
    }
    if (typeof parsed !== "object" ||
        parsed === null ||
        !("version" in parsed) ||
        !("observations" in parsed)) {
        throw new Error("Invalid GPS storage dataset.");
    }
    const dataset = parsed;
    if (dataset.version !== GPS_STORAGE_VERSION ||
        !Array.isArray(dataset.observations)) {
        throw new Error("Unsupported GPS storage format.");
    }
    for (const observation of dataset.observations) {
        const result = (0, gps_validation_1.validateGPSObservation)(observation);
        if (!result.valid) {
            throw new Error(`Invalid stored GPS observation: ${result.errors.join(" ")}`);
        }
    }
    return dataset;
}
function writeDataset(storage, observations) {
    const dataset = {
        version: GPS_STORAGE_VERSION,
        observations
    };
    storage.setItem(GPS_STORAGE_KEY, JSON.stringify(dataset));
}
function getGPSObservations(storage) {
    const target = resolveStorage(storage);
    return readDataset(target).observations;
}
function saveGPSObservation(observation, storage) {
    const target = resolveStorage(storage);
    const validation = (0, gps_validation_1.validateGPSObservation)(observation);
    if (!validation.valid) {
        throw new Error(`Cannot save invalid GPS observation: ${validation.errors.join(" ")}`);
    }
    const dataset = readDataset(target);
    if (dataset.observations.some(item => item.id === observation.id)) {
        throw new Error("GPS observation already exists.");
    }
    const updated = [...dataset.observations, observation];
    writeDataset(target, updated);
    return updated;
}
function deleteGPSObservation(observationId, storage) {
    const target = resolveStorage(storage);
    const dataset = readDataset(target);
    const updated = dataset.observations.filter(item => item.id !== observationId);
    writeDataset(target, updated);
    return updated;
}
function clearGPSObservations(storage) {
    const target = resolveStorage(storage);
    target.removeItem(GPS_STORAGE_KEY);
}
