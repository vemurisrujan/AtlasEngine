"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const node_test_1 = __importDefault(require("node:test"));
const strict_1 = __importDefault(require("node:assert/strict"));
const gps_storage_1 = require("../../engine/gps/gps-storage");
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
(0, node_test_1.default)("returns an empty list when no observations exist", () => {
    const storage = createMockStorage();
    strict_1.default.deepEqual((0, gps_storage_1.getGPSObservations)(storage), []);
});
(0, node_test_1.default)("saves and retrieves a GPS observation", () => {
    const storage = createMockStorage();
    const observation = createObservation("gps-001");
    (0, gps_storage_1.saveGPSObservation)(observation, storage);
    strict_1.default.deepEqual((0, gps_storage_1.getGPSObservations)(storage), [observation]);
});
(0, node_test_1.default)("rejects duplicate observation IDs", () => {
    const storage = createMockStorage();
    const observation = createObservation("gps-001");
    (0, gps_storage_1.saveGPSObservation)(observation, storage);
    strict_1.default.throws(() => (0, gps_storage_1.saveGPSObservation)(observation, storage), /already exists/);
});
(0, node_test_1.default)("rejects invalid GPS observations", () => {
    const storage = createMockStorage();
    const invalid = {
        ...createObservation("gps-invalid"),
        latitude: 100
    };
    strict_1.default.throws(() => (0, gps_storage_1.saveGPSObservation)(invalid, storage), /Cannot save invalid GPS observation/);
});
(0, node_test_1.default)("deletes an observation by ID", () => {
    const storage = createMockStorage();
    (0, gps_storage_1.saveGPSObservation)(createObservation("gps-001"), storage);
    (0, gps_storage_1.saveGPSObservation)(createObservation("gps-002"), storage);
    const remaining = (0, gps_storage_1.deleteGPSObservation)("gps-001", storage);
    strict_1.default.equal(remaining.length, 1);
    strict_1.default.equal(remaining[0].id, "gps-002");
});
(0, node_test_1.default)("clears all GPS observations", () => {
    const storage = createMockStorage();
    (0, gps_storage_1.saveGPSObservation)(createObservation("gps-001"), storage);
    (0, gps_storage_1.saveGPSObservation)(createObservation("gps-002"), storage);
    (0, gps_storage_1.clearGPSObservations)(storage);
    strict_1.default.deepEqual((0, gps_storage_1.getGPSObservations)(storage), []);
});
(0, node_test_1.default)("rejects corrupted GPS storage JSON", () => {
    const storage = createMockStorage();
    storage.setItem("atlas-gps-observations", "{invalid-json");
    strict_1.default.throws(() => (0, gps_storage_1.getGPSObservations)(storage), /invalid JSON/);
});
