"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const node_test_1 = __importDefault(require("node:test"));
const strict_1 = __importDefault(require("node:assert/strict"));
const gps_quality_1 = require("../../engine/gps/gps-quality");
function createObservation(id, latitude, longitude, accuracy) {
    return {
        id,
        latitude,
        longitude,
        accuracy,
        altitude: null,
        altitudeAccuracy: null,
        heading: null,
        speed: null,
        timestamp: 1797500000000,
        capturedAt: 1797500000100,
        source: "browser-geolocation"
    };
}
(0, node_test_1.default)("classifies high GPS accuracy", () => {
    strict_1.default.equal((0, gps_quality_1.classifyGPSAccuracy)(5), "high");
    strict_1.default.equal((0, gps_quality_1.classifyGPSAccuracy)(10), "high");
});
(0, node_test_1.default)("classifies medium GPS accuracy", () => {
    strict_1.default.equal((0, gps_quality_1.classifyGPSAccuracy)(15), "medium");
    strict_1.default.equal((0, gps_quality_1.classifyGPSAccuracy)(30), "medium");
});
(0, node_test_1.default)("classifies low GPS accuracy", () => {
    strict_1.default.equal((0, gps_quality_1.classifyGPSAccuracy)(50), "low");
    strict_1.default.equal((0, gps_quality_1.classifyGPSAccuracy)(127), "low");
});
(0, node_test_1.default)("rejects invalid accuracy values", () => {
    strict_1.default.throws(() => (0, gps_quality_1.classifyGPSAccuracy)(-1));
    strict_1.default.throws(() => (0, gps_quality_1.classifyGPSAccuracy)(Number.NaN));
});
(0, node_test_1.default)("evaluates road survey suitability", () => {
    const observation = createObservation("gps-001", 17.385, 78.4867, 8);
    const result = (0, gps_quality_1.evaluateGPSQuality)(observation, 15);
    strict_1.default.equal(result.quality, "high");
    strict_1.default.equal(result.suitableForRoadSurvey, true);
});
(0, node_test_1.default)("rejects low-quality observations for road survey", () => {
    const observation = createObservation("gps-002", 17.385, 78.4867, 95);
    const result = (0, gps_quality_1.evaluateGPSQuality)(observation, 15);
    strict_1.default.equal(result.quality, "low");
    strict_1.default.equal(result.suitableForRoadSurvey, false);
});
(0, node_test_1.default)("detects repeated coordinates within minimum distance", () => {
    const first = createObservation("gps-001", 17.385, 78.4867, 5);
    const second = createObservation("gps-002", 17.385, 78.4867, 5);
    strict_1.default.equal((0, gps_quality_1.isDuplicateGPSObservation)(first, second, 1), true);
});
(0, node_test_1.default)("keeps observations separated by sufficient distance", () => {
    const first = createObservation("gps-001", 17.385, 78.4867, 5);
    const second = createObservation("gps-002", 17.386, 78.4867, 5);
    strict_1.default.equal((0, gps_quality_1.isDuplicateGPSObservation)(first, second, 1), false);
});
(0, node_test_1.default)("filters inaccurate and repeated observations", () => {
    const observations = [
        createObservation("gps-001", 17.385, 78.4867, 5),
        createObservation("gps-002", 17.385, 78.4867, 5),
        createObservation("gps-003", 17.386, 78.4867, 8),
        createObservation("gps-004", 17.387, 78.4867, 95)
    ];
    const result = (0, gps_quality_1.filterGPSObservations)(observations, {
        maximumAccuracy: 15,
        minimumDistance: 1
    });
    strict_1.default.equal(result.length, 2);
    strict_1.default.equal(result[0].id, "gps-001");
    strict_1.default.equal(result[1].id, "gps-003");
});
(0, node_test_1.default)("rejects invalid filter settings", () => {
    strict_1.default.throws(() => (0, gps_quality_1.filterGPSObservations)([], {
        maximumAccuracy: -1,
        minimumDistance: 1
    }));
    strict_1.default.throws(() => (0, gps_quality_1.filterGPSObservations)([], {
        maximumAccuracy: 15,
        minimumDistance: -1
    }));
});
