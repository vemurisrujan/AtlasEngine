
/**
 * Atlas Engine - GPS Data Model
 * Stage 2.1 - Step 1
 */

export interface GPSObservation {
  // Unique identifier for each GPS observation
  id: string;

  // Geographic coordinates
  latitude: number;
  longitude: number;

  // GPS accuracy in metres
  accuracy: number;

  // Optional device measurements
  altitude: number | null;
  altitudeAccuracy: number | null;
  heading: number | null;
  speed: number | null;

  // Time when the GPS measurement was taken
  timestamp: number;

  // Time when Atlas Engine received the observation
  capturedAt: number;

  // Origin of the GPS observation
  source: "browser-geolocation";
}

export interface GPSCaptureSession {
  id: string;
  startedAt: number;
  endedAt: number | null;
  status: "active" | "completed" | "cancelled";
  observations: GPSObservation[];
}

export interface GPSCaptureOptions {
  enableHighAccuracy: boolean;
  timeout: number;
  maximumAge: number;
}

// Default browser GPS configuration
export const DEFAULT_GPS_OPTIONS: GPSCaptureOptions = {
  enableHighAccuracy: true,
  timeout: 15000,
  maximumAge: 0
};
