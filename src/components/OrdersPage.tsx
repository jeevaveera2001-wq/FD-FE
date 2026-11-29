import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { customerApi, type CustomerOrder } from '../api';
import { useStore } from '../store';

const statusLabels: Record<CustomerOrder['status'], string> = {
  new: 'Placed',
  accepted: 'Accepted',
  preparing: 'Preparing',
  ready: 'Ready',
  picked: 'Out for delivery',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

const isActive = (status: CustomerOrder['status']) =>
  status !== 'delivered' && status !== 'cancelled';

const formatWhen = (iso: string): string =>
  new Date(iso).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  });

export default function OrdersPage() {
  const { user, customerLoading, setLoginOpen, reorder, showToast } = useStore();
  const navigate = useNavigate();
  const [orders, setOrders] = useState<CustomerOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reload, setReload] = useState(0);

  useEffect(() => {
    if (!user) {
      setOrders([]);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError('');
    customerApi
      .orders()
      .then(({ orders: list }) => {
        if (!cancelled) setOrders(list);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Could not load your orders');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [user, reload]);

  if (customerLoading) {
    return (
      <div className="container empty-page">
        <h2>Loading your account…</h2>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="container orders-page">
        <div className="orders-guest">
          <h1>My Orders</h1>
          <p>Sign in to see your orders, track deliveries live and order your favourites again.</p>
          <button type="button" className="btn-primary" onClick={() => setLoginOpen(true)}>
            Login or sign up
          </button>
        </div>
      </div>
    );
  }

  const active = orders.filter((order) => isActive(order.status)).length;
  const delivered = orders.filter((order) => order.status === 'delivered');
  const spent = delivered.reduce((sum, order) => sum + order.amount, 0);

  return (
    <div className="container orders-page">
      <header className="orders-head">
        <div>
          <h1>My Orders</h1>
          <p>
            {user.name} • +91 {user.phone}
          </p>
        </div>
        <button
          type="button"
          className="btn-outline"
          onClick={() => setReload((value) => value + 1)}
          disabled={loading}
        >
          {loading ? 'Refreshing…' : 'Refresh'}
        </button>
      </header>

      <div className="orders-stats">
        <div>
          <span>Total orders</span>
          <strong>{orders.length}</strong>
        </div>
        <div>
          <span>Active</span>
          <strong>{active}</strong>
        </div>
        <div>
          <span>Delivered</span>
          <strong>{delivered.length}</strong>
        </div>
        <div>
          <span>Total spent</span>
          <strong>₹{spent}</strong>
        </div>
      </div>

      {error && (
        <p className="form-error">
          {error}{' '}
          <button
            type="button"
            className="link-button"
            onClick={() => setReload((value) => value + 1)}
          >
            Try again
          </button>
        </p>
      )}

      {loading && orders.length === 0 && !error && <p className="orders-empty">Loading your orders…</p>}

      {!loading && !error && orders.length === 0 && (
        <div className="orders-empty-card">
          <h2>No orders yet</h2>
          <p>Order food from restaurants or essentials from Instamart to see them here.</p>
          <div className="orders-empty-actions">
            <Link className="btn-primary" to="/">
              Browse restaurants
            </Link>
            <Link className="btn-outline" to="/instamart">
              Shop Instamart
            </Link>
          </div>
        </div>
      )}

      <div className="orders-list">
        {orders.map((order) => (
          <article key={order.id} className="order-card">
            <header className="order-card-head">
              <div>
                <h3>{order.vendor}</h3>
                <p>
                  {order.kind === 'mart' ? 'Instamart' : 'Food delivery'} • #{order.id} •{' '}
                  {formatWhen(order.placedAt)}
                </p>
              </div>
              <span className={`status-pill status-${order.status}`}>
                {statusLabels[order.status]}
              </span>
            </header>

            <ul className="order-items">
              {order.items.map((item, index) => (
                <li key={`${order.id}-${index}`}>
                  <span>
                    {item.name} × {item.qty}
                  </span>
                  <span>₹{item.price * item.qty}</span>
                </li>
              ))}
            </ul>

            <footer className="order-card-foot">
              <span className="order-address">
                {order.address}, {order.city}
              </span>
              <span className="order-total">₹{order.amount}</span>
              {isActive(order.status) ? (
                <Link className="btn-outline order-track" to={`/track/${order.id}`}>
                  Track live
                </Link>
              ) : (
                <button
                  type="button"
                  className="link-button"
                  onClick={() => {
                    const result = reorder(order);
                    if (!result) {
                      showToast(`None of the items from order #${order.id} are available now.`);
                      return;
                    }
                    showToast(
                      result.missing.length > 0
                        ? `Added ${result.matched} of ${order.items.length} items. Not available: ${result.missing.join(', ')}`
                        : `Cart rebuilt from order #${order.id}`,
                    );
                    navigate(order.kind === 'food' ? '/checkout' : '/instamart');
                  }}
                >
                  Order again
                </button>
              )}
            </footer>
          </article>
        ))}
      </div>
    </div>
  );
}
