// ORUVYA ka service area. Abhi sirf Lucknow (center se 40 km).
// Naya shehar jodna ho to SERVICE_AREAS me ek entry add kar do, baaki code same rahega.
export const SERVICE_AREAS = [
  { key: "lucknow", name: "Lucknow", lat: 26.8467, lng: 80.9462, radiusKm: 40 },
];

export const DEFAULT_RADIUS_KM = 40; // customer ne radius nahi bheja to
export const MAX_RADIUS_KM = 40;
export const MIN_RADIUS_KM = 5;

const EARTH_KM = 6371;
const rad = (d) => (d * Math.PI) / 180;

// Do points ke beech ki doori (km), haversine formula
export const distanceKm = (aLat, aLng, bLat, bLng) => {
  const dLat = rad(bLat - aLat);
  const dLng = rad(bLng - aLng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(aLat)) * Math.cos(rad(bLat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_KM * Math.asin(Math.sqrt(h));
};

// Query string / body se aaye lat,lng ko safe numbers me badlo. Galat ho to null.
export const parseCoords = (latRaw, lngRaw) => {
  if (latRaw === undefined || latRaw === null || latRaw === "" || lngRaw === undefined || lngRaw === null || lngRaw === "") return null;
  const lat = Number(latRaw);
  const lng = Number(lngRaw);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
  return { lat, lng };
};

// Ye point kisi service area ke andar hai? Haan to { area, distanceKm }, nahi to null.
export const findServiceArea = (lat, lng) => {
  let best = null;
  for (const area of SERVICE_AREAS) {
    const d = distanceKm(lat, lng, area.lat, area.lng);
    if (d <= area.radiusKm && (!best || d < best.distanceKm)) best = { area, distanceKm: d };
  }
  return best;
};

// Shehar ka naam (case-insensitive) service area ka hai?
export const findAreaByCity = (city) => {
  const c = String(city ?? "").trim().toLowerCase();
  return SERVICE_AREAS.find((a) => a.name.toLowerCase() === c) ?? null;
};

export const clampRadius = (raw) => {
  const n = Number(raw);
  if (raw === undefined || raw === null || raw === "" || !Number.isFinite(n)) return DEFAULT_RADIUS_KM;
  return Math.min(Math.max(n, MIN_RADIUS_KM), MAX_RADIUS_KM);
};

// MongoDB GeoJSON: [longitude, latitude] (dhyan do: lng pehle)
export const toGeoPoint = (lat, lng) => ({ type: "Point", coordinates: [lng, lat] });
