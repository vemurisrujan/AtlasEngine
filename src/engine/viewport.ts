
import {
  geographicToWorld,
  worldToGeographic,
  type GeoCoordinate,
  type WorldCoordinate
} from "./coordinates";

export interface Viewport {
  center: WorldCoordinate;
  zoom: number;
  width: number;
  height: number;
}

export interface ScreenCoordinate {
  x: number;
  y: number;
}

export function getWorldScale(zoom: number): number {
  return 256 * Math.pow(2, zoom);
}

export function geographicToScreen(
  coordinate: GeoCoordinate,
  viewport: Viewport
): ScreenCoordinate {
  const world = geographicToWorld(coordinate);
  const scale = getWorldScale(viewport.zoom);

  return {
    x:
      (world.x - viewport.center.x) * scale +
      viewport.width / 2,

    y:
      (world.y - viewport.center.y) * scale +
      viewport.height / 2
  };
}

export function screenToGeographic(
  screen: ScreenCoordinate,
  viewport: Viewport
): GeoCoordinate {
  const scale = getWorldScale(viewport.zoom);

  const world = {
    x:
      viewport.center.x +
      (screen.x - viewport.width / 2) / scale,

    y:
      viewport.center.y +
      (screen.y - viewport.height / 2) / scale
  };

  return worldToGeographic(world);
}
