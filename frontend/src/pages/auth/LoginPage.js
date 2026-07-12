import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Shield } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function LoginPage({ admin = false }) {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const user = await login(form.email, form.password, admin);
      navigate(user.role === 'admin' ? '/admin' : '/app');
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-visual">
        <div className="auth-visual-inner">
          <div className="row">
            <div className="brand-mark"><Shield size={20} color="#fff" /></div>
            <strong>Geo Lock Files</strong>
          </div>
          <div>
            <h1 style={{ fontSize: '2.4rem', maxWidth: 420 }}>
              {admin ? 'Administrator secure console' : 'Unlock documents where you stand'}
            </h1>
            <p style={{ opacity: 0.85, marginTop: 12, maxWidth: 420 }}>
              Session-protected access with role-based controls and live location validation.
            </p>
          </div>
        </div>
      </div>
      <div className="auth-panel">
        <form className="card auth-card" onSubmit={onSubmit}>
          <h1>{admin ? 'Admin Login' : 'Welcome back'}</h1>
          <p className="sub">
            {admin
              ? 'Sign in with administrator credentials'
              : 'Sign in to check your location and open secured files'}
          </p>
          {error && <div className="alert alert-error">{error}</div>}
          <div className="form-stack">
            <div className="field">
              <label>Email</label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder={admin ? 'admin@geolock.com' : 'you@company.com'}
              />
            </div>
            <div className="field">
              <label>Password</label>
              <input
                type="password"
                required
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="••••••••"
              />
            </div>
            <button className="btn btn-primary w-full" disabled={busy}>
              {busy ? 'Signing in…' : 'Sign in'}
            </button>
          </div>
          <p className="muted text-sm mt-2">
            {admin ? (
              <>Need a user account? <Link to="/signup">Sign up</Link></>
            ) : (
              <>
                No account? <Link to="/signup">Create one</Link>
                {' · '}
                <Link to="/admin/login">Admin login</Link>
              </>
            )}
          </p>
        </form>
      </div>
    </div>
  );
}
