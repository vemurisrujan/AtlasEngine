
import type {
  AtlasFeature,
  AtlasFeatureCollection,
  AtlasLayer
} from "../geometry/feature";

import {
  geographicToScreen,
  type Viewport
} from "../viewport";

interface LayerStyle {
  fill: string;
  stroke: string;
  lineWidth: number;
  pointColor: string;
  pointRadius: number;
}

const LAYER_STYLES: Record<AtlasLayer["type"], LayerStyle> = {
  roads: {
    fill: "transparent",
    stroke: "#64748b",
    lineWidth: 4,
    pointColor: "#64748b",
    pointRadius: 3
  },
  buildings: {
    fill: "#d6c3a1",
    stroke: "#8b7355",
    lineWidth: 1.5,
    pointColor: "#8b7355",
    pointRadius: 4
  },
  parks: {
    fill: "#a8d5a2",
    stroke: "#43864b",
    lineWidth: 2,
    pointColor: "#43864b",
    pointRadius: 5
  },
  water: {
    fill: "#91c9e8",
    stroke: "#3689bd",
    lineWidth: 2,
    pointColor: "#3689bd",
    pointRadius: 5
  },
  places: {
    fill: "#f4c95d",
    stroke: "#a87912",
    lineWidth: 2,
    pointColor: "#dc493d",
    pointRadius: 6
  },
  other: {
    fill: "#d1d5db",
    stroke: "#6b7280",
    lineWidth: 1.5,
    pointColor: "#6b7280",
    pointRadius: 4
  }
};

function getLayerStyle(
  feature: AtlasFeature,
  collection: AtlasFeatureCollection
): LayerStyle {
  const layer = collection.layers.find(
    item => item.id === feature.layerId
  );

  return LAYER_STYLES[layer?.type ?? "other"];
}

function renderPoint(
  context: CanvasRenderingContext2D,
  feature: AtlasFeature,
  viewport: Viewport,
  style: LayerStyle
): void {
  if (feature.geometry.type !== "Point") return;

  const screen = geographicToScreen(
    feature.geometry.coordinates,
    viewport
  );

  context.beginPath();
  context.arc(
    screen.x,
    screen.y,
    style.pointRadius,
    0,
    Math.PI * 2
  );

  context.fillStyle = style.pointColor;
  context.fill();

  context.strokeStyle = "#ffffff";
  context.lineWidth = 1.5;
  context.stroke();
}

function renderLineString(
  context: CanvasRenderingContext2D,
  feature: AtlasFeature,
  viewport: Viewport,
  style: LayerStyle
): void {
  if (feature.geometry.type !== "LineString") return;

  const coordinates = feature.geometry.coordinates;

  if (coordinates.length < 2) return;

  context.beginPath();

  coordinates.forEach((coordinate, index) => {
    const screen = geographicToScreen(coordinate, viewport);

    if (index === 0) {
      context.moveTo(screen.x, screen.y);
    } else {
      context.lineTo(screen.x, screen.y);
    }
  });

  context.strokeStyle = style.stroke;
  context.lineWidth = style.lineWidth;
  context.lineCap = "round";
  context.lineJoin = "round";
  context.stroke();
}

function renderPolygon(
  context: CanvasRenderingContext2D,
  feature: AtlasFeature,
  viewport: Viewport,
  style: LayerStyle
): void {
  if (feature.geometry.type !== "Polygon") return;

  context.beginPath();

  for (const ring of feature.geometry.coordinates) {
    ring.forEach((coordinate, index) => {
      const screen = geographicToScreen(coordinate, viewport);

      if (index === 0) {
        context.moveTo(screen.x, screen.y);
      } else {
        context.lineTo(screen.x, screen.y);
      }
    });

    context.closePath();
  }

  context.fillStyle = style.fill;
  context.strokeStyle = style.stroke;
  context.lineWidth = style.lineWidth;

  context.fill("evenodd");
  context.stroke();
}


function getFeatureLabelPosition(
  feature: AtlasFeature,
  viewport: Viewport
): { x: number; y: number } | null {
  const geometry = feature.geometry;

  if (geometry.type === "Point") {
    const screen = geographicToScreen(
      geometry.coordinates,
      viewport
    );

    return { x: screen.x + 9, y: screen.y - 9 };
  }

  if (geometry.type === "LineString") {
    const middleIndex = Math.floor(
      geometry.coordinates.length / 2
    );

    const screen = geographicToScreen(
      geometry.coordinates[middleIndex],
      viewport
    );

    return { x: screen.x, y: screen.y - 8 };
  }

  if (geometry.type === "Polygon") {
    const outerRing = geometry.coordinates[0];

    if (!outerRing || outerRing.length === 0) {
      return null;
    }

    const center = outerRing.reduce(
      (result, coordinate) => ({
        latitude: result.latitude + coordinate.latitude,
        longitude: result.longitude + coordinate.longitude
      }),
      { latitude: 0, longitude: 0 }
    );

    const coordinate = {
      latitude: center.latitude / outerRing.length,
      longitude: center.longitude / outerRing.length
    };

    const screen = geographicToScreen(coordinate, viewport);

    return { x: screen.x, y: screen.y };
  }

  return null;
}

function renderFeatureLabels(
  context: CanvasRenderingContext2D,
  viewport: Viewport,
  features: AtlasFeature[]
): void {
  context.save();

  context.font = "12px Arial";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.lineWidth = 3;
  context.strokeStyle = "rgba(255, 255, 255, 0.9)";
  context.fillStyle = "#263238";

  const occupiedLabels: {
    x: number;
    y: number;
  }[] = [];

  for (const feature of features) {
    if (!feature.name.trim()) continue;

    const position = getFeatureLabelPosition(
      feature,
      viewport
    );

    if (!position) continue;

    const textWidth = context.measureText(feature.name).width;

    const overlaps = occupiedLabels.some(
      label =>
        Math.abs(label.x - position.x) <
        (textWidth + 30) / 2 &&
        Math.abs(label.y - position.y) < 18
    );

    if (overlaps) continue;

    context.strokeText(
      feature.name,
      position.x,
      position.y
    );

    context.fillText(
      feature.name,
      position.x,
      position.y
    );

    occupiedLabels.push(position);
  }

  context.restore();
}



export function renderGeographicFeatures(
  context: CanvasRenderingContext2D,
  viewport: Viewport,
  collection: AtlasFeatureCollection
): void {
  // Sort visible layers from bottom to top.
  const orderedLayers = collection.layers
    .filter(layer => layer.visible)
    .slice()
    .sort((a, b) => a.order - b.order);

  const orderedFeatures: AtlasFeature[] = [];

  // Render each layer in its configured order.
  for (const layer of orderedLayers) {
    const layerFeatures = collection.features.filter(
      feature => feature.layerId === layer.id
    );

    for (const feature of layerFeatures) {
      const style = LAYER_STYLES[layer.type];

      if (feature.geometry.type === "Polygon") {
        renderPolygon(context, feature, viewport, style);
      } else if (feature.geometry.type === "LineString") {
        renderLineString(context, feature, viewport, style);
      } else if (feature.geometry.type === "Point") {
        renderPoint(context, feature, viewport, style);
      }

      orderedFeatures.push(feature);
    }
  }

  // Draw labels after all geographic features.
  renderFeatureLabels(
    context,
    viewport,
    orderedFeatures
  );
}
