"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.validateGPSObservation = validateGPSObservation;
function validateGPSObservation(observation) {
    const errors = [];
    // Identifier
    if (typeof observation.id !== "string" || !observation.id.trim()) {
        errors.push("Observation ID is required.");
    }
    // Geographic coordinates
    if (!Number.isFinite(observation.latitude) ||
        observation.latitude < -90 ||
        observation.latitude > 90) {
        errors.push("Latitude must be between -90 and 90.");
    }
    if (!Number.isFinite(observation.longitude) ||
        observation.longitude < -180 ||
        observation.longitude > 180) {
        errors.push("Longitude must be between -180 and 180.");
    }
    // GPS accuracy
    if (!Number.isFinite(observation.accuracy) ||
        observation.accuracy < 0) {
        errors.push("Accuracy must be a non-negative number.");
    }
    // Optional measurements
    if (observation.altitude !== null &&
        !Number.isFinite(observation.altitude)) {
        errors.push("Altitude must be a finite number or null.");
    }
    if (observation.altitudeAccuracy !== null &&
        (!Number.isFinite(observation.altitudeAccuracy) ||
            observation.altitudeAccuracy < 0)) {
        errors.push("Altitude accuracy must be non-negative or null.");
    }
    if (observation.heading !== null &&
        (!Number.isFinite(observation.heading) ||
            observation.heading < 0 ||
            observation.heading >= 360)) {
        errors.push("Heading must be between 0 and less than 360.");
    }
    if (observation.speed !== null &&
        (!Number.isFinite(observation.speed) || observation.speed < 0)) {
        errors.push("Speed must be non-negative or null.");
    }
    // Timestamps use milliseconds since Unix epoch
    if (!Number.isFinite(observation.timestamp) ||
        observation.timestamp <= 0) {
        errors.push("GPS timestamp must be a positive number.");
    }
    if (!Number.isFinite(observation.capturedAt) ||
        observation.capturedAt <= 0) {
        errors.push("Capture timestamp must be a positive number.");
    }
    // Source
    if (observation.source !== "browser-geolocation") {
        errors.push("Unsupported GPS observation source.");
    }
    return {
        valid: errors.length === 0,
        errors
    };
}
