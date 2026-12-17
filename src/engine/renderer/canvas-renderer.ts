
import type { Viewport } from "../viewport";

import {
  geographicToScreen
} from "../viewport";

import {
  renderGeographicGrid
} from "./geographic-grid";

import type {
  MapDataset
} from "../geometry/geometry";

import type { AtlasFeatureCollection } from "../geometry/feature";

import {
  renderGeographicFeatures
} from "./feature-renderer";

export function renderAtlas(
  canvas: HTMLCanvasElement,
  viewport: Viewport,
  dataset: MapDataset,
  featureCollection?: AtlasFeatureCollection
): void {
  const context = canvas.getContext("2d");

  if (!context) {
    throw new Error("Canvas is not supported");
  }

  const dpr = window.devicePixelRatio || 1;

  // Configure high-resolution canvas rendering.
  context.setTransform(dpr, 0, 0, dpr, 0, 0);

  // Clear previous frame.
  context.clearRect(
    0,
    0,
    viewport.width,
    viewport.height
  );

  // 1. Draw background.
  context.fillStyle = "#f4f5f1";

  context.fillRect(
    0,
    0,
    viewport.width,
    viewport.height
  );

  // 2. Draw geographic latitude and longitude grid.
  renderGeographicGrid(context, viewport);

  if (featureCollection) {
    renderGeographicFeatures(
      context,
      viewport,
      featureCollection
    );
  }

  // 3. Draw roads.
  for (const road of dataset.roads) {
    if (road.coordinates.length < 2) {
      continue;
    }

    context.beginPath();

    road.coordinates.forEach((coordinate, index) => {
      const screen = geographicToScreen(
        coordinate,
        viewport
      );

      if (index === 0) {
        context.moveTo(screen.x, screen.y);
      } else {
        context.lineTo(screen.x, screen.y);
      }
    });

    // Road outer casing.
    context.strokeStyle = "#ffffff";
    context.lineWidth = 5;
    context.lineCap = "round";
    context.lineJoin = "round";
    context.stroke();

    // Road inner line.
    context.strokeStyle = "#64748b";
    context.lineWidth = 2;
    context.stroke();
  }

  // 4. Draw geographic points.
  for (const point of dataset.points) {
    const screen = geographicToScreen(
      point.coordinate,
      viewport
    );

    context.beginPath();

    context.arc(
      screen.x,
      screen.y,
      5,
      0,
      Math.PI * 2
    );

    context.fillStyle = "#dc493d";
    context.fill();

    context.strokeStyle = "#ffffff";
    context.lineWidth = 2;
    context.stroke();

    // Point label.
    context.fillStyle = "#202b35";
    context.font = "12px Arial";

    context.fillText(
      point.name,
      screen.x + 9,
      screen.y - 9
    );
  }
}
