import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { foodApi, getCustomerToken } from '../api';
import { cityOf } from '../data';
import type { Address } from '../store';
import { useStore } from '../store';
import { CheckIcon, ClockIcon, MapPinIcon, ShieldIcon, TruckIcon } from '../icons';
import BillDetails from './BillDetails';

const payments = [
  { id: 'upi', title: 'UPI', note: 'Google Pay, PhonePe, Paytm and more' },
  { id: 'card', title: 'Credit / Debit Card', note: 'Visa, Mastercard, RuPay' },
  { id: 'cod', title: 'Cash on Delivery', note: 'Pay when your order arrives' },
];

type PlacedOrder = { id: string; total: number; count: number; address: Address; eta: number };

export default function CheckoutPage() {
  const {
    cartLines,
    cartRestaurant,
    toPay,
    addresses,
    addAddress,
    updateAddress,
    removeAddress,
    clearCart,
    user,
    setLoginOpen,
    showToast,
  } = useStore();
  const navigate = useNavigate();
  const [selectedAddress, setSelectedAddress] = useState(addresses[0]?.id ?? '');
  const [payment, setPayment] = useState('upi');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ label: 'Home', line: '', area: '' });
  const [editingId, setEditingId] = useState<string | null>(null);
  const [placed, setPlaced] = useState<PlacedOrder | null>(null);
  const [placing, setPlacing] = useState(false);
  const [orderError, setOrderError] = useState('');

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, []);

  /* Keep the selection valid when the account's saved addresses load or change. */
  useEffect(() => {
    if (addresses.length === 0) {
      if (selectedAddress) setSelectedAddress('');
      return;
    }
    if (!addresses.some((address) => address.id === selectedAddress)) {
      setSelectedAddress(addresses[0].id);
    }
  }, [addresses, selectedAddress]);

  const startEdit = (address: Address) => {
    setEditingId(address.id);
    setForm({ label: address.label, line: address.line, area: address.area });
    setShowForm(true);
    setSelectedAddress(address.id);
  };

  const removeSaved = async (id: string) => {
    if (await removeAddress(id)) showToast('Address removed');
  };

  const placeOrder = async () => {
    const address = addresses.find((entry) => entry.id === selectedAddress);
    if (!address || !cartRestaurant) return;

    setPlacing(true);
    setOrderError('');
    try {
      const { order } = await foodApi.createOrder(
        {
          kind: 'food',
          vendor: cartRestaurant.name,
          customerName: user?.name ?? 'Guest customer',
          customerPhone: user?.phone,
          address: `${address.line}, ${address.area}`,
          city: address.city,
          items: cartLines.map(({ item, qty }) => ({
            id: item.id,
            name: item.name,
            qty,
            price: item.price,
          })),
        },
        getCustomerToken(),
      );

      setPlaced({
        id: order.id,
        total: order.amount,
        count: order.items,
        address,
        eta: cartRestaurant.deliveryTime,
      });
      clearCart();
      window.scrollTo({ top: 0 });
    } catch (error) {
      setOrderError(error instanceof Error ? error.message : 'Could not place the order');
    } finally {
      setPlacing(false);
    }
  };

  if (placed) {
    return (
      <div className="container order-success">
        <div className="success-card">
          <span className="success-check">
            <CheckIcon width={34} height={34} />
          </span>
          <h1>Order placed successfully</h1>
          <p className="success-sub">
            Your food is being prepared and will reach you shortly. Sit tight!
          </p>
          <div className="success-meta">
            <div>
              <span>Order ID</span>
              <strong>{placed.id}</strong>
            </div>
            <div>
              <span>Total paid</span>
              <strong>₹{placed.total}</strong>
            </div>
            <div>
              <span>Items</span>
              <strong>{placed.count}</strong>
            </div>
          </div>
          <div className="tracker">
            <div className="tracker-step is-done">
              <CheckIcon width={14} height={14} />
              <span>Order confirmed</span>
            </div>
            <div className="tracker-step is-active">
              <ClockIcon width={14} height={14} />
              <span>Preparing your food</span>
            </div>
            <div className="tracker-step">
              <TruckIcon width={14} height={14} />
              <span>Out for delivery</span>
            </div>
          </div>
          <p className="success-eta">
            Estimated delivery in <strong>{placed.eta} mins</strong>
          </p>
          <p className="success-address">
            <MapPinIcon width={15} height={15} />
            {placed.address.line}, {placed.address.area}
          </p>
          <div className="success-actions">
            <Link className="btn-primary" to={`/track/${placed.id}`}>
              Track your order live
            </Link>
            <button type="button" className="btn-outline" onClick={() => navigate('/')}>
              Order something else
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (cartLines.length === 0 || !cartRestaurant) {
    return (
      <div className="container empty-page">
        <h2>Your cart is empty</h2>
        <p>Add items from a restaurant to place an order.</p>
        <Link className="btn-primary" to="/">
          Browse restaurants
        </Link>
      </div>
    );
  }

  return (
    <div className="container checkout">
      <nav className="crumbs">
        <Link to="/">Home</Link>
        <span>/</span>
        <Link to={`/restaurant/${cartRestaurant.id}`}>{cartRestaurant.name}</Link>
        <span>/</span>
        <span>Checkout</span>
      </nav>

      <div className="checkout-grid">
        <div className="checkout-main">
          <section className="panel">
            <div className="panel-head">
              <h2>Delivery address</h2>
              <button
                type="button"
                className="link-button"
                onClick={() => {
                  setShowForm((open) => !open);
                  setEditingId(null);
                  setForm({ label: 'Home', line: '', area: '' });
                }}
              >
                {showForm ? 'Cancel' : '+ Add new address'}
              </button>
            </div>

            {showForm && (
              <form
                className="address-form"
                onSubmit={(event) => {
                  event.preventDefault();
                  if (!form.line.trim() || !form.area.trim()) return;
                  const payload = { ...form, city: cityOf(form.area) };
                  void (async () => {
                    const savedId = editingId
                      ? (await updateAddress(editingId, payload))
                        ? editingId
                        : ''
                      : await addAddress(payload);
                    if (!savedId) return;
                    setSelectedAddress(savedId);
                    setEditingId(null);
                    setForm({ label: 'Home', line: '', area: '' });
                    setShowForm(false);
                  })();
                }}
              >
                <div className="form-row">
                  {['Home', 'Work', 'Other'].map((label) => (
                    <button
                      key={label}
                      type="button"
                      className={`label-chip${form.label === label ? ' is-active' : ''}`}
                      onClick={() => setForm({ ...form, label })}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <input
                  value={form.line}
                  onChange={(event) => setForm({ ...form, line: event.target.value })}
                  placeholder="Flat / building / street"
                  required
                />
                <input
                  value={form.area}
                  onChange={(event) => setForm({ ...form, area: event.target.value })}
                  placeholder="Area, city"
                  required
                />
                <button type="submit" className="btn-primary">
                  Save address
                </button>
              </form>
            )}

            <div className="address-list">
              {addresses.map((address) => (
                <div
                  key={address.id}
                  className={`address-card${selectedAddress === address.id ? ' is-selected' : ''}`}
                  onClick={() => setSelectedAddress(address.id)}
                >
                  <input
                    type="radio"
                    name="address"
                    value={address.id}
                    checked={selectedAddress === address.id}
                    onChange={() => setSelectedAddress(address.id)}
                    aria-label={`Deliver to ${address.label}: ${address.line}`}
                  />
                  <div className="address-copy">
                    <h4>
                      {address.label}
                      <span>{user ? user.name : ''}</span>
                    </h4>
                    <p>{address.line}</p>
                    <p>{address.area}</p>
                  </div>
                  <div className="address-actions">
                    <button type="button" className="link-button" onClick={() => startEdit(address)}>
                      Edit
                    </button>
                    <button
                      type="button"
                      className="link-button address-remove"
                      onClick={() => void removeSaved(address.id)}
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>
            {addresses.length === 0 && (
              <p className="checkout-hint">Add a delivery address to continue.</p>
            )}
            {!user && (
              <button type="button" className="inline-signin" onClick={() => setLoginOpen(true)}>
                Sign in to save this address to your account
              </button>
            )}
          </section>

          <section className="panel">
            <div className="panel-head">
              <h2>Payment method</h2>
            </div>
            <div className="payment-list">
              {payments.map((method) => (
                <label
                  key={method.id}
                  className={`payment-card${payment === method.id ? ' is-selected' : ''}`}
                >
                  <input
                    type="radio"
                    name="payment"
                    value={method.id}
                    checked={payment === method.id}
                    onChange={() => setPayment(method.id)}
                  />
                  <div>
                    <h4>{method.title}</h4>
                    <p>{method.note}</p>
                  </div>
                </label>
              ))}
            </div>
            <p className="secure-note">
              <ShieldIcon width={15} height={15} /> 100% secure payments. Your card details are never
              stored.
            </p>
          </section>
        </div>

        <aside className="checkout-side">
          <div className="panel">
            <h2 className="side-title">Order summary</h2>
            <div className="summary-rest">
              <h3>{cartRestaurant.name}</h3>
              <p>{cartRestaurant.area}</p>
            </div>
            <ul className="summary-items">
              {cartLines.map(({ item, qty }) => (
                <li key={item.id}>
                  <span className={`veg-dot${item.veg ? ' is-veg' : ' is-nonveg'}`}>
                    <span />
                  </span>
                  <span className="summary-name">
                    {item.name} <small>× {qty}</small>
                  </span>
                  <span>₹{item.price * qty}</span>
                </li>
              ))}
            </ul>
            <BillDetails />
            {orderError && <p className="form-error">{orderError}</p>}
            <button
              type="button"
              className="btn-primary btn-block"
              onClick={() => void placeOrder()}
              disabled={placing || !selectedAddress}
            >
              {placing ? 'Placing order…' : `Place order • ₹${toPay}`}
            </button>
            <p className="checkout-cancel">
              Order confirmation will be sent to your registered email and phone.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
