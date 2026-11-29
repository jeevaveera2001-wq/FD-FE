import { useNavigate } from 'react-router-dom';
import { useStore } from '../store';

export default function LoginPage() {
  const { user, setLoginOpen } = useStore();
  const navigate = useNavigate();

  return (
    <div className="container login-page">
      <header className="login-hero">
        <span className="mart-promo-tag">SIGN IN</span>
        <h1>Choose how you want to continue</h1>
        <p>
          Customers order food and daily essentials. Delivery partners pick up and deliver across
          Dharmapuri, Salem and Krishnagiri.
        </p>
      </header>

      <div className="login-choices">
        <article className="login-choice">
          <span className="login-choice-emoji" aria-hidden="true">
            🍔
          </span>
          <h2>Customer</h2>
          <p>Order from restaurants and Instamart stores, and track your delivery live.</p>
          <button type="button" className="btn-primary btn-block" onClick={() => setLoginOpen(true)}>
            {user ? `Continue as ${user.name.split(' ')[0]}` : 'Continue as customer'}
          </button>
        </article>

        <article className="login-choice">
          <span className="login-choice-emoji" aria-hidden="true">
            🛵
          </span>
          <h2>Delivery partner</h2>
          <p>Take delivery trips, share your live location and track your earnings.</p>
          <button
            type="button"
            className="btn-primary btn-block"
            onClick={() => navigate('/partner/rider')}
          >
            Delivery partner login
          </button>
        </article>
      </div>

      <p className="login-note">
        Restaurant and store owner portals are private links shared with each business. Owners sign
        in from their own portal link, not from this page.
      </p>
    </div>
  );
}
