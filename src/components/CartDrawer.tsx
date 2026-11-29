import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRightIcon, CloseIcon, MinusIcon, PlusIcon, ShieldIcon, TruckIcon } from '../icons';
import { useStore } from '../store';
import BillDetails from './BillDetails';

export default function CartDrawer() {
  const {
    cartOpen,
    setCartOpen,
    cartRestaurant,
    cartLines,
    addItem,
    decrementItem,
    removeItem,
    cartCount,
    toPay,
    location,
    user,
  } = useStore();
  const navigate = useNavigate();

  useEffect(() => {
    if (!cartOpen) return;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, [cartOpen]);

  if (!cartOpen) return null;

  const close = () => setCartOpen(false);

  return (
    <div className="drawer-root">
      <div className="drawer-overlay" onClick={close} />
      <aside className="drawer" role="dialog" aria-modal="true" aria-label="Your cart">
        <header className="drawer-head">
          <h2>Cart</h2>
          <button type="button" className="icon-button" onClick={close} aria-label="Close cart">
            <CloseIcon width={20} height={20} />
          </button>
        </header>

        {cartLines.length === 0 || !cartRestaurant ? (
          <div className="drawer-empty">
            <div className="empty-plate" aria-hidden="true">
              🍽️
            </div>
            <h3>Your cart is empty</h3>
            <p>You can go ahead and explore restaurants around you.</p>
            <button
              type="button"
              className="btn-primary"
              onClick={() => {
                close();
                navigate('/');
              }}
            >
              Browse restaurants
            </button>
          </div>
        ) : (
          <>
            <div className="drawer-body">
              <div className="drawer-rest">
                <div>
                  <h3>{cartRestaurant.name}</h3>
                  <p>
                    {cartRestaurant.area} • {cartRestaurant.deliveryTime} mins
                  </p>
                </div>
                <Link
                  to={`/restaurant/${cartRestaurant.id}`}
                  onClick={close}
                  className="drawer-add-more"
                >
                  Add more
                </Link>
              </div>

              <ul className="drawer-items">
                {cartLines.map(({ item, qty }) => (
                  <li key={item.id} className="drawer-item">
                    <span className={`veg-dot${item.veg ? ' is-veg' : ' is-nonveg'}`}>
                      <span />
                    </span>
                    <div className="drawer-item-copy">
                      <h4>{item.name}</h4>
                      <p>₹{item.price}</p>
                      <button type="button" className="link-button" onClick={() => removeItem(item.id)}>
                        Remove
                      </button>
                    </div>
                    <div className="stepper stepper-sm">
                      <button
                        type="button"
                        onClick={() => decrementItem(item.id)}
                        aria-label={`Remove one ${item.name}`}
                      >
                        <MinusIcon width={12} height={12} />
                      </button>
                      <span>{qty}</span>
                      <button
                        type="button"
                        onClick={() => addItem(cartRestaurant.id, item.id)}
                        aria-label={`Add one ${item.name}`}
                      >
                        <PlusIcon width={12} height={12} />
                      </button>
                    </div>
                    <span className="drawer-item-total">₹{item.price * qty}</span>
                  </li>
                ))}
              </ul>

              <div className="drawer-note">
                <span className="drawer-note-icon">
                  <ShieldIcon width={16} height={16} />
                </span>
                <p>
                  Any restaurant request? We will try our best to deliver your order as per your
                  instructions.
                </p>
              </div>

              <div className="drawer-address">
                <TruckIcon width={16} height={16} />
                <div>
                  <p>Delivering to {user ? user.name.split(' ')[0] : 'you'}</p>
                  <span>{location}</span>
                </div>
              </div>

              <BillDetails />
            </div>

            <footer className="drawer-foot">
              <div className="tips-row">
                <span>{cartCount} item{cartCount > 1 ? 's' : ''} • ₹{toPay}</span>
                <span className="tips-add">Taxes included</span>
              </div>
              <button
                type="button"
                className="btn-primary btn-block"
                onClick={() => {
                  close();
                  navigate('/checkout');
                }}
              >
                Proceed to checkout <ArrowRightIcon width={16} height={16} />
              </button>
            </footer>
          </>
        )}
      </aside>
    </div>
  );
}
