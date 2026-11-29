import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { cities } from '../data';
import { partnerRoles, type PartnerRole } from '../partnerData';
import { ArrowRightIcon } from '../icons';
import { useStore } from '../store';

const isRole = (value: string | undefined): value is PartnerRole =>
  value === 'restaurant' || value === 'store' || value === 'rider';

export default function PartnerPage() {
  const { role: roleParam } = useParams();
  const [searchParams] = useSearchParams();
  const {
    partner,
    authLoading,
    partnerSignup,
    partnerLogin,
    partnerSignOut,
    showToast,
  } = useStore();
  const navigate = useNavigate();
  const role: PartnerRole = isRole(roleParam) ? roleParam : 'rider';
  const roleMeta = partnerRoles.find((entry) => entry.id === role);
  const [mode, setMode] = useState<'signup' | 'login'>(
    searchParams.get('mode') === 'signup' ? 'signup' : 'login',
  );
  const [name, setName] = useState('');
  const [business, setBusiness] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [city, setCity] = useState<string>('Salem');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  const submitSignup = async (event: FormEvent) => {
    event.preventDefault();
    if (name.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (role !== 'rider' && business.trim().length < 2) {
      setError('Please enter your restaurant or store name.');
      return;
    }
    if (!/^[6-9]\d{9}$/.test(phone)) {
      setError('Enter a valid 10 digit Indian mobile number.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setPending(true);
    setError('');
    const result = await partnerSignup({
      role,
      name: name.trim(),
      businessName: role === 'rider' ? 'Independent rider' : business.trim(),
      phone,
      city,
      password,
    });
    setPending(false);

    if (!result.ok) {
      setError(result.error);
      return;
    }
    showToast('Welcome to your partner dashboard');
    navigate(`/dashboard/${result.partner.role}`);
  };

  const submitLogin = async (event: FormEvent) => {
    event.preventDefault();
    if (!/^[6-9]\d{9}$/.test(phone)) {
      setError('Enter the 10 digit mobile number you registered with.');
      return;
    }
    if (password.length < 6) {
      setError('Enter your account password.');
      return;
    }

    setPending(true);
    setError('');
    const result = await partnerLogin(phone, password);
    setPending(false);

    if (!result.ok) {
      setError(result.error);
      return;
    }
    showToast('Signed in successfully');
    navigate(`/dashboard/${result.partner.role}`);
  };

  if (!isRole(roleParam)) return <Navigate to="/partner/rider" replace />;

  if (authLoading) {
    return (
      <div className="container partner-page">
        <p className="dash-footnote">Checking your partner session…</p>
      </div>
    );
  }

  if (partner) {
    return (
      <div className="container partner-page">
        <div className="partner-signed">
          <span className="partner-signed-icon">🎉</span>
          <h1>You're already signed in</h1>
          <p>
            {partner.name} · {partner.businessName} · {partner.city}
          </p>
          <div className="partner-signed-actions">
            <Link className="btn-primary" to={`/dashboard/${partner.role}`}>
              Go to dashboard <ArrowRightIcon width={16} height={16} />
            </Link>
            <button type="button" className="btn-outline" onClick={partnerSignOut}>
              Sign out
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container partner-page">
      <header className="partner-hero">
        <span className="mart-promo-tag">{roleMeta?.title.toUpperCase()} PORTAL</span>
        <h1>{roleMeta?.title} sign in</h1>
        <p>
          {roleMeta?.tagline} Serving Dharmapuri, Salem and Krishnagiri. This portal link belongs to
          your business — bookmark it for future sign-ins.
        </p>
        <div className="partner-cities">
          {cities.map((entry) => (
            <span key={entry}>📍 {entry}</span>
          ))}
        </div>
      </header>

      <div className="partner-form-wrap">
        <div className="partner-form-head">
          <h2>{mode === 'signup' ? 'Create your partner account' : 'Sign in to your dashboard'}</h2>
          <div className="partner-mode-switch">
            <button
              type="button"
              className={mode === 'signup' ? 'is-active' : ''}
              onClick={() => {
                setMode('signup');
                setError('');
              }}
            >
              New account
            </button>
            <button
              type="button"
              className={mode === 'login' ? 'is-active' : ''}
              onClick={() => {
                setMode('login');
                setError('');
              }}
            >
              Sign in
            </button>
          </div>
        </div>

        {mode === 'signup' ? (
          <form className="partner-form" onSubmit={submitSignup}>
            <div className="form-grid">
              <label>
                Your name
                <input
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Full name"
                  required
                />
              </label>
              {role !== 'rider' && (
                <label>
                  {role === 'restaurant' ? 'Restaurant name' : 'Store name'}
                  <input
                    value={business}
                    onChange={(event) => setBusiness(event.target.value)}
                    placeholder={role === 'restaurant' ? 'e.g. Kumar Mess' : 'e.g. Salem Daily Mart'}
                    required
                  />
                </label>
              )}
              <label>
                Mobile number
                <div className="phone-field partner-phone">
                  <span>+91</span>
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    value={phone}
                    onChange={(event) => setPhone(event.target.value.replace(/\D/g, ''))}
                    placeholder="10 digit number"
                    required
                  />
                </div>
              </label>
              <label>
                Password
                <input
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Minimum 6 characters"
                  autoComplete="new-password"
                  required
                />
              </label>
              <label>
                City
                <select value={city} onChange={(event) => setCity(event.target.value)}>
                  {cities.map((entry) => (
                    <option key={entry} value={entry}>
                      {entry}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            {error && <p className="form-error">{error}</p>}
            <button type="submit" className="btn-primary btn-block" disabled={pending}>
              {pending ? 'Creating account…' : `Create ${roleMeta?.title.toLowerCase()} account`}
            </button>
            <p className="login-terms">
              Your account and orders are saved on the Order Machi server, so you can sign in from any
              device.
            </p>
          </form>
        ) : (
          <form className="partner-form" onSubmit={submitLogin}>
            <label>
              Registered mobile number
              <div className="phone-field partner-phone">
                <span>+91</span>
                <input
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  value={phone}
                  onChange={(event) => setPhone(event.target.value.replace(/\D/g, ''))}
                  placeholder="10 digit number"
                  required
                />
              </div>
            </label>
            <label>
              Password
              <input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Your password"
                autoComplete="current-password"
                required
              />
            </label>
            {error && <p className="form-error">{error}</p>}
            <button type="submit" className="btn-primary btn-block" disabled={pending}>
              {pending ? 'Signing in…' : 'Sign in to dashboard'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
