"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const node_test_1 = __importDefault(require("node:test"));
const strict_1 = __importDefault(require("node:assert/strict"));
const gps_transfer_1 = require("../../engine/gps/gps-transfer");
const gps_storage_1 = require("../../engine/gps/gps-storage");
function createObservation(id) {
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
function createExport(observations) {
    return JSON.stringify({
        version: 1,
        exportedAt: Date.now(),
        observations
    });
}
function createMockStorage() {
    const values = new Map();
    return {
        getItem: (key) => values.get(key) ?? null,
        setItem: (key, value) => {
            values.set(key, value);
        },
        removeItem: (key) => {
            values.delete(key);
        }
    };
}
(0, node_test_1.default)("exports saved GPS observations as JSON", () => {
    const storage = createMockStorage();
    (0, gps_storage_1.saveGPSObservation)(createObservation("gps-001"), storage);
    const exported = JSON.parse((0, gps_transfer_1.exportGPSData)(storage));
    strict_1.default.equal(exported.version, 1);
    strict_1.default.equal(exported.observations.length, 1);
    strict_1.default.equal(exported.observations[0].id, "gps-001");
    (0, gps_storage_1.clearGPSObservations)(storage);
});
(0, node_test_1.default)("imports new GPS observations", () => {
    const storage = createMockStorage();
    const result = (0, gps_transfer_1.importGPSData)(createExport([
        createObservation("gps-001"),
        createObservation("gps-002")
    ]), storage);
    strict_1.default.equal(result.imported, 2);
    strict_1.default.equal(result.skipped, 0);
    strict_1.default.equal((0, gps_storage_1.getGPSObservations)(storage).length, 2);
    (0, gps_storage_1.clearGPSObservations)(storage);
});
(0, node_test_1.default)("skips duplicate observation IDs", () => {
    const storage = createMockStorage();
    (0, gps_storage_1.saveGPSObservation)(createObservation("gps-001"), storage);
    const result = (0, gps_transfer_1.importGPSData)(createExport([
        createObservation("gps-001"),
        createObservation("gps-002")
    ]), storage);
    strict_1.default.equal(result.imported, 1);
    strict_1.default.equal(result.skipped, 1);
    strict_1.default.equal((0, gps_storage_1.getGPSObservations)(storage).length, 2);
    (0, gps_storage_1.clearGPSObservations)(storage);
});
(0, node_test_1.default)("skips duplicate IDs within the imported file", () => {
    const storage = createMockStorage();
    const result = (0, gps_transfer_1.importGPSData)(createExport([
        createObservation("gps-001"),
        createObservation("gps-001")
    ]), storage);
    strict_1.default.equal(result.imported, 1);
    strict_1.default.equal(result.skipped, 1);
    strict_1.default.equal((0, gps_storage_1.getGPSObservations)(storage).length, 1);
    (0, gps_storage_1.clearGPSObservations)(storage);
});
(0, node_test_1.default)("rejects corrupted JSON", () => {
    const storage = createMockStorage();
    strict_1.default.throws(() => (0, gps_transfer_1.importGPSData)("{invalid-json", storage), /Invalid GPS JSON/);
    strict_1.default.equal((0, gps_storage_1.getGPSObservations)(storage).length, 0);
});
(0, node_test_1.default)("rejects invalid observations without partial import", () => {
    const storage = createMockStorage();
    const valid = createObservation("gps-001");
    const invalid = {
        ...createObservation("gps-002"),
        latitude: 100
    };
    strict_1.default.throws(() => (0, gps_transfer_1.importGPSData)(createExport([valid, invalid]), storage), /Invalid imported GPS observation/);
    strict_1.default.equal((0, gps_storage_1.getGPSObservations)(storage).length, 0);
});
(0, node_test_1.default)("rejects unsupported dataset versions", () => {
    const storage = createMockStorage();
    const unsupported = JSON.stringify({
        version: 2,
        observations: []
    });
    strict_1.default.throws(() => (0, gps_transfer_1.importGPSData)(unsupported, storage), /Unsupported GPS dataset/);
    strict_1.default.equal((0, gps_storage_1.getGPSObservations)(storage).length, 0);
});
