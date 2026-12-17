
import type { AtlasFeatureCollection } from "./feature";

export const SAMPLE_FEATURE_DATA: AtlasFeatureCollection = {
  version: 1,
  name: "Atlas Sample City",

  layers: [
    {
      id: "roads",
      name: "Roads",
      type: "roads",
      visible: true,
      order: 1
    },
    {
      id: "buildings",
      name: "Buildings",
      type: "buildings",
      visible: true,
      order: 2
    },
    {
      id: "parks",
      name: "Parks",
      type: "parks",
      visible: true,
      order: 3
    },
    {
      id: "places",
      name: "Places",
      type: "places",
      visible: true,
      order: 4
    }
  ],

  features: [
    {
      id: "road-001",
      name: "Main Road",
      layerId: "roads",
      geometry: {
        type: "LineString",
        coordinates: [
          { latitude: 17.3850, longitude: 78.4820 },
          { latitude: 17.3850, longitude: 78.4860 },
          { latitude: 17.3850, longitude: 78.4900 }
        ]
      },
      properties: {
        roadType: "primary"
      }
    },
    {
      id: "road-002",
      name: "Cross Road",
      layerId: "roads",
      geometry: {
        type: "LineString",
        coordinates: [
          { latitude: 17.3820, longitude: 78.4860 },
          { latitude: 17.3850, longitude: 78.4860 },
          { latitude: 17.3880, longitude: 78.4860 }
        ]
      },
      properties: {
        roadType: "secondary"
      }
    },
    {
      id: "building-001",
      name: "Building A",
      layerId: "buildings",
      geometry: {
        type: "Polygon",
        coordinates: [[
          { latitude: 17.3855, longitude: 78.4825 },
          { latitude: 17.3855, longitude: 78.4840 },
          { latitude: 17.3865, longitude: 78.4840 },
          { latitude: 17.3865, longitude: 78.4825 },
          { latitude: 17.3855, longitude: 78.4825 }
        ]]
      },
      properties: {
        buildingType: "residential",
        floors: 3
      }
    },
    {
      id: "building-002",
      name: "Building B",
      layerId: "buildings",
      geometry: {
        type: "Polygon",
        coordinates: [[
          { latitude: 17.3835, longitude: 78.4870 },
          { latitude: 17.3835, longitude: 78.4885 },
          { latitude: 17.3845, longitude: 78.4885 },
          { latitude: 17.3845, longitude: 78.4870 },
          { latitude: 17.3835, longitude: 78.4870 }
        ]]
      },
      properties: {
        buildingType: "commercial",
        floors: 4
      }
    },
    {
      id: "park-001",
      name: "Central Park",
      layerId: "parks",
      geometry: {
        type: "Polygon",
        coordinates: [[
          { latitude: 17.3860, longitude: 78.4865 },
          { latitude: 17.3860, longitude: 78.4890 },
          { latitude: 17.3875, longitude: 78.4890 },
          { latitude: 17.3875, longitude: 78.4865 },
          { latitude: 17.3860, longitude: 78.4865 }
        ]]
      },
      properties: {
        areaType: "public-park"
      }
    },
    {
      id: "place-001",
      name: "Sample Landmark",
      layerId: "places",
      geometry: {
        type: "Point",
        coordinates: {
          latitude: 17.3845,
          longitude: 78.4850
        }
      },
      properties: {
        placeType: "landmark"
      }
    }
  ]
};
