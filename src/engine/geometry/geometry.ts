
import type { GeoCoordinate } from "../coordinates";

export interface MapPoint {
  id: string;
  name: string;
  coordinate: GeoCoordinate;
}

export interface MapRoad {
  id: string;
  name: string;
  coordinates: GeoCoordinate[];
}

export interface MapDataset {
  version: number;
  name: string;
  points: MapPoint[];
  roads: MapRoad[];
}
