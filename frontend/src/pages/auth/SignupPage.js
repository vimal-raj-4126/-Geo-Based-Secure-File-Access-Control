import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Shield } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import PasswordField from '../../components/PasswordField';
import BrandTitle from '../../components/BrandTitle';
import WorldMapScene from '../../components/visuals/WorldMapScene';

export default function SignupPage() {
  const { signup, hasAdminSession } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    organization: '',
  });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await signup(form);
      navigate('/app', { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || 'Signup failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-page auth-map-layout auth-user">
      <div className="auth-visual auth-visual-map">
        <div className="auth-visual-bg" aria-hidden="true" />
        <div className="auth-visual-inner auth-visual-map-inner">
          <div className="auth-brand-row">
            <div className="brand-mark"><Shield size={20} color="#fff" /></div>
            <BrandTitle variant="compact" light />
          </div>
          <div className="auth-map-frame">
            <WorldMapScene dense />
          </div>
          <div className="auth-copy">
            <p className="hero-kicker">Join the network</p>
            <h1>Create your secure access identity</h1>
            <p>
              Join the platform and open assigned documents only inside approved geo-fences.
            </p>
          </div>
        </div>
      </div>
      <div className="auth-panel">
        <form className="card auth-card auth-card-polished" onSubmit={onSubmit}>
          <div className="auth-card-head">
            <p className="hero-kicker dark">New account</p>
            <h1>Sign up</h1>
            <p className="sub">Create a user account to access location-locked documents</p>
          </div>
          {error && <div className="alert alert-error">{error}</div>}
          <div className="form-stack">
            <div className="field">
              <label>Full name</label>
              <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="field">
              <label>Email</label>
              <input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
            <PasswordField
              required
              minLength={3}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              autoComplete="new-password"
            />
            <div className="field">
              <label>Phone</label>
              <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
            <div className="field">
              <label>Organization</label>
              <input value={form.organization} onChange={(e) => setForm({ ...form, organization: e.target.value })} />
            </div>
            <button className="btn btn-primary w-full btn-glow" disabled={busy}>
              {busy ? 'Creating account…' : 'Create account'}
            </button>
          </div>
          <p className="muted text-sm mt-2">
            {hasAdminSession && (
              <>
                Admin session is active · <Link to="/admin">Open admin</Link>
                {' · '}
              </>
            )}
            Already registered? <Link to="/login">Sign in</Link>
          </p>
        </form>
      </div>
    </div>
  );
}
