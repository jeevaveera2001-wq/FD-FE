import { useEffect, useMemo, useRef } from 'react';
import L from 'leaflet';
import { MapContainer, Marker, Polyline, TileLayer, useMap } from 'react-leaflet';
import type { LatLng } from '../live/osrm';

const STORE_SVG = `
<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
  <path d="M4 10v9a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-9" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/>
  <path d="M3 10l1.6-5.2A1 1 0 0 1 5.6 4h12.8a1 1 0 0 1 1 .8L21 10" fill="none" stroke="#fff" stroke-width="1.8" stroke-linejoin="round"/>
  <path d="M3 10h18M9.5 20v-5.5h5V20" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/>
</svg>`;

const HOME_SVG = `
<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
  <path d="M4 11.5 12 4l8 7.5" fill="none" stroke="#fff" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M6 10.5V20h12v-9.5" fill="none" stroke="#fff" stroke-width="1.9" stroke-linejoin="round"/>
  <path d="M10 20v-4.5h4V20" fill="none" stroke="#fff" stroke-width="1.9" stroke-linejoin="round"/>
</svg>`;

const BIKE_SVG = `
<svg viewBox="0 0 32 32" width="26" height="26" aria-hidden="true">
  <circle cx="7" cy="23" r="4.2" fill="none" stroke="#fff" stroke-width="2.2"/>
  <circle cx="25" cy="23" r="4.2" fill="none" stroke="#fff" stroke-width="2.2"/>
  <path d="M7 23l5.5-8h6.5l6 8" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M13 15V10h5.5" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M20.8 9.8h3.4" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/>
</svg>`;

const storeIcon = L.divIcon({
  className: 'om-marker',
  html: `<span class="om-pin om-pin-store">${STORE_SVG}</span>`,
  iconSize: [40, 40],
  iconAnchor: [20, 20],
});

const homeIcon = L.divIcon({
  className: 'om-marker',
  html: `<span class="om-pin om-pin-home">${HOME_SVG}</span>`,
  iconSize: [40, 40],
  iconAnchor: [20, 20],
});

const bikeIcon = L.divIcon({
  className: 'om-marker',
  html: `<span class="om-bike"><span class="om-bike-arrow"></span><span class="om-bike-icon">${BIKE_SVG}</span></span>`,
  iconSize: [46, 46],
  iconAnchor: [23, 23],
});

/**
 * The bike marker glides between socket updates instead of jumping: a
 * requestAnimationFrame loop eases the marker towards the newest coordinate and
 * turns it towards the reported heading, moving the Leaflet marker imperatively
 * so React does not re-render 60 times a second.
 */
function BikeMarker({ position, heading }: { position: LatLng; heading: number }) {
  const markerRef = useRef<L.Marker | null>(null);
  const smooth = useRef({ lat: position.lat, lng: position.lng, heading });
  const target = useRef({ lat: position.lat, lng: position.lng, heading });
  const started = useRef(false);

  useEffect(() => {
    target.current = { lat: position.lat, lng: position.lng, heading };

    if (!started.current) {
      started.current = true;
      smooth.current = { lat: position.lat, lng: position.lng, heading };
      markerRef.current?.setLatLng([position.lat, position.lng]);
    }
  }, [position.lat, position.lng, heading]);

  useEffect(() => {
    let frame = 0;

    const step = () => {
      const current = smooth.current;
      const goal = target.current;
      const dLat = goal.lat - current.lat;
      const dLng = goal.lng - current.lng;
      const distance = Math.hypot(dLat, dLng);

      if (distance > 1e-9) {
        const ease = Math.min(1, 0.14 + distance * 60);
        current.lat += dLat * ease;
        current.lng += dLng * ease;
        if (Math.abs(goal.lat - current.lat) < 1e-7 && Math.abs(goal.lng - current.lng) < 1e-7) {
          current.lat = goal.lat;
          current.lng = goal.lng;
        }
      }

      const turn = (((goal.heading - current.heading + 540) % 360) - 180);
      if (Math.abs(turn) > 0.3) current.heading += turn * 0.18;

      const marker = markerRef.current;
      if (marker) {
        marker.setLatLng([current.lat, current.lng]);
        const rotor = marker.getElement()?.querySelector<HTMLElement>('.om-bike-arrow');
        if (rotor) rotor.style.transform = `rotate(${Math.round(current.heading)}deg)`;
      }

      frame = requestAnimationFrame(step);
    };

    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <Marker
      ref={markerRef}
      position={[position.lat, position.lng]}
      icon={bikeIcon}
      zIndexOffset={600}
      keyboard={false}
    />
  );
}

function MapFocus({
  store,
  destination,
  rider,
  recenterToken,
}: {
  store: LatLng;
  destination: LatLng;
  rider: LatLng | null;
  recenterToken: number;
}) {
  const map = useMap();
  const fitted = useRef(false);

  useEffect(() => {
    if (fitted.current) return;
    fitted.current = true;
    map.fitBounds(L.latLngBounds([store.lat, store.lng], [destination.lat, destination.lng]), {
      padding: [72, 72],
      maxZoom: 16,
    });
  }, [map, store, destination]);

  useEffect(() => {
    if (recenterToken === 0) return;
    const points: [number, number][] = rider
      ? [
          [rider.lat, rider.lng],
          [destination.lat, destination.lng],
        ]
      : [
          [store.lat, store.lng],
          [destination.lat, destination.lng],
        ];
    map.fitBounds(L.latLngBounds(points), { padding: [90, 90], maxZoom: 16, animate: true });
  }, [recenterToken]);

  return null;
}

export default function LiveTrackingMap({
  store,
  destination,
  rider,
  heading,
  route,
  recenterToken,
}: {
  store: LatLng;
  destination: LatLng;
  rider: LatLng | null;
  heading: number;
  route: [number, number][] | null;
  recenterToken: number;
}) {
  const center = useMemo<[number, number]>(
    () => [destination.lat, destination.lng],
    [destination.lat, destination.lng],
  );

  return (
    <MapContainer
      center={center}
      zoom={14}
      zoomControl={false}
      className="track-map"
      attributionControl
    >
      <TileLayer
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        maxZoom={19}
      />

      {route && route.length > 1 && (
        <Polyline positions={route} pathOptions={{ color: '#1f2937', weight: 7, opacity: 0.25 }} />
      )}
      {route && route.length > 1 && (
        <Polyline
          positions={route}
          pathOptions={{ color: '#fc8019', weight: 4, opacity: 0.95, lineCap: 'round' }}
        />
      )}

      <Marker position={[store.lat, store.lng]} icon={storeIcon} keyboard={false} zIndexOffset={200} />
      <Marker
        position={[destination.lat, destination.lng]}
        icon={homeIcon}
        keyboard={false}
        zIndexOffset={200}
      />

      {rider && <BikeMarker position={rider} heading={heading} />}

      <MapFocus store={store} destination={destination} rider={rider} recenterToken={recenterToken} />
    </MapContainer>
  );
}
