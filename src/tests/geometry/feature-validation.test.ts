
import test from "node:test";
import assert from "node:assert/strict";

import type {
  AtlasFeature,
  AtlasLayer
} from "../../engine/geometry/feature";

import {
  validateGeometry,
  validateFeature,
  validateFeatureCollection
} from "../../engine/geometry/feature-validation";

const roadLayer: AtlasLayer = {
  id: "roads",
  name: "Roads",
  type: "roads",
  visible: true,
  order: 1
};

const buildingLayer: AtlasLayer = {
  id: "buildings",
  name: "Buildings",
  type: "buildings",
  visible: true,
  order: 2
};

function createFeature(
  geometry: AtlasFeature["geometry"],
  layerId = "roads"
): AtlasFeature {
  return {
    id: "feature-1",
    name: "Test Feature",
    layerId,
    geometry,
    properties: {}
  };
}

test("accepts a valid geographic point", () => {
  const errors = validateGeometry({
    type: "Point",
    coordinates: {
      latitude: 17.385,
      longitude: 78.4867
    }
  });

  assert.deepEqual(errors, []);
});

test("rejects invalid point coordinates", () => {
  const errors = validateGeometry({
    type: "Point",
    coordinates: {
      latitude: 100,
      longitude: 78
    }
  });

  assert.ok(errors.length > 0);
});

test("accepts a valid road LineString", () => {
  const errors = validateGeometry({
    type: "LineString",
    coordinates: [
      { latitude: 17.385, longitude: 78.486 },
      { latitude: 17.386, longitude: 78.487 }
    ]
  });

  assert.deepEqual(errors, []);
});

test("rejects a LineString with fewer than two coordinates", () => {
  const errors = validateGeometry({
    type: "LineString",
    coordinates: [
      { latitude: 17.385, longitude: 78.486 }
    ]
  });

  assert.ok(errors.length > 0);
});

test("accepts a closed building polygon", () => {
  const errors = validateGeometry({
    type: "Polygon",
    coordinates: [[
      { latitude: 17.385, longitude: 78.486 },
      { latitude: 17.385, longitude: 78.487 },
      { latitude: 17.386, longitude: 78.487 },
      { latitude: 17.386, longitude: 78.486 },
      { latitude: 17.385, longitude: 78.486 }
    ]]
  });

  assert.deepEqual(errors, []);
});

test("rejects an open building polygon", () => {
  const errors = validateGeometry({
    type: "Polygon",
    coordinates: [[
      { latitude: 17.385, longitude: 78.486 },
      { latitude: 17.385, longitude: 78.487 },
      { latitude: 17.386, longitude: 78.487 }
    ]]
  });

  assert.ok(errors.length > 0);
});

test("rejects a feature referencing an unknown layer", () => {
  const errors = validateFeature(
    createFeature({
      type: "Point",
      coordinates: { latitude: 17.385, longitude: 78.486 }
    }, "unknown"),
    [roadLayer]
  );

  assert.ok(errors.includes("Feature references an unknown layer."));
});

test("accepts a valid feature collection", () => {
  const errors = validateFeatureCollection({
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

  assert.deepEqual(errors, []);
});

test("rejects duplicate feature IDs", () => {
  const feature = createFeature({
    type: "Point",
    coordinates: { latitude: 17.385, longitude: 78.486 }
  });

  const errors = validateFeatureCollection({
    version: 1,
    name: "Atlas Test Dataset",
    layers: [roadLayer],
    features: [feature, { ...feature }]
  });

  assert.ok(errors.some(error => error.includes("Duplicate feature ID")));
});

test("rejects unsupported collection version", () => {
  const errors = validateFeatureCollection({
    version: 2 as 1,
    name: "Atlas Test Dataset",
    layers: [],
    features: []
  });

  assert.ok(errors.includes("Unsupported feature collection version."));
});


test("rejects an empty polygon ring", () => {
  const errors = validateGeometry({
    type: "Polygon",
    coordinates: [[]]
  });

  assert.ok(errors.length > 0);
});

test("rejects invalid coordinates inside a polygon", () => {
  const errors = validateGeometry({
    type: "Polygon",
    coordinates: [[
      { latitude: 17.385, longitude: 78.486 },
      { latitude: 17.385, longitude: 78.487 },
      { latitude: 100, longitude: 78.487 },
      { latitude: 17.385, longitude: 78.486 }
    ]]
  });

  assert.ok(errors.some(error =>
    error.includes("Invalid Polygon coordinate.")
  ));
});

test("rejects duplicate layer IDs", () => {
  const errors = validateFeatureCollection({
    version: 1,
    name: "Atlas Test Dataset",
    layers: [roadLayer, { ...roadLayer }],
    features: []
  });

  assert.ok(errors.some(error =>
    error.includes("Duplicate layer ID")
  ));
});

test("rejects empty feature IDs and names", () => {
  const errors = validateFeature(
    {
      id: "",
      name: "",
      layerId: "roads",
      geometry: {
        type: "Point",
        coordinates: { latitude: 17.385, longitude: 78.486 }
      },
      properties: {}
    },
    [roadLayer]
  );

  assert.ok(errors.includes("Feature ID is required."));
  assert.ok(errors.includes("Feature name is required."));
});

test("rejects an empty collection name", () => {
  const errors = validateFeatureCollection({
    version: 1,
    name: "",
    layers: [],
    features: []
  });

  assert.ok(errors.includes("Feature collection name is required."));
});
