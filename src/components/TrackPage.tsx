import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import type { Socket } from 'socket.io-client';
import { foodApi, type ApiTrack } from '../api';
import { statusLabel, type OrderStatus } from '../partnerData';
import LiveTrackingMap from './LiveTrackingMap';
import { fetchRoadRoute, haversineKm, type RoadRoute } from '../live/osrm';
import { createTrackingSocket, type LiveLocation } from '../live/socket';

type RiderFix = { lat: number; lng: number; heading: number; speed: number; at: number };

const steps: { status: OrderStatus; label: string }[] = [
  { status: 'new', label: 'Order placed' },
  { status: 'accepted', label: 'Confirmed' },
  { status: 'preparing', label: 'Preparing' },
  { status: 'ready', label: 'Ready for pickup' },
  { status: 'picked', label: 'Out for delivery' },
  { status: 'delivered', label: 'Delivered' },
];

const secondsAgo = (timestamp: number, now: number) => {
  const seconds = Math.max(0, Math.round((now - timestamp) / 1000));
  if (seconds < 5) return 'just now';
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.round(seconds / 60);
  return `${minutes} min ago`;
};

export default function TrackPage() {
  const { orderNo } = useParams();
  const [order, setOrder] = useState<ApiTrack | null>(null);
  const [error, setError] = useState('');
  const [rider, setRider] = useState<RiderFix | null>(null);
  const [route, setRoute] = useState<RoadRoute | null>(null);
  const [connected, setConnected] = useState(false);
  const [recenterToken, setRecenterToken] = useState(0);
  const [clock, setClock] = useState(Date.now());

  const riderRef = useRef<RiderFix | null>(null);
  riderRef.current = rider;
  const socketRef = useRef<Socket | null>(null);

  /* Order status, address and the rider's last stored fix come from the API. */
  useEffect(() => {
    if (!orderNo) return;
    let cancelled = false;

    const load = async () => {
      try {
        const data = await foodApi.trackOrder(orderNo);
        if (cancelled) return;
        setOrder(data.order);
        setError('');
        if (data.order.riderLocation && !riderRef.current) {
          setRider({
            lat: data.order.riderLocation.lat,
            lng: data.order.riderLocation.lng,
            heading: 0,
            speed: 0,
            at: new Date(data.order.riderLocation.at).getTime(),
          });
        }
      } catch (err) {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : 'Could not load this order');
      }
    };

    void load();
    const timer = window.setInterval(load, 10000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [orderNo]);

  /* Live rider positions arrive over the order's Socket.IO room. */
  useEffect(() => {
    if (!orderNo) return;

    const socket = createTrackingSocket();
    socketRef.current = socket;

    socket.on('connect', () => {
      setConnected(true);
      socket.emit('join-order', { orderId: orderNo });
    });
    socket.on('disconnect', () => setConnected(false));
    socket.on('live-location', (payload: LiveLocation) => {
      if (payload.orderId !== orderNo) return;
      setRider({
        lat: payload.lat,
        lng: payload.lng,
        heading: payload.heading ?? 0,
        speed: payload.speed ?? 0,
        at: payload.at ?? Date.now(),
      });
    });

    return () => {
      socket.emit('leave-order', { orderId: orderNo });
      socket.off();
      socket.disconnect();
      socketRef.current = null;
    };
  }, [orderNo]);

  /* Rebuild the OSRM road route to the drop point as the rider moves, then on a
     regular clock so the "updated Ns ago" label stays fresh. */
  useEffect(() => {
    if (!order) return;
    let cancelled = false;
    let timer = 0;

    const tick = async () => {
      const fix = riderRef.current;
      if (fix) {
        try {
          const next = await fetchRoadRoute(
            { lat: fix.lat, lng: fix.lng },
            order.destination,
          );
          if (!cancelled) setRoute(next);
        } catch {
          /* Keep the previous route when OSRM is unreachable. */
        }
      }
      if (!cancelled) timer = window.setTimeout(tick, fix ? 6000 : 8000);
    };

    void tick();
    const clock = window.setInterval(() => setClock(Date.now()), 5000);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      window.clearInterval(clock);
    };
  }, [order]);

  const recenter = useCallback(() => setRecenterToken((value) => value + 1), []);

  const summary = useMemo(() => {
    if (!order) return null;
    const remainingKm = rider && route
      ? route.distanceKm
      : rider
        ? haversineKm(rider, order.destination)
        : null;
    const etaMinutes = rider && route
      ? route.durationMinutes
      : rider
        ? Math.max(1, Math.round(((remainingKm ?? 0) / 18) * 60))
        : null;

    const liveStatus = (() => {
      if (order.status === 'delivered') return 'Delivered';
      if (order.status === 'cancelled') return 'Cancelled';
      if (order.status !== 'picked') return statusLabel[order.status];
      if (remainingKm != null && remainingKm <= 0.35) return 'Arriving Soon';
      if (remainingKm != null && remainingKm <= 1.2) return 'On the Way';
      return 'Order Picked Up';
    })();

    return { remainingKm, etaMinutes, liveStatus };
  }, [order, rider, route]);

  if (!order) {
    return (
      <div className="container empty-page">
        <h2>{error ? 'Order not found' : 'Loading your order…'}</h2>
        <p>{error || `Fetching live status for ${orderNo}.`}</p>
        {error && (
          <Link className="btn-primary" to="/">
            Back to home
          </Link>
        )}
      </div>
    );
  }

  const reached = new Set(order.statusHistory.map((entry) => entry.status));
  const currentIndex = steps.findIndex((step) => step.status === order.status);
  const remainingLabel =
    summary?.remainingKm == null
      ? 'Waiting for the rider'
      : `${summary.remainingKm.toFixed(1)} km away`;
  const updatedLabel = rider ? `Updated ${secondsAgo(rider.at, clock)}` : 'No GPS fix yet';
  const riderName = order.rider?.name ?? 'Delivery partner';
  const riderMeta = [
    order.rider?.rating ? `${order.rider.rating.toFixed(1)} ★` : null,
    rider && rider.speed > 0 ? `${Math.round(rider.speed)} km/h` : null,
    connected ? 'Live' : 'Reconnecting…',
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <div className="track-live">
      <div className="track-live-bar">
        <Link className="track-back" to="/" aria-label="Back to home">
          ←
        </Link>
        <div className="track-live-title">
          <strong>{order.id}</strong>
          <span>
            {order.vendor} → {order.address}, {order.city}
          </span>
        </div>
        <span className={`live-pill${connected ? ' is-live' : ''}`}>
          <i />
          {connected ? 'Live' : 'Offline'}
        </span>
      </div>

      <div className="track-live-map">
        <LiveTrackingMap
          store={order.store}
          destination={order.destination}
          rider={rider ? { lat: rider.lat, lng: rider.lng } : null}
          heading={rider?.heading ?? 0}
          route={route?.coordinates ?? null}
          recenterToken={recenterToken}
        />

        <button className="map-recenter" type="button" onClick={recenter}>
          Recenter map
        </button>

        <section className="track-glass" aria-live="polite">
          <div className="track-glass-top">
            <div>
              <span className="track-glass-status">{summary?.liveStatus}</span>
              <strong>{remainingLabel}</strong>
              <small>
                {updatedLabel} · {route ? 'Road route' : 'Straight-line estimate'}
              </small>
            </div>
            <div className="track-glass-eta">
              <span>ETA</span>
              <strong>{summary?.etaMinutes ?? '—'}</strong>
              <span>min</span>
            </div>
          </div>

          <div className="track-glass-rider">
            <span className="track-avatar" aria-hidden="true">
              🛵
            </span>
            <div>
              <strong>{riderName}</strong>
              <small>{riderMeta}</small>
            </div>
          </div>

          <details className="track-glass-steps">
            <summary>Delivery progress</summary>
            <ul className="track-steps">
              {steps.map((step, index) => {
                const done = reached.has(step.status) || (currentIndex >= 0 && index < currentIndex);
                const active = step.status === order.status;
                return (
                  <li
                    key={step.status}
                    className={`${done ? 'is-done' : ''}${active ? ' is-active' : ''}`}
                  >
                    <span className="track-dot">{done ? '✓' : ''}</span>
                    <div>
                      <strong>{step.label}</strong>
                      {active && <small>In progress</small>}
                    </div>
                  </li>
                );
              })}
            </ul>
          </details>
        </section>
      </div>
    </div>
  );
}
