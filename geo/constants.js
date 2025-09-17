// geo/constants.js
export const SG_BBOX = {
  minLat: 1.130, maxLat: 1.470,
  minLng: 103.600, maxLng: 104.050,
};

export const isInSingapore = (lat, lng) =>
  lat >= SG_BBOX.minLat && lat <= SG_BBOX.maxLat &&
  lng >= SG_BBOX.minLng && lng <= SG_BBOX.maxLng;

// A tiny mock world around Marina Bay for demos
export const MOCK_CENTER = { latitude: 1.283, longitude: 103.860 };
export const MOCK_STOPS = [
  { BusStopCode: "02049", Description: "Marina Bay Stn", Latitude: 1.2763, Longitude: 103.8545 },
  { BusStopCode: "03509", Description: "The Promontory", Latitude: 1.2802, Longitude: 103.8577 },
  { BusStopCode: "02111", Description: "Esplanade", Latitude: 1.2903, Longitude: 103.8560 },
];

export const MOCK_SERVICE = "97";
