
import type { GeoCoordinate } from "../coordinates";

// Supported geographic geometry types.
export interface PointGeometry {
  type: "Point";
  coordinates: GeoCoordinate;
}

export interface LineStringGeometry {
  type: "LineString";
  coordinates: GeoCoordinate[];
}

export interface PolygonGeometry {
  type: "Polygon";

  // First ring is the outer boundary.
  // Additional rings represent holes.
  coordinates: GeoCoordinate[][];
}

export type AtlasGeometry =
  | PointGeometry
  | LineStringGeometry
  | PolygonGeometry;

// Properties supported by geographic features.
export type FeatureProperties = Record<
  string,
  string | number | boolean | null
>;

// A geographic feature such as a road or building.
export interface AtlasFeature {
  id: string;
  name: string;
  layerId: string;
  geometry: AtlasGeometry;
  properties: FeatureProperties;
}

// A logical group of geographic features.
export interface AtlasLayer {
  id: string;
  name: string;
  type:
    | "roads"
    | "buildings"
    | "parks"
    | "water"
    | "places"
    | "other";
  visible: boolean;
  order: number;
}

// Complete geographic feature dataset.
export interface AtlasFeatureCollection {
  version: 1;
  name: string;
  layers: AtlasLayer[];
  features: AtlasFeature[];
}
