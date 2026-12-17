
import {
  MAX_MERCATOR_LATITUDE,
  geographicToWorld,
  worldToGeographic
} from "../coordinates";

import {
  getWorldScale,
  type Viewport
} from "../viewport";

const GRID_COLOR = "#cbd5d1";
const MAJOR_GRID_COLOR = "#94a3a0";
const LABEL_COLOR = "#475569";

const TARGET_GRID_SPACING = 110;
const MAX_GRID_LINES = 500;

function calculateGridInterval(
  pixelsPerDegree: number
): number {
  const rawInterval = TARGET_GRID_SPACING / pixelsPerDegree;

  const exponent = Math.floor(Math.log10(rawInterval));
  const magnitude = Math.pow(10, exponent);
  const fraction = rawInterval / magnitude;

  let niceFraction: number;

  if (fraction <= 1) {
    niceFraction = 1;
  } else if (fraction <= 2) {
    niceFraction = 2;
  } else if (fraction <= 5) {
    niceFraction = 5;
  } else {
    niceFraction = 10;
  }

  return niceFraction * magnitude;
}

function formatLatitude(
  latitude: number,
  interval: number
): string {
  const decimals = Math.min(
    6,
    Math.max(0, -Math.floor(Math.log10(interval)))
  );

  if (Math.abs(latitude) < 1e-9) {
    return "0°";
  }

  return `${Math.abs(latitude).toFixed(decimals)}°${
    latitude > 0 ? "N" : "S"
  }`;
}

function formatLongitude(
  longitude: number,
  interval: number
): string {
  const normalized =
    ((longitude + 180) % 360 + 360) % 360 - 180;

  const decimals = Math.min(
    6,
    Math.max(0, -Math.floor(Math.log10(interval)))
  );

  if (Math.abs(normalized) < 1e-9) {
    return "0°";
  }

  return `${Math.abs(normalized).toFixed(decimals)}°${
    normalized > 0 ? "E" : "W"
  }`;
}

export function renderGeographicGrid(
  context: CanvasRenderingContext2D,
  viewport: Viewport
): void {
  const scale = getWorldScale(viewport.zoom);

  // Calculate visible world boundaries.
  const leftWorldX =
    viewport.center.x - viewport.width / (2 * scale);

  const rightWorldX =
    viewport.center.x + viewport.width / (2 * scale);

  const topWorldY =
    viewport.center.y - viewport.height / (2 * scale);

  const bottomWorldY =
    viewport.center.y + viewport.height / (2 * scale);

  const minLongitude = leftWorldX * 360 - 180;
  const maxLongitude = rightWorldX * 360 - 180;

  const topLatitude = worldToGeographic({
    x: viewport.center.x,
    y: topWorldY
  }).latitude;

  const bottomLatitude = worldToGeographic({
    x: viewport.center.x,
    y: bottomWorldY
  }).latitude;

  const minLatitude = Math.max(
    -MAX_MERCATOR_LATITUDE,
    Math.min(topLatitude, bottomLatitude)
  );

  const maxLatitude = Math.min(
    MAX_MERCATOR_LATITUDE,
    Math.max(topLatitude, bottomLatitude)
  );

  // Select an appropriate geographic grid interval.
  const pixelsPerDegree = scale / 360;

  const interval = calculateGridInterval(
    pixelsPerDegree
  );

  context.save();

  context.font = "11px Arial";
  context.lineWidth = 1;

  // Draw longitude lines.
  const firstLongitude =
    Math.ceil(minLongitude / interval) * interval;

  for (
    let longitude = firstLongitude, count = 0;
    longitude <= maxLongitude &&
      count < MAX_GRID_LINES;
    longitude += interval, count++
  ) {
    const worldX = (longitude + 180) / 360;

    const screenX =
      (worldX - viewport.center.x) * scale +
      viewport.width / 2;

    const isPrimeMeridian =
      Math.abs(longitude % 360) < 1e-9;

    context.beginPath();

    context.strokeStyle = isPrimeMeridian
      ? MAJOR_GRID_COLOR
      : GRID_COLOR;

    context.lineWidth = isPrimeMeridian ? 1.8 : 0.8;

    context.moveTo(screenX, 0);
    context.lineTo(screenX, viewport.height);
    context.stroke();

    // Longitude labels.
    context.fillStyle = LABEL_COLOR;

    context.fillText(
      formatLongitude(longitude, interval),
      screenX + 4,
      15
    );
  }

  // Draw latitude lines.
  const firstLatitude =
    Math.ceil(minLatitude / interval) * interval;

  for (
    let latitude = firstLatitude, count = 0;
    latitude <= maxLatitude &&
      count < MAX_GRID_LINES;
    latitude += interval, count++
  ) {
    const boundedLatitude = Math.max(
      -MAX_MERCATOR_LATITUDE,
      Math.min(MAX_MERCATOR_LATITUDE, latitude)
    );

    const world = geographicToWorld({
      latitude: boundedLatitude,
      longitude: 0
    });

    const screenY =
      (world.y - viewport.center.y) * scale +
      viewport.height / 2;

    const isEquator = Math.abs(latitude) < 1e-9;

    context.beginPath();

    context.strokeStyle = isEquator
      ? MAJOR_GRID_COLOR
      : GRID_COLOR;

    context.lineWidth = isEquator ? 1.8 : 0.8;

    context.moveTo(0, screenY);
    context.lineTo(viewport.width, screenY);
    context.stroke();

    // Latitude labels.
    context.fillStyle = LABEL_COLOR;

    context.fillText(
      formatLatitude(latitude, interval),
      6,
      screenY - 4
    );
  }

  context.restore();
}
