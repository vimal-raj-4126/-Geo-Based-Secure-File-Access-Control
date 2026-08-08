import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Shield } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import PasswordField from '../../components/PasswordField';
import BrandTitle from '../../components/BrandTitle';
import WorldMapScene from '../../components/visuals/WorldMapScene';

export default function LoginPage({ admin = false }) {
  const { login, hasAdminSession, hasUserSession } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    email: admin ? 'test@gamil.com' : '',
    password: admin ? '123' : '',
  });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const user = await login(form.email.trim(), form.password, admin);
      navigate(user.role === 'admin' ? '/admin' : '/app', { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Login failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={`auth-page auth-map-layout ${admin ? 'auth-admin' : 'auth-user'}`}>
      <div className="auth-visual auth-visual-map">
        <div className="auth-visual-bg" aria-hidden="true" />
        <div className="auth-visual-inner auth-visual-map-inner">
          <div className="auth-brand-row">
            <div className="brand-mark"><Shield size={20} color="#fff" /></div>
            <BrandTitle variant="compact" light />
          </div>

          <div className="auth-map-frame">
            <WorldMapScene />
          </div>

          <div className="auth-copy">
            <p className="hero-kicker">{admin ? 'Admin console' : 'User access'}</p>
            <h1>
              {admin ? 'Secure administrator entry' : 'Unlock where you stand'}
            </h1>
            <p>
              {admin
                ? 'Manage fences, documents, and live user activity from the same browser as your user session.'
                : 'Validate your location and open secured files only inside approved geo-fences.'}
            </p>
          </div>
        </div>
      </div>

      <div className="auth-panel">
        <form className="card auth-card auth-card-polished" onSubmit={onSubmit}>
          <div className="auth-card-head">
            <p className="hero-kicker dark">{admin ? 'Administrator' : 'Secure sign-in'}</p>
            <h1>{admin ? 'Admin Login' : 'Welcome back'}</h1>
            <p className="sub">
              {admin
                ? 'Sign in with administrator credentials'
                : 'Sign in to check your location and open secured files'}
            </p>
          </div>
          {error && <div className="alert alert-error">{error}</div>}
          <div className="form-stack">
            <div className="field">
              <label htmlFor="login-email">Email</label>
              <input
                id="login-email"
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder={admin ? 'test@gamil.com' : 'you@company.com'}
                autoComplete="username"
              />
            </div>
            <PasswordField
              required
              minLength={3}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              autoComplete="current-password"
            />
            <button className="btn btn-primary w-full btn-glow" disabled={busy}>
              {busy ? 'Signing in…' : 'Sign in'}
            </button>
          </div>
          <div className="auth-footer muted text-sm mt-2">
            {admin ? (
              <>
                {hasUserSession && (
                  <p className="mb-1 session-note">
                    User session is active · <Link to="/app">Open user console</Link>
                  </p>
                )}
                Need a user account? <Link to="/signup">Sign up</Link>
              </>
            ) : (
              <>
                {hasAdminSession && (
                  <p className="mb-1 session-note">
                    Admin session is active · <Link to="/admin">Open admin console</Link>
                  </p>
                )}
                No account? <Link to="/signup">Create one</Link>
                {' · '}
                <Link to="/admin/login">Admin login</Link>
              </>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
