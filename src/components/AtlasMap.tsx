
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
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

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

    renderAtlas(canvas, viewport, renderDataset);

    setStatus("Atlas Engine running");
  }, [viewport, renderDataset]);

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
