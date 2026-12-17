"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DEFAULT_GPS_FILTER_OPTIONS = void 0;
exports.classifyGPSAccuracy = classifyGPSAccuracy;
exports.evaluateGPSQuality = evaluateGPSQuality;
exports.isDuplicateGPSObservation = isDuplicateGPSObservation;
exports.filterGPSObservations = filterGPSObservations;
const coordinates_1 = require("../coordinates");
exports.DEFAULT_GPS_FILTER_OPTIONS = {
    maximumAccuracy: 15,
    minimumDistance: 1
};
function classifyGPSAccuracy(accuracy) {
    if (!Number.isFinite(accuracy) || accuracy < 0) {
        throw new Error("GPS accuracy must be a non-negative finite number.");
    }
    if (accuracy <= 10)
        return "high";
    if (accuracy <= 30)
        return "medium";
    return "low";
}
function evaluateGPSQuality(observation, maximumAccuracy = exports.DEFAULT_GPS_FILTER_OPTIONS.maximumAccuracy) {
    if (!Number.isFinite(maximumAccuracy) || maximumAccuracy < 0) {
        throw new Error("Maximum accuracy must be a non-negative finite number.");
    }
    const quality = classifyGPSAccuracy(observation.accuracy);
    const suitableForRoadSurvey = observation.accuracy <= maximumAccuracy;
    let reason = "GPS accuracy meets the configured survey threshold.";
    if (!suitableForRoadSurvey) {
        reason = `Accuracy is ${observation.accuracy} metres; maximum allowed is ${maximumAccuracy} metres.`;
    }
    return {
        quality,
        accuracy: observation.accuracy,
        suitableForRoadSurvey,
        reason
    };
}
function isDuplicateGPSObservation(current, previous, minimumDistance = exports.DEFAULT_GPS_FILTER_OPTIONS.minimumDistance) {
    if (!Number.isFinite(minimumDistance) || minimumDistance < 0) {
        throw new Error("Minimum distance must be a non-negative finite number.");
    }
    const distance = (0, coordinates_1.haversineDistance)({
        latitude: current.latitude,
        longitude: current.longitude
    }, {
        latitude: previous.latitude,
        longitude: previous.longitude
    });
    return distance < minimumDistance;
}
function filterGPSObservations(observations, options = exports.DEFAULT_GPS_FILTER_OPTIONS) {
    if (!Number.isFinite(options.maximumAccuracy) ||
        options.maximumAccuracy < 0) {
        throw new Error("Maximum accuracy must be a non-negative finite number.");
    }
    if (!Number.isFinite(options.minimumDistance) ||
        options.minimumDistance < 0) {
        throw new Error("Minimum distance must be a non-negative finite number.");
    }
    const accepted = [];
    for (const observation of observations) {
        if (observation.accuracy > options.maximumAccuracy) {
            continue;
        }
        const previous = accepted[accepted.length - 1];
        if (previous &&
            isDuplicateGPSObservation(observation, previous, options.minimumDistance)) {
            continue;
        }
        accepted.push(observation);
    }
    return accepted;
}
