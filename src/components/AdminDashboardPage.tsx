import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  adminApi,
  getAdminToken,
  setAdminToken,
  type AdminOrder,
  type AdminOverview,
  type AdminPartner,
  type AdminProfile,
} from '../api';
import { statusLabel, type OrderStatus, type PartnerRole } from '../partnerData';

type Tab = 'overview' | 'vendors' | 'orders';

const roleLabel: Record<PartnerRole, string> = {
  restaurant: 'Restaurant',
  store: 'Store',
  rider: 'Rider',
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

const money = (value: number) => `₹${value.toLocaleString('en-IN')}`;

export default function AdminDashboardPage() {
  const navigate = useNavigate();
  const [admin, setAdmin] = useState<AdminProfile | null>(null);
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [partners, setPartners] = useState<AdminPartner[]>([]);
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [tab, setTab] = useState<Tab>('overview');
  const [roleFilter, setRoleFilter] = useState<PartnerRole | 'all'>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!getAdminToken()) {
      navigate('/admin', { replace: true });
      return;
    }
    setLoading(true);
    setError('');
    try {
      const me = await adminApi.me();
      setAdmin(me.admin);
      const [nextOverview, partnerList, orderList] = await Promise.all([
        adminApi.overview(),
        adminApi.partners(roleFilter === 'all' ? undefined : roleFilter),
        adminApi.orders(),
      ]);
      setOverview(nextOverview);
      setPartners(partnerList.partners);
      setOrders(orderList.orders);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load admin data');
    } finally {
      setLoading(false);
    }
  }, [navigate, roleFilter]);

  useEffect(() => {
    void load();
  }, [load]);

  const signOut = () => {
    setAdminToken(null);
    navigate('/admin', { replace: true });
  };

  const togglePartner = async (partner: AdminPartner) => {
    setBusyId(partner.id);
    try {
      const { partner: updated } = await adminApi.setPartnerStatus(partner.id, !partner.isActive);
      setPartners((prev) =>
        prev.map((entry) => (entry.id === updated.id ? { ...entry, isActive: updated.isActive } : entry)),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update the account');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="admin-shell">
      <aside className="admin-side">
        <span className="admin-brand">Order Machi Admin</span>
        <nav className="admin-nav">
          {(
            [
              ['overview', 'Overview'],
              ['vendors', 'Vendors & riders'],
              ['orders', 'Orders'],
            ] as [Tab, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              className={`admin-nav-item${tab === id ? ' is-active' : ''}`}
              onClick={() => setTab(id)}
            >
              {label}
            </button>
          ))}
        </nav>
        <div className="admin-side-foot">
          <span>{admin ? admin.name : 'Admin'}</span>
          <small>{admin?.role === 'super_admin' ? 'Super admin' : 'Admin'}</small>
          <button type="button" className="btn-outline btn-block" onClick={signOut}>
            Sign out
          </button>
        </div>
      </aside>

      <main className="admin-main">
        <header className="admin-head">
          <div>
            <h1>{tab === 'overview' ? 'Platform overview' : tab === 'vendors' ? 'Vendors & riders' : 'All orders'}</h1>
            <p>Dharmapuri · Salem · Krishnagiri</p>
          </div>
          <button type="button" className="btn-outline" onClick={() => void load()} disabled={loading}>
            {loading ? 'Refreshing…' : 'Refresh'}
          </button>
        </header>

        {error && (
          <p className="dash-demo">
            <strong>API error.</strong> {error}
          </p>
        )}

        {!overview ? (
          <p className="dash-footnote">{loading ? 'Loading platform data…' : 'No data available.'}</p>
        ) : (
          <>
            {tab === 'overview' && (
              <>
                <div className="admin-stats">
                  <div className="admin-stat">
                    <span>Customers</span>
                    <strong>{overview.customers}</strong>
                    <small>Registered accounts</small>
                  </div>
                  <div className="admin-stat">
                    <span>Vendors & riders</span>
                    <strong>{overview.partners.total}</strong>
                    <small>{overview.partners.active} active</small>
                  </div>
                  <div className="admin-stat">
                    <span>Orders</span>
                    <strong>{overview.orders.total}</strong>
                    <small>{overview.orders.today} today</small>
                  </div>
                  <div className="admin-stat admin-stat-accent">
                    <span>Platform revenue</span>
                    <strong>{money(overview.revenue.total)}</strong>
                    <small>{money(overview.revenue.today)} today</small>
                  </div>
                </div>

                <div className="admin-grid">
                  <section className="panel">
                    <div className="panel-head">
                      <h2>Network</h2>
                    </div>
                    <ul className="health-list">
                      <li>
                        <span>Restaurants</span>
                        <strong>{overview.partners.restaurant}</strong>
                      </li>
                      <li>
                        <span>Stores</span>
                        <strong>{overview.partners.store}</strong>
                      </li>
                      <li>
                        <span>Delivery partners</span>
                        <strong>{overview.partners.rider}</strong>
                      </li>
                      <li>
                        <span>Active accounts</span>
                        <strong>{overview.partners.active}</strong>
                      </li>
                    </ul>
                  </section>

                  <section className="panel">
                    <div className="panel-head">
                      <h2>Orders</h2>
                    </div>
                    <ul className="health-list">
                      <li>
                        <span>Active</span>
                        <strong>{overview.orders.active}</strong>
                      </li>
                      <li>
                        <span>Completed</span>
                        <strong>{overview.orders.completed}</strong>
                      </li>
                      <li>
                        <span>Cancelled</span>
                        <strong>{overview.orders.cancelled}</strong>
                      </li>
                      <li>
                        <span>Today</span>
                        <strong>{overview.orders.today}</strong>
                      </li>
                    </ul>
                  </section>

                  <section className="panel">
                    <div className="panel-head">
                      <h2>Money</h2>
                      <span className="result-count">18% commission</span>
                    </div>
                    <ul className="health-list">
                      <li>
                        <span>Delivered value</span>
                        <strong>{money(overview.revenue.total)}</strong>
                      </li>
                      <li>
                        <span>Commission</span>
                        <strong>{money(overview.revenue.commission)}</strong>
                      </li>
                      <li>
                        <span>Rider payouts</span>
                        <strong>{money(overview.revenue.payouts)}</strong>
                      </li>
                      <li>
                        <span>Today</span>
                        <strong>{money(overview.revenue.today)}</strong>
                      </li>
                    </ul>
                  </section>
                </div>

                <section className="panel admin-panel">
                  <div className="panel-head">
                    <h2>Latest orders</h2>
                    <button type="button" className="link-button" onClick={() => setTab('orders')}>
                      View all
                    </button>
                  </div>
                  <OrdersTable orders={overview.recentOrders} />
                </section>
              </>
            )}

            {tab === 'vendors' && (
              <section className="panel admin-panel">
                <div className="panel-head">
                  <h2>Partner accounts</h2>
                  <div className="admin-filters">
                    {(['all', 'restaurant', 'store', 'rider'] as const).map((role) => (
                      <button
                        key={role}
                        type="button"
                        className={`admin-chip${roleFilter === role ? ' is-active' : ''}`}
                        onClick={() => setRoleFilter(role)}
                      >
                        {role === 'all' ? 'All' : roleLabel[role]}
                      </button>
                    ))}
                  </div>
                </div>

                {partners.length === 0 ? (
                  <p className="dash-footnote">No partner accounts yet.</p>
                ) : (
                  <div className="table-wrap">
                    <table className="orders-table">
                      <thead>
                        <tr>
                          <th>Business</th>
                          <th>Role</th>
                          <th>City</th>
                          <th>Orders</th>
                          <th>Revenue</th>
                          <th>Status</th>
                          <th />
                        </tr>
                      </thead>
                      <tbody>
                        {partners.map((partner) => (
                          <tr key={partner.id}>
                            <td>
                              <strong>{partner.businessName}</strong>
                              <small>
                                {partner.name} · {partner.phone}
                              </small>
                            </td>
                            <td>{roleLabel[partner.role]}</td>
                            <td>{partner.city}</td>
                            <td>{partner.orders}</td>
                            <td>{money(partner.revenue)}</td>
                            <td>
                              <span
                                className={`order-status ${partner.isActive ? 'status-delivered' : 'status-danger'}`}
                              >
                                {partner.isActive ? 'Active' : 'Suspended'}
                              </span>
                            </td>
                            <td>
                              <button
                                type="button"
                                className="btn-small"
                                disabled={busyId === partner.id}
                                onClick={() => void togglePartner(partner)}
                              >
                                {busyId === partner.id
                                  ? 'Saving…'
                                  : partner.isActive
                                    ? 'Suspend'
                                    : 'Activate'}
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            )}

            {tab === 'orders' && (
              <section className="panel admin-panel">
                <div className="panel-head">
                  <h2>All orders</h2>
                  <span className="result-count">{orders.length} orders</span>
                </div>
                <OrdersTable orders={orders} />
              </section>
            )}
          </>
        )}
      </main>
    </div>
  );
}

function OrdersTable({ orders }: { orders: AdminOrder[] }) {
  if (orders.length === 0) {
    return <p className="dash-footnote">No orders yet.</p>;
  }

  return (
    <div className="table-wrap">
      <table className="orders-table">
        <thead>
          <tr>
            <th>Order</th>
            <th>Type</th>
            <th>Vendor</th>
            <th>Customer</th>
            <th>City</th>
            <th>Amount</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {orders.map((order) => (
            <tr key={order.id}>
              <td>
                <strong>{order.id}</strong>
                <small>{new Date(order.placedAt).toLocaleString('en-IN')}</small>
              </td>
              <td>{order.kind === 'mart' ? 'Instamart' : 'Food'}</td>
              <td>{order.vendor}</td>
              <td>{order.customer}</td>
              <td>{order.city}</td>
              <td>{money(order.amount)}</td>
              <td>
                <span className={`order-status ${statusClass[order.status]}`}>
                  {statusLabel[order.status]}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
