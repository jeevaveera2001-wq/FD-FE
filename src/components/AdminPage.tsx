import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { adminApi, getAdminToken, setAdminToken } from '../api';

export default function AdminPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0 });
    if (getAdminToken()) navigate('/admin/dashboard', { replace: true });
  }, [navigate]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setPending(true);
    setError('');
    try {
      const { token } = await adminApi.login(email.trim(), password);
      setAdminToken(token);
      navigate('/admin/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not sign in');
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="container admin-login">
      <div className="admin-login-card">
        <span className="mart-promo-tag">ORDER MACHI ADMIN</span>
        <h1>Platform control centre</h1>
        <p>
          Super admin access covers customers, restaurants, stores, delivery partners, orders and
          settlements across Dharmapuri, Salem and Krishnagiri.
        </p>

        <form className="admin-form" onSubmit={submit}>
          <label>
            Email
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="admin@order-machi.in"
              autoComplete="username"
              required
            />
          </label>
          <label>
            Password
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Your admin password"
              autoComplete="current-password"
              minLength={8}
              required
            />
          </label>
          {error && <p className="form-error">{error}</p>}
          <button type="submit" className="btn-primary btn-block" disabled={pending}>
            {pending ? 'Signing in…' : 'Sign in to admin'}
          </button>
        </form>
      </div>
    </div>
  );
}
