export type LatLng = { lat: number; lng: number };

export type RoadRoute = {
  /** Leaflet-ready `[lat, lng]` pairs following the road. */
  coordinates: [number, number][];
  distanceKm: number;
  durationMinutes: number;
};

/** Free public OSRM router — no API key. Override with VITE_OSRM_URL if self-hosting. */
const OSRM_BASE = (
  (import.meta.env.VITE_OSRM_URL as string | undefined) ?? 'https://router.project-osrm.org'
).replace(/\/$/, '');

type OsrmResponse = {
  code?: string;
  routes?: {
    distance?: number;
    duration?: number;
    geometry?: { coordinates?: [number, number][] };
  }[];
};

export const haversineKm = (from: LatLng, to: LatLng): number => {
  const radius = 6371;
  const dLat = ((to.lat - from.lat) * Math.PI) / 180;
  const dLng = ((to.lng - from.lng) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((from.lat * Math.PI) / 180) *
      Math.cos((to.lat * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return 2 * radius * Math.asin(Math.min(1, Math.sqrt(a)));
};

/** Road route, distance and driving ETA between two points via the free OSRM API. */
export const fetchRoadRoute = async (
  from: LatLng,
  to: LatLng,
  signal?: AbortSignal,
): Promise<RoadRoute> => {
  const url =
    `${OSRM_BASE}/route/v1/driving/` +
    `${from.lng},${from.lat};${to.lng},${to.lat}` +
    '?overview=full&geometries=geojson';

  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error(`OSRM request failed with status ${response.status}`);

  const body = (await response.json()) as OsrmResponse;
  const route = body.routes?.[0];
  const points = route?.geometry?.coordinates ?? [];
  if (body.code !== 'Ok' || !route || points.length < 2) throw new Error('No drivable route found');

  return {
    coordinates: points.map(([lng, lat]) => [lat, lng] as [number, number]),
    distanceKm: (route.distance ?? 0) / 1000,
    durationMinutes: Math.max(1, Math.round((route.duration ?? 0) / 60)),
  };
};
