import { useEffect, useRef, useState } from 'react';

type Point = { lat: number; lng: number };

type GoogleMaps = {
  Map: new (element: HTMLElement, options: Record<string, unknown>) => any;
  Marker: new (options: Record<string, unknown>) => any;
  Polyline: new (options: Record<string, unknown>) => any;
  LatLngBounds: new () => any;
  Size: new (width: number, height: number) => any;
  Point: new (x: number, y: number) => any;
};

declare global {
  interface Window {
    google?: { maps?: GoogleMaps };
    __orderMachiGoogleMaps?: Promise<void>;
    gm_authFailure?: () => void;
  }
}

const GOOGLE_MAPS_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined)?.trim();
/** Real browser keys start with `AIza` and are 39 characters long. */
const GOOGLE_KEY_IS_WELL_FORMED = Boolean(GOOGLE_MAPS_KEY && /^AIza[\w-]{35}$/.test(GOOGLE_MAPS_KEY));

const RIDER_ICON =
  'data:image/svg+xml;charset=UTF-8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 40 40">' +
      '<circle cx="20" cy="20" r="18" fill="#fc8019" stroke="#fff" stroke-width="3"/>' +
      '<circle cx="12" cy="26" r="4" fill="none" stroke="#fff" stroke-width="2"/>' +
      '<circle cx="28" cy="26" r="4" fill="none" stroke="#fff" stroke-width="2"/>' +
      '<path d="M12 26 L18 17 H24 L28 26" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="M23 14 H28" stroke="#fff" stroke-width="2" stroke-linecap="round"/>' +
      '</svg>',
  );

