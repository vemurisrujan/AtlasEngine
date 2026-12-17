
export interface GeoCoordinate {
  latitude: number;
  longitude: number;
}

export interface WorldCoordinate {
  x: number;
  y: number;
}

export const MAX_MERCATOR_LATITUDE = 85.05112878;

/**
 * Convert latitude/longitude into normalized
 * Web Mercator world coordinates.
 */
export function geographicToWorld(
  coordinate: GeoCoordinate
): WorldCoordinate {
  const { latitude, longitude } = coordinate;

  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    latitude < -90 ||
    latitude > 90 ||
    longitude < -180 ||
    longitude > 180
  ) {
    throw new Error("Invalid geographic coordinate");
  }

  const lat = Math.max(
    -MAX_MERCATOR_LATITUDE,
    Math.min(MAX_MERCATOR_LATITUDE, latitude)
  );

  const phi = (lat * Math.PI) / 180;

  const x = (longitude + 180) / 360;

  const y =
    (1 - Math.asinh(Math.tan(phi)) / Math.PI) / 2;

  return { x, y };
}

/**
 * Convert normalized world coordinates
 * back into latitude/longitude.
 */
export function worldToGeographic(
  coordinate: WorldCoordinate
): GeoCoordinate {
  const { x, y } = coordinate;

  if (!Number.isFinite(x) || !Number.isFinite(y)) {
    throw new Error("Invalid world coordinate");
  }

  const longitude =
    ((x * 360 + 180) % 360 + 360) % 360 - 180;

  const boundedY = Math.max(0, Math.min(1, y));

  const n = Math.PI * (1 - 2 * boundedY);

  const latitude =
    (Math.atan(Math.sinh(n)) * 180) / Math.PI;

  return { latitude, longitude };
}

/**
 * Calculate approximate ground distance
 * between two geographic coordinates.
 */
export function haversineDistance(
  a: GeoCoordinate,
  b: GeoCoordinate
): number {
  const earthRadius = 6371008.8;

  const toRadians = (degrees: number) =>
    (degrees * Math.PI) / 180;

  const lat1 = toRadians(a.latitude);
  const lat2 = toRadians(b.latitude);

  const deltaLat = toRadians(
    b.latitude - a.latitude
  );

  const deltaLon = toRadians(
    b.longitude - a.longitude
  );

  const h =
    Math.sin(deltaLat / 2) ** 2 +
    Math.cos(lat1) *
      Math.cos(lat2) *
      Math.sin(deltaLon / 2) ** 2;

  return (
    2 *
    earthRadius *
    Math.atan2(Math.sqrt(h), Math.sqrt(1 - h))
  );
}
