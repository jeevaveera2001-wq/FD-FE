import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import type { Socket } from 'socket.io-client';
import {
  createTrackingSocket,
  type DemoTripEvent,
  type LiveLocation,
  type TrackingError,
} from '../live/socket';

type DemoState = 'idle' | 'starting' | 'running' | 'completed' | 'stopped';

const STREAM_INTERVAL_MS = 3000;

const formatTime = (timestamp: number | null) =>
  timestamp ? new Date(timestamp).toLocaleTimeString() : '—';

export default function RiderPage() {
  const { orderNo } = useParams();
  const [online, setOnline] = useState(false);
  const [socketReady, setSocketReady] = useState(false);
  const [gpsStatus, setGpsStatus] = useState('Not sharing');
  const [fix, setFix] = useState<{
    lat: number;
    lng: number;
    accuracy: number;
    speed: number;
    heading: number;
    at: number;
  } | null>(null);
  const [sentCount, setSentCount] = useState(0);
  const [lastSentAt, setLastSentAt] = useState<number | null>(null);
  const [error, setError] = useState('');
  const [demo, setDemo] = useState<DemoState>('idle');
  const [demoNote, setDemoNote] = useState('');

  const socketRef = useRef<Socket | null>(null);
  const watchRef = useRef<number | null>(null);
  const lastSentRef = useRef(0);

  const emitFix = useCallback(
    (position: GeolocationPosition) => {
      if (!orderNo) return;
      const now = Date.now();
      if (now - lastSentRef.current < STREAM_INTERVAL_MS) return;
      lastSentRef.current = now;

      const { latitude, longitude, speed, heading } = position.coords;
      socketRef.current?.emit('driver-location-update', {
        orderId: orderNo,
        lat: latitude,
        lng: longitude,
        heading: typeof heading === 'number' && Number.isFinite(heading) ? heading : 0,
        speed: typeof speed === 'number' && speed > 0 ? speed * 3.6 : 0,
      });

      setSentCount((value) => value + 1);
      setLastSentAt(now);
    },
    [orderNo],
  );

  /* One socket per rider screen; it joins the order room and hears demo progress. */
  useEffect(() => {
    if (!orderNo) return;
    const socket = createTrackingSocket();
    socketRef.current = socket;

    socket.on('connect', () => {
      setSocketReady(true);
      socket.emit('join-order', { orderId: orderNo });
    });
    socket.on('disconnect', () => setSocketReady(false));

    socket.on('demo-trip', (payload: DemoTripEvent) => {
      if (payload.orderId !== orderNo) return;
      if (payload.status === 'started') {
        setDemo('running');
        setDemoNote(
          payload.distanceMeters
            ? `Simulated trip running: ${(payload.distanceMeters / 1000).toFixed(1)} km route.`
            : 'Simulated trip running.',
        );
      } else if (payload.status === 'completed') {
        setDemo('completed');
        setDemoNote('Simulated trip finished at the drop location.');
      } else {
        setDemo('stopped');
        setDemoNote('Simulated trip stopped.');
      }
    });

    socket.on('live-location', (payload: LiveLocation) => {
      if (payload.orderId !== orderNo || payload.source !== 'demo') return;
      setFix({
        lat: payload.lat,
        lng: payload.lng,
        accuracy: 0,
        speed: payload.speed,
        heading: payload.heading,
        at: payload.at,
      });
    });

    socket.on('tracking-error', (payload: TrackingError) => {
      if (payload.orderId !== orderNo) return;
      setError(payload.message);
      setDemo('idle');
    });

    return () => {
      socket.emit('leave-order', { orderId: orderNo });
      socket.off();
      socket.disconnect();
      socketRef.current = null;
    };
  }, [orderNo]);

  const stopWatching = useCallback(() => {
    if (watchRef.current != null) {
      navigator.geolocation.clearWatch(watchRef.current);
      watchRef.current = null;
    }
  }, []);

  useEffect(() => stopWatching, [stopWatching]);

  const toggleOnline = () => {
    if (online) {
      stopWatching();
      setOnline(false);
      setGpsStatus('Not sharing');
      return;
    }

    if (!('geolocation' in navigator)) {
      setError('This browser cannot share live location.');
      return;
    }

    setError('');
    setOnline(true);
    setGpsStatus('Locating…');
    lastSentRef.current = 0;

    watchRef.current = navigator.geolocation.watchPosition(
      (position) => {
        setGpsStatus('GPS locked');
        setFix({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          accuracy: position.coords.accuracy,
          speed:
            typeof position.coords.speed === 'number' && position.coords.speed > 0
              ? position.coords.speed * 3.6
              : 0,
          heading:
            typeof position.coords.heading === 'number' && Number.isFinite(position.coords.heading)
              ? position.coords.heading
              : 0,
          at: Date.now(),
        });
        emitFix(position);
      },
      (geolocationError) => {
        setError(geolocationError.message || 'Location permission denied.');
        setGpsStatus('Location unavailable');
      },
      { enableHighAccuracy: true, maximumAge: 2000, timeout: 15000 },
    );
  };

  const startDemo = () => {
    if (!orderNo) return;
    setError('');
    setDemo('starting');
    setDemoNote('Requesting a road route from OSRM…');
    socketRef.current?.emit('start-demo-trip', { orderId: orderNo });
  };

  const stopDemo = () => {
    if (!orderNo) return;
    socketRef.current?.emit('stop-demo-trip', { orderId: orderNo });
  };

  return (
    <div className="rider-page">
      <header className="rider-head">
        <Link to="/" className="track-back" aria-label="Back to home">
          ←
        </Link>
        <div>
          <span className="mart-promo-tag">DELIVERY PARTNER</span>
          <h1>{orderNo}</h1>
        </div>
        <span className={`live-pill${socketReady ? ' is-live' : ''}`}>
          <i />
          {socketReady ? 'Connected' : 'Connecting'}
        </span>
      </header>

      <section className="rider-card">
        <div className="rider-toggle-row">
          <div>
            <strong>{online ? 'Sharing live location' : 'Go online'}</strong>
            <small>
              {online
                ? `Sending a GPS fix every ${STREAM_INTERVAL_MS / 1000} seconds`
                : 'Start delivery to stream your position to the customer'}
            </small>
          </div>
          <button
            type="button"
            className={`rider-toggle${online ? ' is-on' : ''}`}
            onClick={toggleOnline}
            aria-pressed={online}
          >
            <span />
          </button>
        </div>

        <dl className="rider-stats">
          <div>
            <dt>GPS status</dt>
            <dd>{gpsStatus}</dd>
          </div>
          <div>
            <dt>Socket</dt>
            <dd>{socketReady ? 'Connected' : 'Reconnecting…'}</dd>
          </div>
          <div>
            <dt>Fixes sent</dt>
            <dd>{sentCount}</dd>
          </div>
          <div>
            <dt>Last sent</dt>
            <dd>{formatTime(lastSentAt)}</dd>
          </div>
          <div>
            <dt>Latitude</dt>
            <dd>{fix ? fix.lat.toFixed(6) : '—'}</dd>
          </div>
          <div>
            <dt>Longitude</dt>
            <dd>{fix ? fix.lng.toFixed(6) : '—'}</dd>
          </div>
          <div>
            <dt>Accuracy</dt>
            <dd>{fix && fix.accuracy ? `${Math.round(fix.accuracy)} m` : '—'}</dd>
          </div>
          <div>
            <dt>Speed</dt>
            <dd>{fix && fix.speed ? `${Math.round(fix.speed)} km/h` : '—'}</dd>
          </div>
        </dl>

        {error && <p className="form-error">{error}</p>}
      </section>

      <section className="rider-card">
        <div className="rider-toggle-row">
          <div>
            <strong>Simulate movement</strong>
            <small>Desktop test: the server rides a real road route from the store to the customer.</small>
          </div>
        </div>

        <div className="rider-actions">
          {demo === 'running' ? (
            <button type="button" className="btn-ghost" onClick={stopDemo}>
              Stop simulation
            </button>
          ) : (
            <button
              type="button"
              className="btn-primary"
              onClick={startDemo}
              disabled={demo === 'starting' || !socketReady}
            >
              {demo === 'starting' ? 'Starting…' : 'Start simulated trip'}
            </button>
          )}
          <Link className="btn-ghost" to={`/track/${orderNo}`}>
            Open customer tracking
          </Link>
        </div>

        {demoNote && <p className="rider-note">{demoNote}</p>}
      </section>

      <p className="rider-foot">
        The customer map listens on this order's room only, so other customers never see your position.
      </p>
    </div>
  );
}
