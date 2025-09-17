// src/utils/geo.js
export const haversine = (lat1, lon1, lat2, lon2) => {
  const R = 6371000, toRad = d => d * Math.PI/180;
  const dLat = toRad(lat2 - lat1), dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat/2)**2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon/2)**2;
  return 2 * R * Math.asin(Math.sqrt(a));
};

export const nearbyStopsFromPoint = (all, lat, lng, radius = 250, max = 12) =>
  (all || [])
    .map(s => ({ ...s, _d: haversine(lat, lng, Number(s.Latitude), Number(s.Longitude)) }))
    .filter(s => s._d <= radius)
    .sort((a,b) => a._d - b._d)
    .slice(0, max)
    .map(({ _d, ...rest }) => rest);

    export function isInSingapore(lat, lng) {
  return lat >= 1.130 && lat <= 1.470 && lng >= 103.600 && lng <= 104.050;
}