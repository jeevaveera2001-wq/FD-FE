import { useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { servicePlaces } from '../data';
import { CheckIcon, CloseIcon, MapPinIcon, PercentIcon } from '../icons';
import { useStore } from '../store';

function useBodyLock(locked: boolean) {
  useEffect(() => {
    if (!locked) return;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, [locked]);
}

export function LocationModal() {
  const { locationOpen, setLocationOpen, setLocation, location, showToast } = useStore();
  const [query, setQuery] = useState('');
  useBodyLock(locationOpen);

  useEffect(() => {
    if (locationOpen) setQuery('');
  }, [locationOpen]);

  const places = useMemo(() => {
    if (!query.trim()) return servicePlaces;
    const needle = query.trim().toLowerCase();
    return servicePlaces.filter((place) => place.toLowerCase().includes(needle));
  }, [query]);

  if (!locationOpen) return null;

  return (
    <div className="modal-root">
      <div className="modal-overlay" onClick={() => setLocationOpen(false)} />
      <div className="modal location-modal" role="dialog" aria-modal="true" aria-label="Choose delivery location">
        <header className="modal-head">
          <h2>Choose delivery location</h2>
          <button
            type="button"
            className="icon-button"
            onClick={() => setLocationOpen(false)}
            aria-label="Close"
          >
            <CloseIcon width={20} height={20} />
          </button>
        </header>

        <div className="modal-body">
          <input
            className="modal-input"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search for area, street name.."
            autoFocus
          />

          <button
            type="button"
            className="current-location"
            onClick={() => {
              if (!navigator.geolocation) {
                showToast('Location is not supported on this browser');
                return;
              }
              navigator.geolocation.getCurrentPosition(
                () => setLocation('Current location, Bengaluru'),
                () => showToast('Location access denied. Pick an area below.'),
                { timeout: 8000 },
              );
            }}
          >
            <MapPinIcon width={17} height={17} />
                          <span>
              <strong>Use my current location</strong>
              <small>Dharmapuri, Salem &amp; Krishnagiri only</small>
            </span>
          </button>

          <p className="modal-section-title">Saved addresses</p>
          <ul className="place-list">
            {places.slice(0, 8).map((place) => (
              <li key={place}>
                <button
                  type="button"
                  className={`place-item${place === location ? ' is-active' : ''}`}
                  onClick={() => {
                    setLocation(place);
                    showToast(`Delivering to ${place}`);
                  }}
                >
                  <MapPinIcon width={16} height={16} />
                  <span>{place}</span>
                  {place === location && <CheckIcon width={16} height={16} />}
                </button>
              </li>
            ))}
            {places.length === 0 && <li className="place-empty">No matching area found.</li>}
          </ul>
        </div>
      </div>
    </div>
  );
}

export function LoginModal() {
  const {
    loginOpen,
    setLoginOpen,
    user,
    customerLogin,
    customerSignup,
    customerSignOut,
  } = useStore();
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  useBodyLock(loginOpen);

  useEffect(() => {
    if (!loginOpen) return;
    setMode('login');
    setPhone('');
    setPassword('');
    setName('');
    setError('');
    setSubmitting(false);
  }, [loginOpen]);

  if (!loginOpen) return null;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setError('');
    const result =
      mode === 'login'
        ? await customerLogin(phone, password)
        : await customerSignup(name.trim(), phone, password);
    setSubmitting(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setLoginOpen(false);
  };

  return (
    <div className="modal-root">
      <div className="modal-overlay" onClick={() => setLoginOpen(false)} />
      <div className="modal login-modal" role="dialog" aria-modal="true" aria-label="Sign in">
        <header className="modal-head">
          <h2>{user ? 'Your account' : 'Login or Sign up'}</h2>
          <button
            type="button"
            className="icon-button"
            onClick={() => setLoginOpen(false)}
            aria-label="Close"
          >
            <CloseIcon width={20} height={20} />
          </button>
        </header>

        {user ? (
          <div className="modal-body account-panel">
            <div className="avatar">{user.name.charAt(0).toUpperCase()}</div>
            <h3>{user.name}</h3>
            <p>+91 {user.phone}</p>
            <div className="account-perks">
              <span>
                <PercentIcon width={15} height={15} /> Exclusive offers
              </span>
              <span>
                <CheckIcon width={15} height={15} /> Faster checkout
              </span>
            </div>
            <Link
              className="btn-primary btn-block"
              to="/orders"
              onClick={() => setLoginOpen(false)}
            >
              My Orders
            </Link>
            <button
              type="button"
              className="btn-outline btn-block account-signout"
              onClick={customerSignOut}
            >
              Sign out
            </button>
          </div>
        ) : (
          <div className="modal-body">
            <p className="login-lead">
              {mode === 'login'
                ? 'Sign in with your phone number and password to order and track deliveries.'
                : 'Create an Order Machi account with your phone number. It takes a few seconds.'}
            </p>
            <form className="login-form" onSubmit={(event) => void submit(event)}>
              {mode === 'signup' && (
                <input
                  className="modal-input"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Your name"
                  autoComplete="name"
                  minLength={2}
                  required
                  autoFocus
                />
              )}
              <div className="phone-field">
                <span>+91</span>
                <input
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  value={phone}
                  onChange={(event) => setPhone(event.target.value.replace(/\D/g, ''))}
                  placeholder="Phone number"
                  autoComplete="tel"
                  required
                  autoFocus={mode === 'login'}
                />
              </div>
              <input
                className="modal-input"
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Password"
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                minLength={6}
                required
              />
              {error && <p className="form-error">{error}</p>}
              <button
                type="submit"
                className="btn-primary btn-block"
                disabled={
                  submitting ||
                  phone.length !== 10 ||
                  password.length < 6 ||
                  (mode === 'signup' && name.trim().length < 2)
                }
              >
                {submitting ? 'Please wait…' : mode === 'login' ? 'Login' : 'Create account'}
              </button>
            </form>
            <button
              type="button"
              className="link-button login-switch"
              onClick={() => {
                setMode(mode === 'login' ? 'signup' : 'login');
                setError('');
              }}
            >
              {mode === 'login'
                ? 'New to Order Machi? Create an account'
                : 'Already have an account? Sign in'}
            </button>
            <p className="login-terms">
              By continuing, you agree to our Terms of Service and Privacy Policy.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

export function Toast({ message }: { message: string }) {
  return (
    <div className="toast" role="status">
      {message}
    </div>
  );
}
