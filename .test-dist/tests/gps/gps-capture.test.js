"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const node_test_1 = __importDefault(require("node:test"));
const strict_1 = __importDefault(require("node:assert/strict"));
const gps_capture_1 = require("../../engine/gps/gps-capture");
const options = {
    enableHighAccuracy: true,
    timeout: 15000,
    maximumAge: 0
};
function createMockPosition() {
    return {
        coords: {
            latitude: 17.385,
            longitude: 78.4867,
            accuracy: 8,
            altitude: 540,
            altitudeAccuracy: 5,
            heading: 90,
            speed: 2.5,
            toJSON: () => ({})
        },
        timestamp: 1797500000000,
        toJSON: () => ({})
    };
}
function createMockGeolocation(callback) {
    return {
        getCurrentPosition: callback,
        watchPosition: () => 1,
        clearWatch: () => { }
    };
}
(0, node_test_1.default)("captures a valid GPS observation", async () => {
    const mockGPS = createMockGeolocation((success) => {
        success(createMockPosition());
    });
    const result = await (0, gps_capture_1.captureCurrentGPSPosition)(options, mockGPS);
    strict_1.default.equal(result.latitude, 17.385);
    strict_1.default.equal(result.longitude, 78.4867);
    strict_1.default.equal(result.accuracy, 8);
    strict_1.default.equal(result.source, "browser-geolocation");
    strict_1.default.ok(result.id.length > 0);
    strict_1.default.ok(result.capturedAt > 0);
});
(0, node_test_1.default)("captures unavailable optional measurements as null", async () => {
    const position = createMockPosition();
    const mockPosition = {
        ...position,
        coords: {
            ...position.coords,
            altitude: null,
            altitudeAccuracy: null,
            heading: null,
            speed: null
        }
    };
    const mockGPS = createMockGeolocation((success) => {
        success(mockPosition);
    });
    const result = await (0, gps_capture_1.captureCurrentGPSPosition)(options, mockGPS);
    strict_1.default.equal(result.altitude, null);
    strict_1.default.equal(result.heading, null);
    strict_1.default.equal(result.speed, null);
});
(0, node_test_1.default)("reports denied location permission", async () => {
    const mockGPS = createMockGeolocation((success, error) => {
        error?.({
            code: 1,
            message: "Permission denied",
            PERMISSION_DENIED: 1,
            POSITION_UNAVAILABLE: 2,
            TIMEOUT: 3
        });
    });
    await strict_1.default.rejects((0, gps_capture_1.captureCurrentGPSPosition)(options, mockGPS), (error) => error instanceof gps_capture_1.GPSCaptureError &&
        error.message === "Location permission was denied.");
});
(0, node_test_1.default)("rejects invalid GPS coordinates", async () => {
    const position = createMockPosition();
    const invalidPosition = {
        ...position,
        coords: {
            ...position.coords,
            latitude: 95
        }
    };
    const mockGPS = createMockGeolocation((success) => {
        success(invalidPosition);
    });
    await strict_1.default.rejects((0, gps_capture_1.captureCurrentGPSPosition)(options, mockGPS), /Invalid GPS observation/);
});
