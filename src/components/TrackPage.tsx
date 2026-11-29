import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { foodApi, type ApiTrack } from '../api';
import { statusLabel, type OrderStatus } from '../partnerData';
import { MapPinIcon, TruckIcon } from '../icons';
import LiveMap from './LiveMap';

const steps: { status: OrderStatus; label: string }[] = [
  { status: 'new', label: 'Order placed' },
  { status: 'accepted', label: 'Confirmed' },
  { status: 'preparing', label: 'Preparing' },
  { status: 'ready', label: 'Ready for pickup' },
  { status: 'picked', label: 'Out for delivery' },
  { status: 'delivered', label: 'Delivered' },
];

const statusClass: Record<OrderStatus, string> = {
  new: 'status-new',
  accepted: 'status-progress',
  preparing: 'status-progress',
  ready: 'status-ready',
  picked: 'status-progress',
  delivered: 'status-delivered',
  cancelled: 'status-danger',
};

const distanceKm = (a: { lat: number; lng: number }, b: { lat: number; lng: number }) => {
  const radius = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return 2 * radius * Math.asin(Math.sqrt(h));
};

const secondsAgo = (iso: string) => {
  const seconds = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
  if (seconds < 10) return 'just now';
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.round(seconds / 60);
  return `${minutes} min ago`;
};

const progressSteps: { label: string; code: OrderStatus }[] = [
  { label: 'Order placed', code: 'new' },
  { label: 'Confirmed', code: 'accepted' },
  { label: 'Preparing', code: 'preparing' },
  { label: 'Ready for pickup', code: 'ready' },
  { label: 'Out for delivery', code: 'picked' },
  { label: 'Delivered', code: 'delivered' },
];

export default function TrackPage() {
  const { orderNo } = useParams();
  const [order, setOrder] = useState<ApiTrack | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!orderNo) return;
    let cancelled = false;

    const load = async () => {
      try {
        const data = await foodApi.trackOrder(orderNo);
        if (cancelled) return;
        setOrder(data.order);
        setError('');
      } catch (err) {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : 'Could not load this order');
      }
    };

    void load();
    const timer = window.setInterval(load, 5000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [orderNo]);

  const tracked = useMemo(() => {
    if (!order) return null;
    const rider = order.riderLocation;
    const currentIndex = steps.findIndex((step) => step.status === order.status);
    const progressIndex = progressSteps.findIndex((step) => step.code === order.status);

    let remaining = 0;
    let etaMinutes = null;
    if (rider) {
      remaining = distanceKm({ lat: rider.lat, lng: rider.lng }, order.destination);
      etaMinutes = Math.max(2, Math.round((remaining / 18) * 60));
    }

    const rangeMinutes = etaMinutes == null ? null : [etaMinutes - 2, etaMinutes + 2].join(' – ');

    let progress = 0;
    if (currentIndex >= 0) {
      progress = ((currentIndex + 1) / progressSteps.length) * 100;
    }
    const progressLabel = progressSteps[Math.min(progressIndex, progressSteps.length - 1)].label;

    const destinationAddress = `${order.address}, ${order.city}`;

    return {
      order,
      rider,
      remaining,
      etaMinutes,
      rangeMinutes,
      progress,
      progressLabel,
      destinationAddress,
    };
  }, [order]);

  if (!tracked) {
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

  const { order: orderData, rider, remaining, etaMinutes, rangeMinutes, progress, progressLabel, destinationAddress } = tracked;
  const currentIndex = steps.findIndex((step) => step.status === orderData.status);
  const reached = new Set(orderData.statusHistory.map((entry) => entry.status));

  return (
    <div className="container track-page">
      <nav className="crumbs">
        <Link to="/">Home</Link>
        <span>/</span>
        <span>Track order</span>
      </nav>

      <header className="track-head">
        <div>
          <span className="mart-promo-tag">LIVE TRACKING</span>
          <h1>{orderData.id}</h1>
          <p>
            {orderData.vendor} → {destinationAddress}
          </p>
        </div>
        <span className={`order-status ${statusClass[orderData.status]}`}>
          {statusLabel[orderData.status]}
        </span>
      </header>

      <div className="track-grid">
        <section className="panel track-map-panel">
          <LiveMap rider={rider} destination={orderData.destination} />
          <p className="track-legend">
            <span>🏠 Your delivery address</span>
            <span>🛵 Delivery partner</span>
          </p>
          {!rider && (
            <p className="dash-footnote">
              {orderData.status === 'delivered'
                ? 'This order has been delivered.'
                : 'Your rider appears here once the order is out for delivery and location sharing is on.'}
            </p>
          )}
        </section>

        <aside className="panel track-side">
          <div className="track-eta">
            <span>{etaMinutes ? 'Arriving in about' : 'Order status'}</span>
            <strong>{etaMinutes ? `${rangeMinutes} min` : statusLabel[orderData.status]}</strong>
            <small>
              {rider
                ? `${remaining.toFixed(1)} km from your address · updated ${secondsAgo(rider.at)}`
                : `Last update ${secondsAgo(orderData.placedAt)}`}
            </small>
          </div>

          <div className="track-progress-head">
            <span>Delivery progress</span>
            <span className="track-progress-pct">{Math.round(progress)}%</span>
          </div>
          <div className="track-progress">
            <div className="track-progress-fill" style={{ width: `${progress}%` }} />
          </div>
          <p className="track-progress-label">{progressLabel}</p>

          <ul className="track-steps">
            {steps.map((step, index) => {
              const done = reached.has(step.status) || (currentIndex >= 0 && index < currentIndex);
              const active = step.status === orderData.status;
              return (
                <li key={step.status} className={`${done ? 'is-done' : ''}${active ? ' is-active' : ''}`}>
                  <span className="track-dot">{done ? '✓' : ''}</span>
                  <div>
                    <strong>{step.label}</strong>
                    {active && <small>In progress</small>}
                  </div>
                </li>
              );
            })}
          </ul>

          <p className="dash-footnote">
            <TruckIcon width={14} height={14} /> Location refreshes every 5 seconds. Your rider shares
            GPS from their app while the order is on the way.
          </p>
          <p className="success-address">
            <MapPinIcon width={15} height={15} />
            {destinationAddress}
          </p>
        </aside>
      </div>
    </div>
  );
}
