
"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState
} from "react";

import {
  geographicToWorld,
  worldToGeographic,
  type GeoCoordinate
} from "@/engine/coordinates";

import {
  getWorldScale,
  screenToGeographic,
  type Viewport
} from "@/engine/viewport";

import {
  renderAtlas
} from "@/engine/renderer/canvas-renderer";

import type {
  MapDataset,
  MapPoint,
  MapRoad
} from "@/engine/geometry/geometry";

import type { MapTool } from "@/types/map";

import {
  captureCurrentGPSPosition,
  GPSCaptureError
} from "@/engine/gps/gps-capture";

import type {
  GPSObservation
} from "@/engine/gps/gps-types";

import {
  getGPSObservations,
  saveGPSObservation
} from "@/engine/gps/gps-storage";

import {
  exportGPSData,
  importGPSData
} from "@/engine/gps/gps-transfer";

import {
  evaluateGPSQuality,
  classifyGPSAccuracy,
  filterGPSObservations,
  DEFAULT_GPS_FILTER_OPTIONS,
  type GPSFilterOptions
} from "@/engine/gps/gps-quality";

import type { AtlasFeatureCollection } from "@/engine/geometry/feature";

import { SAMPLE_FEATURE_DATA } from "../engine/geometry/sample-feature-data";

const INITIAL_CENTER: GeoCoordinate = {
  latitude: 17.385,
  longitude: 78.4867
};

const EMPTY_DATASET: MapDataset = {
  version: 1,
  name: "Atlas Local Map",
  points: [],
  roads: []
};

