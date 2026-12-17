
import type { Viewport } from "../viewport";

import {
  geographicToScreen
} from "../viewport";

import type {
  MapDataset
} from "../geometry/geometry";

export function renderAtlas(
  canvas: HTMLCanvasElement,
  viewport: Viewport,
  dataset: MapDataset
) {
  const context = canvas.getContext("2d");

  if (!context) {
    throw new Error("Canvas is not supported");
  }

  const dpr = window.devicePixelRatio || 1;

  context.setTransform(dpr, 0, 0, dpr, 0, 0);

  context.clearRect(
    0,
    0,
    viewport.width,
    viewport.height
  );

  // Background
  context.fillStyle = "#f4f5f1";

  context.fillRect(
    0,
    0,
    viewport.width,
    viewport.height
  );

  // Coordinate grid
  context.strokeStyle = "#dce1dc";
  context.lineWidth = 1;

  const gridSize = 64;

  for (
    let x = 0;
    x < viewport.width;
    x += gridSize
  ) {
    context.beginPath();
    context.moveTo(x, 0);
    context.lineTo(x, viewport.height);
    context.stroke();
  }

  for (
    let y = 0;
    y < viewport.height;
    y += gridSize
  ) {
    context.beginPath();
    context.moveTo(0, y);
    context.lineTo(viewport.width, y);
    context.stroke();
  }

  // Draw roads
  for (const road of dataset.roads) {
    if (road.coordinates.length < 2) continue;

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

    context.strokeStyle = "#ffffff";
    context.lineWidth = 5;
    context.lineCap = "round";
    context.lineJoin = "round";
    context.stroke();

    context.strokeStyle = "#64748b";
    context.lineWidth = 2;
    context.stroke();
  }

  // Draw points
  for (const point of dataset.points) {
    const screen = geographicToScreen(
      point.coordinate,
      viewport
    );

    context.beginPath();
    context.arc(screen.x, screen.y, 5, 0, Math.PI * 2);

    context.fillStyle = "#dc493d";
    context.fill();

    context.strokeStyle = "#ffffff";
    context.lineWidth = 2;
    context.stroke();

    context.fillStyle = "#202b35";
    context.font = "12px Arial";
    context.fillText(
      point.name,
      screen.x + 9,
      screen.y - 9
    );
  }
}
