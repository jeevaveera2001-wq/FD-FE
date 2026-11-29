import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { foodApi, getCustomerToken } from '../api';
import { ArrowRightIcon, CheckIcon, CloseIcon, MinusIcon, PlusIcon } from '../icons';
import { useStore } from '../store';

type Placed = { id: string; total: number; count: number; eta: number };

export default function MartCartDrawer() {
  const {
    martOpen,
    setMartOpen,
    martLines,
    martItemTotal,
    martDeliveryFee,
    martHandlingFee,
    martGst,
    martToPay,
    addMartItem,
    decrementMartItem,
    removeMartItem,
    clearMartCart,
    martVendor,
    martCity,
    location,
    addresses,
    user,
  } = useStore();
  const navigate = useNavigate();
  const [placed, setPlaced] = useState<Placed | null>(null);
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!martOpen) return;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, [martOpen]);

  useEffect(() => {
    if (martOpen) setPlaced(null);
  }, [martOpen]);

  if (!martOpen) return null;

  const close = () => setMartOpen(false);

  const checkout = async () => {
    setPlacing(true);
    setError('');
    try {
      const { order } = await foodApi.createOrder(
        {
          kind: 'mart',
          vendor: martVendor,
          customerName: user?.name ?? 'Guest customer',
          customerPhone: user?.phone,
          address: addresses[0] ? `${addresses[0].line}, ${addresses[0].area}` : location,
          city: martCity,
          items: martLines.map(({ product, qty }) => ({
            name: product.name,
            qty,
            price: product.price,
          })),
        },
        getCustomerToken(),
      );
      setPlaced({ id: order.id, total: order.amount, count: order.items, eta: 15 });
      clearMartCart();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not place the order');
    } finally {
      setPlacing(false);
    }
  };

  return (
    <div className="drawer-root">
      <div className="drawer-overlay" onClick={close} />
      <aside className="drawer" role="dialog" aria-modal="true" aria-label="Instamart cart">
        <header className="drawer-head">
          <h2>Instamart cart</h2>
          <button type="button" className="icon-button" onClick={close} aria-label="Close cart">
            <CloseIcon width={20} height={20} />
          </button>
        </header>

        {placed ? (
          <div className="drawer-empty mart-success">
            <span className="success-check">
              <CheckIcon width={26} height={26} />
            </span>
            <h3>Order placed</h3>
            <p>
              {placed.count} item{placed.count > 1 ? 's' : ''} • ₹{placed.total}
            </p>
            <p>Order ID {placed.id}</p>
            <span className="mart-eta">Arriving in about {placed.eta} minutes</span>
            <button
              type="button"
              className="btn-primary"
              onClick={() => {
                close();
                navigate(`/track/${placed.id}`);
              }}
            >
              Track order live
            </button>
            <button
              type="button"
              className="link-button"
              onClick={() => {
                close();
                navigate('/instamart');
              }}
            >
              Continue shopping
            </button>
          </div>
        ) : martLines.length === 0 ? (
          <div className="drawer-empty">
            <div className="empty-plate" aria-hidden="true">
              🛒
            </div>
            <h3>Your Instamart cart is empty</h3>
            <p>Add groceries, vegetables or medicines from nearby stores.</p>
            <button
              type="button"
              className="btn-primary"
              onClick={() => {
                close();
                navigate('/instamart');
              }}
            >
              Start shopping
            </button>
          </div>
        ) : (
          <>
            <div className="drawer-body">
              <div className="drawer-address">
                <span aria-hidden="true">📍</span>
                <div>
                  <p>Delivering in 15 minutes</p>
                  <span>{addresses[0] ? `${addresses[0].line}, ${addresses[0].area}` : location}</span>
                </div>
              </div>

              <ul className="drawer-items">
                {martLines.map(({ product, qty }) => (
                  <li key={product.id} className="drawer-item">
                    <span className="mart-line-emoji" aria-hidden="true">
                      {product.emoji}
                    </span>
                    <div className="drawer-item-copy">
                      <h4>{product.name}</h4>
                      <p>
                        {product.unit} • ₹{product.price}
                      </p>
                      <button
                        type="button"
                        className="link-button"
                        onClick={() => removeMartItem(product.id)}
                      >
                        Remove
                      </button>
                    </div>
                    <div className="stepper stepper-sm">
                      <button
                        type="button"
                        onClick={() => decrementMartItem(product.id)}
                        aria-label={`Remove one ${product.name}`}
                      >
                        <MinusIcon width={12} height={12} />
                      </button>
                      <span>{qty}</span>
                      <button
                        type="button"
                        onClick={() => addMartItem(product.id)}
                        aria-label={`Add one ${product.name}`}
                      >
                        <PlusIcon width={12} height={12} />
                      </button>
                    </div>
                    <span className="drawer-item-total">₹{product.price * qty}</span>
                  </li>
                ))}
              </ul>

              <div className="bill">
                <h4>Bill details</h4>
                <div className="bill-row">
                  <span>Item total</span>
                  <span>₹{martItemTotal}</span>
                </div>
                <div className="bill-row">
                  <span>Delivery fee</span>
                  <span>₹{martDeliveryFee}</span>
                </div>
                <div className="bill-row">
                  <span>Handling fee</span>
                  <span>₹{martHandlingFee}</span>
                </div>
                <div className="bill-row">
                  <span>GST and charges</span>
                  <span>₹{martGst}</span>
                </div>
                <div className="bill-row bill-total">
                  <span>TO PAY</span>
                  <span>₹{martToPay}</span>
                </div>
              </div>
            </div>

            <footer className="drawer-foot">
              {error && <p className="form-error">{error}</p>}
              <button
                type="button"
                className="btn-primary btn-block"
                onClick={() => void checkout()}
                disabled={placing}
              >
                {placing ? 'Placing order…' : `Place order • ₹${martToPay}`}{' '}
                <ArrowRightIcon width={16} height={16} />
              </button>
            </footer>
          </>
        )}
      </aside>
    </div>
  );
}