export default function AtlasMap() {
  const [featureCollection, setFeatureCollection] =
    useState<AtlasFeatureCollection>(SAMPLE_FEATURE_DATA);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const [gpsObservations, setGpsObservations] =
    useState<GPSObservation[]>([]);

  const [gpsFilterOptions, setGpsFilterOptions] =
    useState<GPSFilterOptions>(DEFAULT_GPS_FILTER_OPTIONS);

  const filteredGPSObservations = filterGPSObservations(
    gpsObservations,
    gpsFilterOptions
  );

  const rejectedGPSObservationCount =
    gpsObservations.length - filteredGPSObservations.length;

  const dragRef = useRef<{
    x: number;
    y: number;
    centerX: number;
    centerY: number;
    moved: boolean;
  } | null>(null);

  const [viewport, setViewport] = useState<Viewport>({
    center: geographicToWorld(INITIAL_CENTER),
    zoom: 12,
    width: 800,
    height: 600
  });

  const centerCoordinate = useMemo(
    () => worldToGeographic(viewport.center),
    [viewport.center]
  );

  const [dataset, setDataset] =
    useState<MapDataset>(EMPTY_DATASET);

  const [roadDraft, setRoadDraft] =
    useState<GeoCoordinate[]>([]);

  const [tool, setTool] = useState<MapTool>("pan");

  const [cursor, setCursor] =
    useState<GeoCoordinate | null>(null);

  const [loaded, setLoaded] = useState(false);

  const [status, setStatus] =
    useState("Initializing Atlas Engine");

  const [gpsObservation, setGpsObservation] =
    useState<GPSObservation | null>(null);

  const [gpsLoading, setGpsLoading] = useState(false);

  // Load saved geographic data.
  useEffect(() => {
    try {
      const saved = localStorage.getItem(
        "atlas-map-data"
      );

      if (saved) {
        const parsed = JSON.parse(saved);

        if (
          parsed.version === 1 &&
          Array.isArray(parsed.points) &&
          Array.isArray(parsed.roads)
        ) {
          setDataset(parsed as MapDataset);
        }
      }

      const savedFeatures = localStorage.getItem(
        "atlas-feature-data"
      );

      if (savedFeatures) {
        const parsedFeatures = JSON.parse(savedFeatures);

        if (
          parsedFeatures.version === 1 &&
          typeof parsedFeatures.name === "string" &&
          Array.isArray(parsedFeatures.layers) &&
          Array.isArray(parsedFeatures.features)
        ) {
          setFeatureCollection(
            parsedFeatures as AtlasFeatureCollection
          );
        }
      }
    } catch {
      setStatus("Unable to load saved map data");
    }

    setLoaded(true);
  }, []);

  // Save geographic data locally.
  useEffect(() => {
    if (!loaded) return;

    localStorage.setItem(
      "atlas-map-data",
      JSON.stringify(dataset)
    );
  }, [dataset, loaded]);

  // Save geographic features and layer visibility locally.
  useEffect(() => {
    if (!loaded) return;

    localStorage.setItem(
      "atlas-feature-data",
      JSON.stringify(featureCollection)
    );
  }, [featureCollection, loaded]);

  // Track the actual canvas dimensions.
  useEffect(() => {
    const container = containerRef.current;

    if (!container) return;

    const observer = new ResizeObserver(() => {
      setViewport(current => ({
        ...current,
        width: container.clientWidth,
        height: container.clientHeight
      }));
    });

    observer.observe(container);

    return () => observer.disconnect();
  }, []);

  // Combine saved roads with the road being drawn.
  const renderDataset = useMemo(() => {
    if (roadDraft.length === 0) return dataset;

    const draft: MapRoad = {
      id: "draft",
      name: "Unfinished road",
      coordinates: roadDraft
    };

    return {
      ...dataset,
      roads: [...dataset.roads, draft]
    };
  }, [dataset, roadDraft]);

  // Draw the complete map.
  useEffect(() => {
    const canvas = canvasRef.current;

    if (!canvas || viewport.width <= 0) return;

    const dpr = window.devicePixelRatio || 1;

    canvas.width = Math.round(viewport.width * dpr);
    canvas.height = Math.round(viewport.height * dpr);

    renderAtlas(canvas, viewport, renderDataset, featureCollection);

    setStatus("Atlas Engine running");
  }, [viewport, renderDataset, featureCollection]);

  useEffect(() => {
    try {
      const savedObservations = getGPSObservations();
      setGpsObservations(savedObservations);
    } catch (error) {
      console.error("Unable to load GPS observations:", error);
      setStatus("Unable to load saved GPS observations");
    }
  }, []);

  const addPoint = useCallback(
    (coordinate: GeoCoordinate) => {
      const point: MapPoint = {
        id: crypto.randomUUID(),
        name: `Point ${dataset.points.length + 1}`,
        coordinate
      };

      setDataset(current => ({
        ...current,
        points: [...current.points, point]
      }));
    },
    [dataset.points.length]
  );

  const handlePointerDown = (
    event: React.PointerEvent<HTMLCanvasElement>
  ) => {
    if (event.button !== 0) return;

    event.currentTarget.setPointerCapture(event.pointerId);

    dragRef.current = {
      x: event.clientX,
      y: event.clientY,
      centerX: viewport.center.x,
      centerY: viewport.center.y,
      moved: false
    };
  };

  const handlePointerMove = (
    event: React.PointerEvent<HTMLCanvasElement>
  ) => {
    const rect = event.currentTarget.getBoundingClientRect();

    const screen = {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top
    };

    setCursor(screenToGeographic(screen, viewport));

    const drag = dragRef.current;

    if (!drag || tool !== "pan") return;

    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;

    if (Math.abs(dx) + Math.abs(dy) > 3) {
      drag.moved = true;
    }

    const scale = getWorldScale(viewport.zoom);

    setViewport(current => ({
      ...current,
      center: {
        x: drag.centerX - dx / scale,
        y: drag.centerY - dy / scale
      }
    }));
  };

  const handlePointerUp = (
    event: React.PointerEvent<HTMLCanvasElement>
  ) => {
    const drag = dragRef.current;

    if (!drag) return;

    const moved = drag.moved;

    dragRef.current = null;

    if (moved) return;

    const rect = event.currentTarget.getBoundingClientRect();

    const coordinate = screenToGeographic(
      {
        x: event.clientX - rect.left,
        y: event.clientY - rect.top
      },
      viewport
    );

    if (tool === "point") {
      addPoint(coordinate);
    }

    if (tool === "road") {
      setRoadDraft(current => [...current, coordinate]);
    }
  };

  // Zoom around the mouse position.
  const handleWheel = (
    event: React.WheelEvent<HTMLCanvasElement>
  ) => {
    event.preventDefault();

    const rect = event.currentTarget.getBoundingClientRect();

    const mouse = {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top
    };

    const anchor = screenToGeographic(mouse, viewport);

    const anchorWorld = geographicToWorld(anchor);

    const newZoom = Math.max(
      1,
      Math.min(20, viewport.zoom - event.deltaY * 0.001)
    );

    const newScale = getWorldScale(newZoom);

    setViewport(current => ({
      ...current,
      zoom: newZoom,
      center: {
        x:
          anchorWorld.x -
          (mouse.x - current.width / 2) / newScale,

        y:
          anchorWorld.y -
          (mouse.y - current.height / 2) / newScale
      }
    }));
  };

  const finishRoad = () => {
    if (roadDraft.length < 2) {
      setStatus("A road needs at least two points");
      return;
    }

    const road: MapRoad = {
      id: crypto.randomUUID(),
      name: `Road ${dataset.roads.length + 1}`,
      coordinates: roadDraft
    };

    setDataset(current => ({
      ...current,
      roads: [...current.roads, road]
    }));

    setRoadDraft([]);
    setTool("pan");
    setStatus("Road saved");
  };

  const exportData = () => {
    const blob = new Blob(
      [JSON.stringify(dataset, null, 2)],
      { type: "application/json" }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "atlas-map.json";
    link.click();

    URL.revokeObjectURL(url);
  };

  const importData = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];

    if (!file) return;

    try {
      const parsed = JSON.parse(await file.text());

      if (
        parsed.version !== 1 ||
        !Array.isArray(parsed.points) ||
        !Array.isArray(parsed.roads)
      ) {
        throw new Error("Invalid Atlas dataset");
      }

      setDataset(parsed as MapDataset);
      setRoadDraft([]);
      setStatus("Map data imported");
    } catch {
      setStatus("Invalid JSON map file");
    }

    event.target.value = "";
  };

  const handleGPSCapture = async () => {
    setGpsLoading(true);
    setStatus("Requesting GPS location...");

    try {
      const observation = await captureCurrentGPSPosition();

      // Save observation to browser local storage
      const updatedObservations =
        saveGPSObservation(observation);

      setGpsObservation(observation);
      setGpsObservations(updatedObservations);

      setStatus("GPS location captured and saved successfully");
    } catch (error) {
      const message =
        error instanceof GPSCaptureError
          ? error.message
          : "Unable to capture or save GPS location.";

      setStatus(message);
      setGpsObservation(null);
    } finally {
      setGpsLoading(false);
    }
  };

  const handleGPSExport = () => {
    try {
      const json = exportGPSData();

      const blob = new Blob([json], {
        type: "application/json"
      });

      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = url;
      link.download = "atlas-gps-observations.json";
      link.click();

      URL.revokeObjectURL(url);

      setStatus("GPS observations exported successfully");
    } catch (error) {
      setStatus(
        error instanceof Error
          ? error.message
          : "GPS export failed"
      );
    }
  };

  const handleGPSImport = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];

    if (!file) return;

    try {
      const json = await file.text();
      const result = importGPSData(json);

      setGpsObservations(getGPSObservations());

      setStatus(
        `GPS import complete: ${result.imported} imported, ${result.skipped} skipped`
      );
    } catch (error) {
      setStatus(
        error instanceof Error
          ? error.message
          : "GPS import failed"
      );
    } finally {
      event.target.value = "";
    }
  };

  return (
    <main style={{
      minHeight: "100vh",
      background: "#edf0ed",
      color: "#17212b",
      fontFamily: "Arial, sans-serif"
    }}>
      <header style={{
        padding: "14px 20px",
        background: "#172b3a",
        color: "white",
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        gap: 12,
        flexWrap: "wrap"
      }}>
        <div>
          <strong style={{ fontSize: 21 }}>
            ATLAS ENGINE
          </strong>
          <div style={{ fontSize: 11, opacity: 0.75 }}>
            Independent Mapping Platform
          </div>
        </div>

        <div style={{ fontSize: 12 }}>
          {status}
        </div>
      </header>

      <section style={{
        padding: 12,
        display: "flex",
        flexWrap: "wrap",
        gap: 8,
        alignItems: "center"
      }}>
        <button onClick={() => setTool("pan")}>
          Pan
        </button>

        <button onClick={() => setTool("point")}>
          Add Point
        </button>

        <button onClick={() => setTool("road")}>
          Draw Road
        </button>

        <button onClick={finishRoad}>
          Finish Road
        </button>

        <button onClick={exportData}>
          Export JSON
        </button>

        <label style={{ cursor: "pointer" }}>
          Import JSON
          <input
            type="file"
            accept=".json,application/json"
            onChange={importData}
            style={{ display: "none" }}
          />
        </label>

        <button onClick={() => {
          setViewport(current => ({
            ...current,
            zoom: Math.min(20, current.zoom + 1)
          }));
        }}>
          Zoom +
        </button>

        <button onClick={() => {
          setViewport(current => ({
            ...current,
            zoom: Math.max(1, current.zoom - 1)
          }));
        }}>
          Zoom -
        </button>
      </section>

      <section style={{
        margin: "0 12px 12px",
        padding: 14,
        background: "white",
        border: "1px solid #bdc8c8",
        borderRadius: 8
      }}>
        <h3 style={{ marginTop: 0 }}>
          Map Layers
        </h3>

        <div style={{
          display: "grid",
          gap: 10
        }}>
          {featureCollection.layers
            .slice()
            .sort((a, b) => a.order - b.order)
            .map((layer, index, sortedLayers) => (
              <div
                key={layer.id}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  padding: 8,
                  border: "1px solid #e2e8f0",
                  borderRadius: 6
                }}
              >
                <input
                  type="checkbox"
                  checked={layer.visible}
                  onChange={event => {
                    setFeatureCollection(current => ({
                      ...current,
                      layers: current.layers.map(item =>
                        item.id === layer.id
                          ? {
                            ...item,
                            visible: event.target.checked
                          }
                          : item
                      )
                    }));
                  }}
                />

                <span style={{ flex: 1 }}>
                  {layer.name}
                </span>

                <button
                  disabled={index === 0}
                  onClick={() => {
                    setFeatureCollection(current => {
                      const layers = current.layers
                        .slice()
                        .sort((a, b) => a.order - b.order);

                      const currentIndex = layers.findIndex(
                        item => item.id === layer.id
                      );

                      if (currentIndex <= 0) return current;

                      [layers[currentIndex - 1], layers[currentIndex]] =
                        [layers[currentIndex], layers[currentIndex - 1]];

                      return {
                        ...current,
                        layers: layers.map((item, position) => ({
                          ...item,
                          order: position
                        }))
                      };
                    });
                  }}
                >
                  ↑ Move Up
                </button>

                <button
                  disabled={index === sortedLayers.length - 1}
                  onClick={() => {
                    setFeatureCollection(current => {
                      const layers = current.layers
                        .slice()
                        .sort((a, b) => a.order - b.order);

                      const currentIndex = layers.findIndex(
                        item => item.id === layer.id
                      );

                      if (currentIndex < 0 ||
                        currentIndex >= layers.length - 1) {
                        return current;
                      }

                      [layers[currentIndex], layers[currentIndex + 1]] =
                        [layers[currentIndex + 1], layers[currentIndex]];

                      return {
                        ...current,
                        layers: layers.map((item, position) => ({
                          ...item,
                          order: position
                        }))
                      };
                    });
                  }}
                >
                  ↓ Move Down
                </button>
              </div>
            ))}
        </div>
      </section>
      <section style={{
        margin: "0 12px 12px",
        padding: 16,
        background: "white",
        border: "1px solid #bdc8c8",
        borderRadius: 8
      }}>
        <h3 style={{ marginTop: 0 }}>
          GPS Data Collection
        </h3>

        <button
          onClick={handleGPSCapture}
          disabled={gpsLoading}
        >
          {gpsLoading ? "Capturing GPS..." : "Capture GPS Location"}
        </button>

        <div style={{
          display: "flex",
          flexWrap: "wrap",
          gap: 8,
          marginTop: 10
        }}>
          <button onClick={handleGPSExport}>
            Export GPS JSON
          </button>

          <label style={{ cursor: "pointer" }}>
            Import GPS JSON
            <input
              type="file"
              accept=".json,application/json"
              onChange={handleGPSImport}
              style={{ display: "none" }}
            />
          </label>
        </div>


        <div style={{ marginTop: 12, fontSize: 14 }}>
          <strong>GPS Observation Filtering</strong>

          <div style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
            gap: 8,
            marginTop: 10
          }}>
            <div style={{ padding: 10, border: "1px solid #ddd", borderRadius: 6 }}>
              <div style={{ fontSize: 12 }}>Total Observations</div>
              <strong>{gpsObservations.length}</strong>
            </div>

            <div style={{ padding: 10, border: "1px solid #ddd", borderRadius: 6 }}>
              <div style={{ fontSize: 12 }}>Accepted</div>
              <strong style={{ color: "#15803d" }}>
                {filteredGPSObservations.length}
              </strong>
            </div>

            <div style={{ padding: 10, border: "1px solid #ddd", borderRadius: 6 }}>
              <div style={{ fontSize: 12 }}>Rejected</div>
              <strong style={{ color: "#dc2626" }}>
                {rejectedGPSObservationCount}
              </strong>
            </div>
          </div>

          <div style={{ marginTop: 10, fontSize: 12, color: "#555" }}>
            Maximum accuracy: {DEFAULT_GPS_FILTER_OPTIONS.maximumAccuracy} metres.
            Minimum distance: {DEFAULT_GPS_FILTER_OPTIONS.minimumDistance} metre.
          </div>

          <h4 style={{ marginTop: 16 }}>Accepted GPS Observations</h4>

          {filteredGPSObservations.length === 0 ? (
            <p style={{ fontSize: 13 }}>
              No observations meet the current filtering criteria.
            </p>
          ) : (
            filteredGPSObservations.map(observation => (
              <div
                key={observation.id}
                style={{
                  padding: 10,
                  marginTop: 6,
                  border: "1px solid #15803d",
                  borderRadius: 6,
                  fontSize: 12
                }}
              >
                <strong>
                  {observation.latitude.toFixed(7)},{" "}
                  {observation.longitude.toFixed(7)}
                </strong>

                <div>
                  Accuracy: {observation.accuracy.toFixed(2)} metres
                </div>

                <div>
                  Quality: {classifyGPSAccuracy(observation.accuracy).toUpperCase()}
                </div>

                <div>
                  {new Date(observation.timestamp).toLocaleString()}
                </div>
              </div>
            ))
          )}

          <h4 style={{ marginTop: 16 }}>All Saved Locations</h4>

          {gpsObservations.map(observation => (
            <div
              key={observation.id}
              style={{
                padding: 8,
                marginTop: 6,
                border: "1px solid #ddd",
                borderRadius: 5,
                fontSize: 12
              }}
            >
              <div>
                {observation.latitude.toFixed(7)},{" "}
                {observation.longitude.toFixed(7)}
              </div>

              <div>
                Accuracy: {observation.accuracy.toFixed(2)} metres
              </div>

              <div>
                {new Date(observation.timestamp).toLocaleString()}
              </div>
            </div>
          ))}
        </div>


        {gpsObservation && (
          <div style={{
            marginTop: 14,
            display: "grid",
            gap: 8,
            fontSize: 13
          }}>
            <strong>GPS Observation</strong>

            <div>
              Latitude: {gpsObservation.latitude.toFixed(7)}
            </div>

            <div>
              Longitude: {gpsObservation.longitude.toFixed(7)}
            </div>

            <div>
              Accuracy: {gpsObservation.accuracy.toFixed(2)} metres
            </div>

            <div>
              Altitude: {gpsObservation.altitude === null
                ? "Unavailable"
                : `${gpsObservation.altitude.toFixed(2)} metres`}
            </div>

            <div>
              Speed: {gpsObservation.speed === null
                ? "Unavailable"
                : `${gpsObservation.speed.toFixed(2)} m/s`}
            </div>

            <div>
              Heading: {gpsObservation.heading === null
                ? "Unavailable"
                : `${gpsObservation.heading.toFixed(2)}°`}
            </div>

            <div>
              Timestamp: {new Date(
                gpsObservation.timestamp
              ).toLocaleString()}
            </div>

            <div>
              Observation ID: {gpsObservation.id}
            </div>
          </div>
        )}

        {gpsObservation && (() => {
          const quality = evaluateGPSQuality(
            gpsObservation,
            DEFAULT_GPS_FILTER_OPTIONS.maximumAccuracy
          );

          return (
            <div className="mt-3 rounded-lg border p-3">
              <h3 className="font-semibold">GPS Quality Assessment</h3>

              <p>
                Quality: <strong>{classifyGPSAccuracy(gpsObservation.accuracy).toUpperCase()}</strong>
              </p>

              <p>
                Accuracy: {quality.accuracy.toFixed(1)} metres
              </p>

              <p>
                Road Survey:{" "}
                <strong>
                  {quality.suitableForRoadSurvey ? "Suitable" : "Not suitable"}
                </strong>
              </p>

              <p className="text-sm">
                {quality.reason}
              </p>
            </div>
          );
        })()}
      </section>

      <div
        ref={containerRef}
        style={{
          height: "72vh",
          minHeight: 400,
          margin: "0 12px",
          overflow: "hidden",
          border: "1px solid #bdc8c8",
          borderRadius: 8,
          touchAction: "none"
        }}
      >
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={() => {
            dragRef.current = null;
          }}
          onWheel={handleWheel}
          style={{
            display: "block",
            width: "100%",
            height: "100%",
            cursor:
              tool === "pan" ? "grab" : "crosshair"
          }}
        />
      </div>

      <footer style={{
        padding: 16,
        display: "flex",
        flexWrap: "wrap",
        gap: 20,
        fontSize: 12
      }}>
        <span>Zoom: {viewport.zoom.toFixed(2)}</span>

        <span>
          Points: {dataset.points.length}
        </span>

        <span>
          Roads: {dataset.roads.length}
        </span>

        <span>
          Tool: {tool}
        </span>

        <span>
          Center: {centerCoordinate.latitude.toFixed(6)},
          {centerCoordinate.longitude.toFixed(6)}
        </span>

        {cursor && (
          <span>
            Mouse: {cursor.latitude.toFixed(6)},
            {cursor.longitude.toFixed(6)}
          </span>
        )}
      </footer>
    </main>
  );
}
