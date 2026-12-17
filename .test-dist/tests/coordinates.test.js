"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const node_test_1 = __importDefault(require("node:test"));
const strict_1 = __importDefault(require("node:assert/strict"));
const coordinates_1 = require("../engine/coordinates");
(0, node_test_1.default)("geographic coordinates convert to world coordinates", () => {
    const result = (0, coordinates_1.geographicToWorld)({
        latitude: 0,
        longitude: 0
    });
    strict_1.default.ok(Math.abs(result.x - 0.5) < 0.000001);
    strict_1.default.ok(Math.abs(result.y - 0.5) < 0.000001);
});
(0, node_test_1.default)("world coordinates convert back to geographic coordinates", () => {
    const original = {
        latitude: 17.385,
        longitude: 78.4867
    };
    const world = (0, coordinates_1.geographicToWorld)(original);
    const result = (0, coordinates_1.worldToGeographic)(world);
    strict_1.default.ok(Math.abs(result.latitude - original.latitude) < 0.000001);
    strict_1.default.ok(Math.abs(result.longitude - original.longitude) < 0.000001);
});
(0, node_test_1.default)("Haversine calculates geographic distance", () => {
    const distance = (0, coordinates_1.haversineDistance)({ latitude: 0, longitude: 0 }, { latitude: 0, longitude: 1 });
    strict_1.default.ok(distance > 111000);
    strict_1.default.ok(distance < 112000);
});
(0, node_test_1.default)("invalid geographic coordinates are rejected", () => {
    strict_1.default.throws(() => (0, coordinates_1.geographicToWorld)({
        latitude: 100,
        longitude: 0
    }));
});
