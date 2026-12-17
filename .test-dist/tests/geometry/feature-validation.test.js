"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const node_test_1 = __importDefault(require("node:test"));
const strict_1 = __importDefault(require("node:assert/strict"));
const feature_validation_1 = require("../../engine/geometry/feature-validation");
const roadLayer = {
    id: "roads",
    name: "Roads",
    type: "roads",
    visible: true,
    order: 1
};
const buildingLayer = {
    id: "buildings",
    name: "Buildings",
    type: "buildings",
    visible: true,
    order: 2
};
function createFeature(geometry, layerId = "roads") {
    return {
        id: "feature-1",
        name: "Test Feature",
        layerId,
        geometry,
        properties: {}
    };
}
(0, node_test_1.default)("accepts a valid geographic point", () => {
    const errors = (0, feature_validation_1.validateGeometry)({
        type: "Point",
        coordinates: {
            latitude: 17.385,
            longitude: 78.4867
        }
    });
    strict_1.default.deepEqual(errors, []);
});
(0, node_test_1.default)("rejects invalid point coordinates", () => {
    const errors = (0, feature_validation_1.validateGeometry)({
        type: "Point",
        coordinates: {
            latitude: 100,
            longitude: 78
        }
    });
    strict_1.default.ok(errors.length > 0);
});
(0, node_test_1.default)("accepts a valid road LineString", () => {
    const errors = (0, feature_validation_1.validateGeometry)({
        type: "LineString",
        coordinates: [
            { latitude: 17.385, longitude: 78.486 },
            { latitude: 17.386, longitude: 78.487 }
        ]
    });
    strict_1.default.deepEqual(errors, []);
});
(0, node_test_1.default)("rejects a LineString with fewer than two coordinates", () => {
    const errors = (0, feature_validation_1.validateGeometry)({
        type: "LineString",
        coordinates: [
            { latitude: 17.385, longitude: 78.486 }
        ]
    });
    strict_1.default.ok(errors.length > 0);
});
(0, node_test_1.default)("accepts a closed building polygon", () => {
    const errors = (0, feature_validation_1.validateGeometry)({
        type: "Polygon",
        coordinates: [[
                { latitude: 17.385, longitude: 78.486 },
                { latitude: 17.385, longitude: 78.487 },
                { latitude: 17.386, longitude: 78.487 },
                { latitude: 17.386, longitude: 78.486 },
                { latitude: 17.385, longitude: 78.486 }
            ]]
    });
    strict_1.default.deepEqual(errors, []);
});
(0, node_test_1.default)("rejects an open building polygon", () => {
    const errors = (0, feature_validation_1.validateGeometry)({
        type: "Polygon",
        coordinates: [[
                { latitude: 17.385, longitude: 78.486 },
                { latitude: 17.385, longitude: 78.487 },
                { latitude: 17.386, longitude: 78.487 }
            ]]
    });
    strict_1.default.ok(errors.length > 0);
});
(0, node_test_1.default)("rejects a feature referencing an unknown layer", () => {
    const errors = (0, feature_validation_1.validateFeature)(createFeature({
        type: "Point",
        coordinates: { latitude: 17.385, longitude: 78.486 }
    }, "unknown"), [roadLayer]);
    strict_1.default.ok(errors.includes("Feature references an unknown layer."));
});
(0, node_test_1.default)("accepts a valid feature collection", () => {
    const errors = (0, feature_validation_1.validateFeatureCollection)({
        version: 1,
        name: "Atlas Test Dataset",
        layers: [roadLayer, buildingLayer],
        features: [
            createFeature({
                type: "LineString",
                coordinates: [
                    { latitude: 17.385, longitude: 78.486 },
                    { latitude: 17.386, longitude: 78.487 }
                ]
            })
        ]
    });
    strict_1.default.deepEqual(errors, []);
});
(0, node_test_1.default)("rejects duplicate feature IDs", () => {
    const feature = createFeature({
        type: "Point",
        coordinates: { latitude: 17.385, longitude: 78.486 }
    });
    const errors = (0, feature_validation_1.validateFeatureCollection)({
        version: 1,
        name: "Atlas Test Dataset",
        layers: [roadLayer],
        features: [feature, { ...feature }]
    });
    strict_1.default.ok(errors.some(error => error.includes("Duplicate feature ID")));
});
(0, node_test_1.default)("rejects unsupported collection version", () => {
    const errors = (0, feature_validation_1.validateFeatureCollection)({
        version: 2,
        name: "Atlas Test Dataset",
        layers: [],
        features: []
    });
    strict_1.default.ok(errors.includes("Unsupported feature collection version."));
});
(0, node_test_1.default)("rejects an empty polygon ring", () => {
    const errors = (0, feature_validation_1.validateGeometry)({
        type: "Polygon",
        coordinates: [[]]
    });
    strict_1.default.ok(errors.length > 0);
});
(0, node_test_1.default)("rejects invalid coordinates inside a polygon", () => {
    const errors = (0, feature_validation_1.validateGeometry)({
        type: "Polygon",
        coordinates: [[
                { latitude: 17.385, longitude: 78.486 },
                { latitude: 17.385, longitude: 78.487 },
                { latitude: 100, longitude: 78.487 },
                { latitude: 17.385, longitude: 78.486 }
            ]]
    });
    strict_1.default.ok(errors.some(error => error.includes("Invalid Polygon coordinate.")));
});
(0, node_test_1.default)("rejects duplicate layer IDs", () => {
    const errors = (0, feature_validation_1.validateFeatureCollection)({
        version: 1,
        name: "Atlas Test Dataset",
        layers: [roadLayer, { ...roadLayer }],
        features: []
    });
    strict_1.default.ok(errors.some(error => error.includes("Duplicate layer ID")));
});
(0, node_test_1.default)("rejects empty feature IDs and names", () => {
    const errors = (0, feature_validation_1.validateFeature)({
        id: "",
        name: "",
        layerId: "roads",
        geometry: {
            type: "Point",
            coordinates: { latitude: 17.385, longitude: 78.486 }
        },
        properties: {}
    }, [roadLayer]);
    strict_1.default.ok(errors.includes("Feature ID is required."));
    strict_1.default.ok(errors.includes("Feature name is required."));
});
(0, node_test_1.default)("rejects an empty collection name", () => {
    const errors = (0, feature_validation_1.validateFeatureCollection)({
        version: 1,
        name: "",
        layers: [],
        features: []
    });
    strict_1.default.ok(errors.includes("Feature collection name is required."));
});
