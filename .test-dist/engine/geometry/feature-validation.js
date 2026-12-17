"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.validateGeometry = validateGeometry;
exports.validateFeature = validateFeature;
exports.validateFeatureCollection = validateFeatureCollection;
function isValidCoordinate(latitude, longitude) {
    return (Number.isFinite(latitude) &&
        Number.isFinite(longitude) &&
        latitude >= -90 &&
        latitude <= 90 &&
        longitude >= -180 &&
        longitude <= 180);
}
function isClosedRing(coordinates) {
    if (coordinates.length < 4)
        return false;
    const first = coordinates[0];
    const last = coordinates[coordinates.length - 1];
    return (first.latitude === last.latitude &&
        first.longitude === last.longitude);
}
function validateGeometry(geometry) {
    const errors = [];
    if (geometry.type === "Point") {
        const coordinate = geometry.coordinates;
        if (!isValidCoordinate(coordinate.latitude, coordinate.longitude)) {
            errors.push("Invalid point coordinates.");
        }
    }
    if (geometry.type === "LineString") {
        if (geometry.coordinates.length < 2) {
            errors.push("A LineString needs at least two coordinates.");
        }
        for (const coordinate of geometry.coordinates) {
            if (!isValidCoordinate(coordinate.latitude, coordinate.longitude)) {
                errors.push("Invalid LineString coordinate.");
                break;
            }
        }
    }
    if (geometry.type === "Polygon") {
        if (geometry.coordinates.length === 0) {
            errors.push("A Polygon needs at least one ring.");
        }
        for (const ring of geometry.coordinates) {
            if (!isClosedRing(ring)) {
                errors.push("Polygon rings must be closed and contain at least four coordinates.");
            }
            for (const coordinate of ring) {
                if (!isValidCoordinate(coordinate.latitude, coordinate.longitude)) {
                    errors.push("Invalid Polygon coordinate.");
                    break;
                }
            }
        }
    }
    return errors;
}
function validateFeature(feature, layers) {
    const errors = [];
    if (!feature.id.trim()) {
        errors.push("Feature ID is required.");
    }
    if (!feature.name.trim()) {
        errors.push("Feature name is required.");
    }
    if (!layers.some(layer => layer.id === feature.layerId)) {
        errors.push("Feature references an unknown layer.");
    }
    errors.push(...validateGeometry(feature.geometry));
    return errors;
}
function validateFeatureCollection(collection) {
    const errors = [];
    if (collection.version !== 1) {
        errors.push("Unsupported feature collection version.");
    }
    if (!collection.name.trim()) {
        errors.push("Feature collection name is required.");
    }
    const layerIds = new Set();
    for (const layer of collection.layers) {
        if (!layer.id.trim() || !layer.name.trim()) {
            errors.push("Every layer needs an ID and name.");
        }
        if (layerIds.has(layer.id)) {
            errors.push(`Duplicate layer ID: ${layer.id}`);
        }
        layerIds.add(layer.id);
    }
    const featureIds = new Set();
    for (const feature of collection.features) {
        if (featureIds.has(feature.id)) {
            errors.push(`Duplicate feature ID: ${feature.id}`);
        }
        featureIds.add(feature.id);
        errors.push(...validateFeature(feature, collection.layers));
    }
    return errors;
}
