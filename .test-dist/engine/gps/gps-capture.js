"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.GPSCaptureError = void 0;
exports.captureCurrentGPSPosition = captureCurrentGPSPosition;
const gps_types_1 = require("./gps-types");
const gps_validation_1 = require("./gps-validation");
class GPSCaptureError extends Error {
    constructor(message) {
        super(message);
        this.name = "GPSCaptureError";
    }
}
exports.GPSCaptureError = GPSCaptureError;
function createObservationId() {
    if (typeof globalThis.crypto !== "undefined" &&
        typeof globalThis.crypto.randomUUID === "function") {
        return globalThis.crypto.randomUUID();
    }
    return `gps-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}
function mapPositionToObservation(position) {
    const observation = {
        id: createObservationId(),
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        accuracy: position.coords.accuracy,
        altitude: position.coords.altitude,
        altitudeAccuracy: position.coords.altitudeAccuracy,
        heading: position.coords.heading,
        speed: position.coords.speed,
        timestamp: position.timestamp,
        capturedAt: Date.now(),
        source: "browser-geolocation"
    };
    const validation = (0, gps_validation_1.validateGPSObservation)(observation);
    if (!validation.valid) {
        throw new GPSCaptureError(`Invalid GPS observation: ${validation.errors.join(" ")}`);
    }
    return observation;
}
function captureCurrentGPSPosition(options = gps_types_1.DEFAULT_GPS_OPTIONS, geolocation) {
    const gps = geolocation ??
        (typeof navigator !== "undefined"
            ? navigator.geolocation
            : undefined);
    if (!gps) {
        return Promise.reject(new GPSCaptureError("Browser geolocation is not available."));
    }
    return new Promise((resolve, reject) => {
        gps.getCurrentPosition((position) => {
            try {
                resolve(mapPositionToObservation(position));
            }
            catch (error) {
                reject(error instanceof Error
                    ? error
                    : new GPSCaptureError("Unable to process GPS position."));
            }
        }, (error) => {
            let message = "Unable to retrieve GPS position.";
            switch (error.code) {
                case 1:
                    message = "Location permission was denied.";
                    break;
                case 2:
                    message = "GPS position is unavailable.";
                    break;
                case 3:
                    message = "GPS request timed out.";
                    break;
            }
            reject(new GPSCaptureError(message));
        }, {
            enableHighAccuracy: options.enableHighAccuracy,
            timeout: options.timeout,
            maximumAge: options.maximumAge
        });
    });
}
