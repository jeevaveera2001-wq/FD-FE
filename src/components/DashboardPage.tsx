import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { foodApi, toPartnerOrder } from '../api';
import { partnerStoreId, starterCatalogue, type MartProduct } from '../martData';
import {
  partnerRoles,
  statusLabel,
  type OrderStatus,
  type PartnerOrder,
  type PartnerRole,
} from '../partnerData';
import { ArrowRightIcon, StarIcon, TruckIcon } from '../icons';
import { useStore } from '../store';

type Tab = 'overview' | 'orders' | 'catalogue';

const isRole = (value: string | undefined): value is PartnerRole =>
  value === 'restaurant' || value === 'store' || value === 'rider';

export default function DashboardPage() {
  const { role: roleParam } = useParams();
  const {
    partner,
    authLoading,
    partnerSignOut,
    updatePartner,
    showToast,
    martStores,
    martProducts,
  } = useStore();
  const navigate = useNavigate();
  const [tab, setTab] = useState<Tab>('overview');
  const [online, setOnline] = useState(false);
  const [disabled, setDisabled] = useState<Record<string, boolean>>({});
  const [orders, setOrders] = useState<PartnerOrder[]>([]);
  const [ownCatalogue, setOwnCatalogue] = useState<MartProduct[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [ordersError, setOrdersError] = useState('');
  const [shareLocation, setShareLocation] = useState(false);
  const [locationError, setLocationError] = useState('');
  const [editingPrice, setEditingPrice] = useState<{ sku: string; price: string; mrp: string } | null>(
    null,
  );
  const [savingPrice, setSavingPrice] = useState(false);

  const role: PartnerRole = partner?.role ?? (isRole(roleParam) ? roleParam : 'restaurant');
  const isRider = role === 'rider';

  const loadOrders = useCallback(async () => {
    setOrdersError('');
    setOrdersLoading(true);
    try {
      const data = await foodApi.orders();
      setOrders(data.orders.map(toPartnerOrder));
    } catch (error) {
      setOrdersError(error instanceof Error ? error.message : 'Could not load orders');
    } finally {
      setOrdersLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!partner) return;
    void loadOrders();
  }, [partner, loadOrders]);

  /* Store partners see the catalogue rows they own, not the platform's copy. */
  useEffect(() => {
    if (!partner || partner.role !== 'store') {
      setOwnCatalogue([]);
      return;
    }
    let cancelled = false;
    foodApi
      .partnerCatalogue()
      .then(({ products }) => {
        if (!cancelled) setOwnCatalogue(products);
      })
      .catch(() => {
        if (!cancelled) setOwnCatalogue([]);
      });
    return () => {
      cancelled = true;
    };
  }, [partner]);

  useEffect(() => {
    if (!partner) return;
    const next: Record<string, boolean> = {};
    Object.entries(partner.catalogue ?? {}).forEach(([itemId, available]) => {
      if (!available) next[itemId] = true;
    });
    setDisabled(next);
    setOnline(partner.isOnline);
  }, [partner]);

  const stats = useMemo(() => {
    const delivered = orders.filter((order) => order.status === 'delivered');
    return {
      newOrders: orders.filter((order) => order.status === 'new').length,
      inProgress: orders.filter((order) =>
        ['accepted', 'preparing', 'ready', 'picked'].includes(order.status),
      ).length,
      delivered: delivered.length,
      revenue: delivered.reduce((sum, order) => sum + order.amount, 0),
      earnings: delivered.reduce((sum, order) => sum + order.payout, 0),
      ready: orders.filter((order) => order.status === 'ready').length,
      picked: orders.filter((order) => order.status === 'picked').length,
    };
  }, [orders]);

  const activeTrip = orders.find((order) => order.status === 'picked') ?? null;

  /* Stream the rider's GPS to the server while a delivery is on the way. */
  useEffect(() => {
    if (!shareLocation || !activeTrip) return;
    if (!('geolocation' in navigator)) {
      setLocationError('This browser cannot share live location.');
      return;
    }

    let lastSent = 0;
    const watch = navigator.geolocation.watchPosition(
      (position) => {
        const now = Date.now();
        if (now - lastSent < 4000) return;
        lastSent = now;
        void foodApi
          .sendLocation(activeTrip.id, position.coords.latitude, position.coords.longitude)
          .catch(() => undefined);
      },
      (err) => setLocationError(err.message || 'Location permission denied.'),
      { enableHighAccuracy: true, maximumAge: 3000, timeout: 15000 },
    );

    return () => navigator.geolocation.clearWatch(watch);
  }, [shareLocation, activeTrip]);

  /* Restaurant partners manage the menu the API stores on their account. */
  const restaurantMenu = partner?.menu ?? [];

  /* The store's own catalogue: seeded demo stores keep their list, newly registered
     store partners sell the starter essentials shown to customers. */
  const storeCatalogue = useMemo(() => {
    if (!partner || partner.role !== 'store') return [];
    if (ownCatalogue.length > 0) return ownCatalogue;
    const storeId =
      martStores.find((store) => store.name.toLowerCase() === partner.businessName.toLowerCase())
        ?.id ?? partnerStoreId(partner.id);
    const listed = martProducts.filter((product) => product.storeId === storeId);
    return listed.length > 0 ? listed : starterCatalogue(storeId);
  }, [partner, martStores, martProducts, ownCatalogue]);

  if (authLoading) {
    return (
      <div className="container empty-page">
        <h2>Loading your dashboard…</h2>
        <p>Verifying your partner session with the Order Machi API.</p>
      </div>
    );
  }
  if (!partner) return <Navigate to={`/partner/${role}`} replace />;
  if (partner.role !== role) return <Navigate to={`/dashboard/${partner.role}`} replace />;

  const nextAction = (order: PartnerOrder): { label: string; next: OrderStatus } | null => {
    if (isRider) {
      if (order.status === 'ready') return { label: 'Pick up order', next: 'picked' };
      if (order.status === 'picked') return { label: 'Mark delivered', next: 'delivered' };
      return null;
    }
    if (order.status === 'new') {
      return role === 'restaurant'
        ? { label: 'Accept order', next: 'accepted' }
        : { label: 'Start packing', next: 'preparing' };
    }
    if (order.status === 'accepted') return { label: 'Start preparing', next: 'preparing' };
    if (order.status === 'preparing') return { label: 'Mark ready', next: 'ready' };
    return null;
  };

  const advanceOrder = async (order: PartnerOrder, next: OrderStatus) => {
    try {
      const result = await foodApi.updateOrderStatus(order.id, next);
      setOrders((prev) =>
        prev.map((entry) => (entry.id === order.id ? toPartnerOrder(result.order) : entry)),
      );
      showToast(`${order.id} updated to ${statusLabel[next]}`);
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Could not update the order');
    }
  };

  const toggleItem = async (itemId: string, currentlyAvailable: boolean) => {
    const nextAvailable = !currentlyAvailable;
    setDisabled((prev) => ({ ...prev, [itemId]: !nextAvailable }));
    try {
      await foodApi.updateCatalogue(itemId, nextAvailable);
      updatePartner({
        catalogue: { ...partner.catalogue, [itemId]: nextAvailable },
      });
    } catch (error) {
      setDisabled((prev) => ({ ...prev, [itemId]: !currentlyAvailable }));
      showToast(error instanceof Error ? error.message : 'Could not update availability');
    }
  };

  const savePrice = async () => {
    if (!editingPrice) return;
    const price = Number(editingPrice.price);
    const mrp = Number(editingPrice.mrp);
    if (!Number.isInteger(price) || !Number.isInteger(mrp) || price < 1 || mrp < price) {
      showToast('Enter a whole-number price, with MRP at least equal to it');
      return;
    }

    setSavingPrice(true);
    try {
      const { product } = await foodApi.updateCataloguePrice(editingPrice.sku, { price, mrp });
      setOwnCatalogue((prev) => prev.map((item) => (item.id === product.id ? product : item)));
      setEditingPrice(null);
      showToast(`${product.name} price updated`);
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Could not update the price');
    } finally {
      setSavingPrice(false);
    }
  };

  const toggleOnline = async (next: boolean) => {
    setOnline(next);
    try {
      await foodApi.setAvailability(next);
      updatePartner({ isOnline: next });
      showToast(next ? 'You are online' : 'You are offline');
    } catch (error) {
      setOnline(!next);
      showToast(error instanceof Error ? error.message : 'Could not update availability');
    }
  };

  const roleMeta = partnerRoles.find((entry) => entry.id === role);
  const tabLabels: Record<Tab, string> = {
    overview: 'Overview',
    orders: 'Orders',
    catalogue: role === 'rider' ? 'Earnings' : role === 'store' ? 'Catalogue' : 'Menu',
  };

  const statusClass: Record<OrderStatus, string> = {
    new: 'status-new',
    accepted: 'status-progress',
    preparing: 'status-progress',
    ready: 'status-ready',
    picked: 'status-progress',
    delivered: 'status-delivered',
    cancelled: 'status-danger',
  };

  return (
    <div className="dashboard">
      <div className="container">
        <div className="dash-top">
          <div>
            <button type="button" className="link-button" onClick={() => navigate('/')}>
              ← Back to Order Machi
            </button>
            <h1>{partner.businessName}</h1>
            <p className="dash-sub">
              {roleMeta?.title} · {partner.name} · {partner.city}
              <span className={`dash-online${online ? ' is-online' : ''}`}>
                {online ? 'Online' : 'Offline'}
              </span>
            </p>
          </div>
          <div className="dash-top-actions">
            <button type="button" className="btn-outline" onClick={() => void loadOrders()}>
              Refresh
            </button>
            <label className="veg-toggle dash-online-toggle">
              <input
                type="checkbox"
                checked={online}
                onChange={(event) => void toggleOnline(event.target.checked)}
              />
              <span className="veg-toggle-track">
                <span className="veg-toggle-thumb" />
              </span>
              <span className="veg-toggle-label">
                {isRider
                  ? online
                    ? 'Accepting orders'
                    : 'Offline'
                  : online
                    ? 'Open for orders'
                    : 'Closed'}
              </span>
            </label>
            <button type="button" className="btn-outline" onClick={partnerSignOut}>
              Sign out
            </button>
          </div>
        </div>

        {ordersError && (
          <p className="dash-demo">
            <strong>Could not reach the API.</strong> {ordersError}{' '}
            <button type="button" className="link-button" onClick={() => void loadOrders()}>
              Retry
            </button>
          </p>
        )}

        <div className="dash-tabs">
          {(Object.keys(tabLabels) as Tab[]).map((entry) => (
            <button
              key={entry}
              type="button"
              className={`dash-tab${tab === entry ? ' is-active' : ''}`}
              onClick={() => setTab(entry)}
            >
              {tabLabels[entry]}
            </button>
          ))}
        </div>

        {tab === 'overview' && (
          <>
            <div className="dash-stats">
              {isRider ? (
                <>
                  <div className="stat-card">
                    <span>Ready for pickup</span>
                    <strong>{stats.ready}</strong>
                    <small>Nearby restaurants &amp; stores</small>
                  </div>
                  <div className="stat-card">
                    <span>Out for delivery</span>
                    <strong>{stats.picked}</strong>
                    <small>Active trips</small>
                  </div>
                  <div className="stat-card">
                    <span>Delivered</span>
                    <strong>{stats.delivered}</strong>
                    <small>Completed trips</small>
                  </div>
                  <div className="stat-card stat-highlight">
                    <span>Total earnings</span>
                    <strong>₹{stats.earnings}</strong>
                    <small>From delivered orders</small>
                  </div>
                </>
              ) : (
                <>
                  <div className="stat-card">
                    <span>New orders</span>
                    <strong>{stats.newOrders}</strong>
                    <small>Waiting for your response</small>
                  </div>
                  <div className="stat-card">
                    <span>{role === 'restaurant' ? 'In kitchen' : 'Being packed'}</span>
                    <strong>{stats.inProgress}</strong>
                    <small>Accepted and in progress</small>
                  </div>
                  <div className="stat-card">
                    <span>Delivered</span>
                    <strong>{stats.delivered}</strong>
                    <small>Completed orders</small>
                  </div>
                  <div className="stat-card stat-highlight">
                    <span>Revenue</span>
                    <strong>₹{stats.revenue}</strong>
                    <small>From delivered orders</small>
                  </div>
                </>
              )}
            </div>

            <div className="dash-columns">
              <section className="panel">
                <div className="panel-head">
                  <h2>Recent orders</h2>
                  <button type="button" className="link-button" onClick={() => setTab('orders')}>
                    View all
                  </button>
                </div>
                {ordersLoading ? (
                  <p className="dash-footnote">Loading orders…</p>
                ) : (
                  <OrdersTable
                    orders={orders.slice(0, 5)}
                    nextAction={nextAction}
                    onAdvance={(order, next) => void advanceOrder(order, next)}
                    statusClass={statusClass}
                    role={role}
                  />
                )}
              </section>

              <section className="panel">
                <div className="panel-head">
                  <h2>{isRider ? 'Your performance' : 'Store health'}</h2>
                </div>
                {isRider ? (
                  <ul className="health-list">
                    <li>
                      <span>Acceptance rate</span>
                      <strong>96%</strong>
                    </li>
                    <li>
                      <span>On-time delivery</span>
                      <strong>92%</strong>
                    </li>
                    <li>
                      <span>Customer rating</span>
                      <strong className="health-rating">
                        {partner.rating.toFixed(1)} <StarIcon width={11} height={11} />
                      </strong>
                    </li>
                    <li>
                      <span>Paid per delivery</span>
                      <strong>₹28 – ₹45</strong>
                    </li>
                  </ul>
                ) : (
                  <ul className="health-list">
                    <li>
                      <span>Menu items live</span>
                      <strong>
                        {role === 'restaurant' ? restaurantMenu.length : storeCatalogue.length}
                      </strong>
                    </li>
                    <li>
                      <span>Out of stock</span>
                      <strong>{Object.values(disabled).filter(Boolean).length}</strong>
                    </li>
                    <li>
                      <span>City</span>
                      <strong>{partner.city}</strong>
                    </li>
                    <li>
                      <span>Customer rating</span>
                      <strong className="health-rating">
                        {partner.rating.toFixed(1)} <StarIcon width={11} height={11} />
                      </strong>
                    </li>
                  </ul>
                )}
                <button
                  type="button"
                  className="btn-outline btn-block"
                  onClick={() => setTab('catalogue')}
                >
                  {isRider ? 'View earnings' : role === 'store' ? 'Manage catalogue' : 'Manage menu'}
                </button>
              </section>
            </div>

            {isRider && (
              <section className="panel live-panel">
                <div className="panel-head">
                  <h2>Live location</h2>
                  <span className="result-count">
                    {activeTrip ? activeTrip.id : 'No active trip'}
                  </span>
                </div>
                <p className="dash-footnote">
                  Turn this on when you are out for delivery. The customer sees your position update
                  on their tracking page every few seconds. Sharing stops as soon as you switch it
                  off.
                </p>
                <label className="veg-toggle dash-online-toggle">
                  <input
                    type="checkbox"
                    checked={shareLocation}
                    disabled={!activeTrip}
                    onChange={(event) => {
                      setLocationError('');
                      setShareLocation(event.target.checked);
                    }}
                  />
                  <span className="veg-toggle-track">
                    <span className="veg-toggle-thumb" />
                  </span>
                  <span className="veg-toggle-label">
                    {!activeTrip
                      ? 'Pick up an order to share location'
                      : shareLocation
                        ? 'Sharing live location'
                        : 'Share live location'}
                  </span>
                </label>
                {shareLocation && activeTrip && (
                  <Link className="section-link" to={`/track/${activeTrip.id}`}>
                    Open customer tracking view <ArrowRightIcon width={14} height={14} />
                  </Link>
                )}
                {locationError && <p className="form-error">{locationError}</p>}
              </section>
            )}
          </>
        )}

        {tab === 'orders' && (
          <section className="panel">
            <div className="panel-head">
              <h2>{isRider ? 'Delivery requests' : 'Orders'}</h2>
              <span className="result-count">
                {ordersLoading ? 'Loading…' : `${orders.length} orders`}
              </span>
            </div>
            {ordersLoading ? (
              <p className="dash-footnote">Loading orders from the server…</p>
            ) : (
              <OrdersTable
                orders={orders}
                nextAction={nextAction}
                onAdvance={(order, next) => void advanceOrder(order, next)}
                statusClass={statusClass}
                role={role}
              />
            )}
          </section>
        )}

        {tab === 'catalogue' && (
          <section className="panel">
            {role === 'rider' ? (
              <>
                <div className="panel-head">
                  <h2>Earnings</h2>
                  <span className="result-count">₹{stats.earnings} earned</span>
                </div>
                <ul className="earnings-list">
                  {orders.map((order) => (
                    <li key={order.id}>
                      <div>
                        <h4>{order.id}</h4>
                        <p>
                          {order.vendor} → {order.customer} · {order.city}
                        </p>
                      </div>
                      <span>{statusLabel[order.status]}</span>
                      <strong>₹{order.payout}</strong>
                    </li>
                  ))}
                </ul>
                <div className="earnings-total">
                  <span>Total paid out</span>
                  <strong>₹{stats.earnings}</strong>
                </div>
                <p className="dash-footnote">
                  Payouts are settled to your registered bank account every Monday.
                </p>
              </>
            ) : role === 'store' ? (
              <>
                <div className="panel-head">
                  <h2>Catalogue</h2>
                  <span className="result-count">{storeCatalogue.length} products</span>
                </div>
                <div className="catalogue-list">
                  {storeCatalogue.map((product) => {
                    const available = !disabled[product.id];
                    return (
                      <div className="catalogue-row" key={product.id}>
                        <span className="catalogue-emoji" aria-hidden="true">
                          {product.emoji}
                        </span>
                        <div>
                          <h4>{product.name}</h4>
                          <p>
                            {product.category} · {product.unit}
                          </p>
                        </div>
                        {editingPrice?.sku === product.id ? (
                          <div className="price-editor">
                            <label>
                              Price
                              <input
                                type="number"
                                min={1}
                                value={editingPrice.price}
                                onChange={(event) =>
                                  setEditingPrice({ ...editingPrice, price: event.target.value })
                                }
                                aria-label={`Selling price for ${product.name}`}
                              />
                            </label>
                            <label>
                              MRP
                              <input
                                type="number"
                                min={1}
                                value={editingPrice.mrp}
                                onChange={(event) =>
                                  setEditingPrice({ ...editingPrice, mrp: event.target.value })
                                }
                                aria-label={`MRP for ${product.name}`}
                              />
                            </label>
                            <button
                              type="button"
                              className="btn-small"
                              onClick={() => void savePrice()}
                              disabled={savingPrice}
                            >
                              {savingPrice ? 'Saving…' : 'Save'}
                            </button>
                            <button
                              type="button"
                              className="link-button"
                              onClick={() => setEditingPrice(null)}
                              disabled={savingPrice}
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <div className="catalogue-price">
                            <strong>₹{product.price}</strong>
                            <button
                              type="button"
                              className="link-button"
                              onClick={() =>
                                setEditingPrice({
                                  sku: product.id,
                                  price: String(product.price),
                                  mrp: String(product.mrp),
                                })
                              }
                            >
                              Edit price
                            </button>
                          </div>
                        )}
                        <label className="stock-toggle">
                          <input
                            type="checkbox"
                            checked={available}
                            onChange={() => void toggleItem(product.id, available)}
                          />
                          <span>{available ? 'In stock' : 'Out of stock'}</span>
                        </label>
                      </div>
                    );
                  })}
                </div>
              </>
            ) : (
              <>
                <div className="panel-head">
                  <h2>{partner.businessName} menu</h2>
                  <span className="result-count">{restaurantMenu.length} items</span>
                </div>
                {restaurantMenu.length === 0 && (
                  <p className="dash-footnote">Your menu is being prepared and will appear here.</p>
                )}
                <div className="catalogue-list">
                  {restaurantMenu.map((item) => {
                    const available = !disabled[item.id];
                    return (
                      <div className="catalogue-row" key={item.id}>
                        <span className={`veg-dot${item.veg ? ' is-veg' : ' is-nonveg'}`}>
                          <span />
                        </span>
                        <div>
                          <h4>{item.name}</h4>
                          <p>{item.category}</p>
                        </div>
                        <strong>₹{item.price}</strong>
                        <label className="stock-toggle">
                          <input
                            type="checkbox"
                            checked={available}
                            onChange={() => void toggleItem(item.id, available)}
                          />
                          <span>{available ? 'Available' : 'Not available'}</span>
                        </label>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </section>
        )}

        <div className="dash-footer">
          <Link to="/" className="section-link">
            Back to storefront <ArrowRightIcon width={14} height={14} />
          </Link>
          <span>
            <TruckIcon width={14} height={14} /> Service area: Dharmapuri · Salem · Krishnagiri
          </span>
        </div>
      </div>
    </div>
  );
}

function OrdersTable({
  orders,
  nextAction,
  onAdvance,
  statusClass,
  role,
}: {
  orders: PartnerOrder[];
  nextAction: (order: PartnerOrder) => { label: string; next: OrderStatus } | null;
  onAdvance: (order: PartnerOrder, next: OrderStatus) => void;
  statusClass: Record<OrderStatus, string>;
  role: PartnerRole;
}) {
  if (orders.length === 0) {
    return <p className="dash-footnote">No orders yet. New customer orders will appear here.</p>;
  }

  return (
    <div className="table-wrap">
      <table className="orders-table">
        <thead>
          <tr>
            <th>Order</th>
            <th>{role === 'rider' ? 'Trip' : 'Customer'}</th>
            <th>Items</th>
            <th>{role === 'rider' ? 'Payout' : 'Amount'}</th>
            <th>Status</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {orders.map((order) => {
            const action = nextAction(order);
            return (
              <tr key={order.id}>
                <td>
                  <strong>{order.id}</strong>
                  <small>{order.placedAt}</small>
                </td>
                <td>
                  {role === 'rider' ? (
                    <>
                      <strong>
                        {order.vendor} → {order.customer}
                      </strong>
                      <small>{order.address}</small>
                    </>
                  ) : (
                    <>
                      <strong>{order.customer}</strong>
                      <small>{order.vendor}</small>
                    </>
                  )}
                </td>
                <td>{order.items}</td>
                <td>₹{role === 'rider' ? order.payout : order.amount}</td>
                <td>
                  <span className={`order-status ${statusClass[order.status]}`}>
                    {statusLabel[order.status]}
                  </span>
                </td>
                <td>
                  {action ? (
                    <button type="button" className="btn-small" onClick={() => onAdvance(order, action.next)}>
                      {action.label}
                    </button>
                  ) : (
                    <span className="dash-muted">—</span>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