const loadGoogleMaps = (): Promise<void> => {
  if (window.google?.maps) return Promise.resolve();
  if (window.__orderMachiGoogleMaps) return window.__orderMachiGoogleMaps;

  window.__orderMachiGoogleMaps = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(
      GOOGLE_MAPS_KEY ?? '',
    )}&v=weekly`;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => {
      window.__orderMachiGoogleMaps = undefined;
      script.remove();
      reject(new Error('Google Maps failed to load'));
    };
    document.head.appendChild(script);
  });

  return window.__orderMachiGoogleMaps;
};

function GoogleLiveMap({
  rider,
  destination,
  onError,
}: {
  rider: Point | null;
  destination: Point;
  onError: () => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const homeRef = useRef<any>(null);
  const riderRef = useRef<any>(null);
  const routeRef = useRef<any>(null);
  const fittedRef = useRef(false);
  const [ready, setReady] = useState(0);
  const onErrorRef = useRef(onError);
  onErrorRef.current = onError;

  useEffect(() => {
    let cancelled = false;

    // Google calls this when the key is missing, invalid, or not allowed for this
    // origin. The script still loads in that case, so without this hook the map
    // would sit on a broken tile instead of falling back to OpenStreetMap.
    const authFailure = () => {
      if (!cancelled) onErrorRef.current();
    };
    window.gm_authFailure = authFailure;

    loadGoogleMaps()
      .then(() => {
        const maps = window.google?.maps;
        if (cancelled) return;
        if (!maps || !containerRef.current) {
          onErrorRef.current();
          return;
        }

        const map = new maps.Map(containerRef.current, {
          center: destination,
          zoom: 14,
          clickableIcons: false,
          fullscreenControl: false,
          mapTypeControl: false,
          streetViewControl: false,
        });

        mapRef.current = map;
        homeRef.current = new maps.Marker({
          position: destination,
          map,
          title: 'Delivery address',
        });
        setReady((value) => value + 1);
      })
      .catch(() => {
        if (!cancelled) onErrorRef.current();
      });

    return () => {
      cancelled = true;
      if (window.gm_authFailure === authFailure) delete window.gm_authFailure;
    };
  }, []);

  useEffect(() => {
    const maps = window.google?.maps;
    const map = mapRef.current;
    if (!maps || !map) return;

    homeRef.current?.setPosition(destination);

    if (rider) {
      if (!riderRef.current) {
        riderRef.current = new maps.Marker({
          position: rider,
          map,
          title: 'Delivery partner',
          zIndex: 10,
          icon: {
            url: RIDER_ICON,
            scaledSize: new maps.Size(40, 40),
            anchor: new maps.Point(20, 20),
          },
        });
      } else {
        riderRef.current.setPosition(rider);
      }

      if (!routeRef.current) {
        routeRef.current = new maps.Polyline({
          path: [rider, destination],
          map,
          strokeColor: '#fc8019',
          strokeOpacity: 0.9,
          strokeWeight: 4,
        });
      } else {
        routeRef.current.setPath([rider, destination]);
      }

      if (!fittedRef.current) {
        const bounds = new maps.LatLngBounds();
        bounds.extend(rider);
        bounds.extend(destination);
        map.fitBounds(bounds, 70);
        fittedRef.current = true;
      }
    } else {
      riderRef.current?.setMap(null);
      riderRef.current = null;
      routeRef.current?.setMap(null);
      routeRef.current = null;
      fittedRef.current = false;
      map.setCenter(destination);
    }
  }, [rider?.lat, rider?.lng, destination.lat, destination.lng, ready]);

  return <div className="live-map" ref={containerRef} />;
}

const TILE = 256;
const ZOOM = 14;

const project = ({ lat, lng }: Point) => {
  const scale = TILE * 2 ** ZOOM;
  const sin = Math.sin((lat * Math.PI) / 180);
  return {
    x: ((lng + 180) / 360) * scale,
    y: (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * scale,
  };
};

/** Offline/fallback map: OpenStreetMap tiles with rider and delivery markers. */
function OsmLiveMap({
  rider,
  destination,
  notice,
}: {
  rider: Point | null;
  destination: Point;
  notice?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const update = () => setSize({ width: element.clientWidth, height: element.clientHeight });
    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const center = rider
    ? { lat: (rider.lat + destination.lat) / 2, lng: (rider.lng + destination.lng) / 2 }
    : destination;
  const centerPx = project(center);
  const originX = centerPx.x - size.width / 2;
  const originY = centerPx.y - size.height / 2;

  const toScreen = (point: Point) => {
    const px = project(point);
    return { left: px.x - originX, top: px.y - originY };
  };

  const tiles: { key: string; src: string; left: number; top: number }[] = [];
  if (size.width > 0 && size.height > 0) {
    const max = 2 ** ZOOM;
    const firstX = Math.floor(originX / TILE);
    const lastX = Math.floor((originX + size.width) / TILE);
    const firstY = Math.max(0, Math.floor(originY / TILE));
    const lastY = Math.min(max - 1, Math.floor((originY + size.height) / TILE));
    for (let x = firstX; x <= lastX; x += 1) {
      for (let y = firstY; y <= lastY; y += 1) {
        tiles.push({
          key: `${x}-${y}`,
          src: `https://tile.openstreetmap.org/${ZOOM}/${((x % max) + max) % max}/${y}.png`,
          left: x * TILE - originX,
          top: y * TILE - originY,
        });
      }
    }
  }

  const destinationPx = toScreen(destination);
  const riderPx = rider ? toScreen(rider) : null;

  return (
    <div className="live-map" ref={ref}>
      {tiles.map((tile) => (
        <img
          key={tile.key}
          className="map-tile"
          src={tile.src}
          alt=""
          loading="lazy"
          draggable={false}
          style={{ left: tile.left, top: tile.top }}
        />
      ))}

      <svg className="map-route" width={size.width} height={size.height} aria-hidden="true">
        {riderPx && (
          <line x1={riderPx.left} y1={riderPx.top} x2={destinationPx.left} y2={destinationPx.top} />
        )}
      </svg>

      <span
        className="map-pin map-pin-home"
        style={{ left: destinationPx.left, top: destinationPx.top }}
        title="Delivery address"
      >
        🏠
      </span>
      {riderPx && (
        <span
          className="map-pin map-pin-rider"
          style={{ left: riderPx.left, top: riderPx.top }}
          title="Delivery partner"
        >
          🛵
        </span>
      )}

      {notice && <span className="map-setup-note">{notice}</span>}

      <a
        className="map-credit"
        href="https://www.openstreetmap.org/copyright"
        target="_blank"
        rel="noreferrer"
      >
        © OpenStreetMap
      </a>
    </div>
  );
}

export default function LiveMap({
  rider,
  destination,
}: {
  rider: Point | null;
  destination: Point;
}) {
  const [failed, setFailed] = useState(false);

  if (!GOOGLE_MAPS_KEY) {
    return (
      <OsmLiveMap
        rider={rider}
        destination={destination}
        notice="Add VITE_GOOGLE_MAPS_API_KEY to enable Google Maps"
      />
    );
  }

  // A placeholder key still "loads" and paints Google's error shell, so reject it
  // here rather than showing a map that will never draw tiles.
  if (!GOOGLE_KEY_IS_WELL_FORMED) {
    return (
      <OsmLiveMap
        rider={rider}
        destination={destination}
        notice="VITE_GOOGLE_MAPS_API_KEY is not a valid Google Maps key — showing OpenStreetMap"
      />
    );
  }

  if (failed) {
    return (
      <OsmLiveMap
        rider={rider}
        destination={destination}
        notice="Google Maps could not load — showing OpenStreetMap"
      />
    );
  }

  return <GoogleLiveMap rider={rider} destination={destination} onError={() => setFailed(true)} />;
}
