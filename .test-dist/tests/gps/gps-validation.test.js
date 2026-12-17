"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const node_test_1 = __importDefault(require("node:test"));
const strict_1 = __importDefault(require("node:assert/strict"));
const gps_validation_1 = require("../../engine/gps/gps-validation");
const validObservation = {
    id: "gps-001",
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
(0, node_test_1.default)("accepts a valid GPS observation", () => {
    const result = (0, gps_validation_1.validateGPSObservation)(validObservation);
    strict_1.default.equal(result.valid, true);
    strict_1.default.deepEqual(result.errors, []);
});
(0, node_test_1.default)("rejects latitude outside valid range", () => {
    const result = (0, gps_validation_1.validateGPSObservation)({
        ...validObservation,
        latitude: 95
    });
    strict_1.default.equal(result.valid, false);
    strict_1.default.ok(result.errors.some(error => error.includes("Latitude")));
});
(0, node_test_1.default)("rejects longitude outside valid range", () => {
    const result = (0, gps_validation_1.validateGPSObservation)({
        ...validObservation,
        longitude: 200
    });
    strict_1.default.equal(result.valid, false);
    strict_1.default.ok(result.errors.some(error => error.includes("Longitude")));
});
(0, node_test_1.default)("rejects negative GPS accuracy", () => {
    const result = (0, gps_validation_1.validateGPSObservation)({
        ...validObservation,
        accuracy: -5
    });
    strict_1.default.equal(result.valid, false);
});
(0, node_test_1.default)("accepts null optional measurements", () => {
    const result = (0, gps_validation_1.validateGPSObservation)({
        ...validObservation,
        altitude: null,
        altitudeAccuracy: null,
        heading: null,
        speed: null
    });
    strict_1.default.equal(result.valid, true);
});
(0, node_test_1.default)("rejects invalid heading", () => {
    const result = (0, gps_validation_1.validateGPSObservation)({
        ...validObservation,
        heading: 360
    });
    strict_1.default.equal(result.valid, false);
});
(0, node_test_1.default)("rejects negative speed", () => {
    const result = (0, gps_validation_1.validateGPSObservation)({
        ...validObservation,
        speed: -1
    });
    strict_1.default.equal(result.valid, false);
});
