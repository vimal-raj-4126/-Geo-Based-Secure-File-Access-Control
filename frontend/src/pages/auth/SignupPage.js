import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Shield } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function SignupPage() {
  const { signup } = useAuth();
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
      navigate('/app');
    } catch (err) {
      setError(err.response?.data?.message || 'Signup failed');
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
            <h1 style={{ fontSize: '2.4rem', maxWidth: 420 }}>Create your secure access identity</h1>
            <p style={{ opacity: 0.85, marginTop: 12, maxWidth: 420 }}>
              Join the platform and open assigned documents only inside approved geo-fences.
            </p>
          </div>
        </div>
      </div>
      <div className="auth-panel">
        <form className="card auth-card" onSubmit={onSubmit}>
          <h1>Sign up</h1>
          <p className="sub">Create a user account to access location-locked documents</p>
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
            <div className="field">
              <label>Password</label>
              <input type="password" required minLength={6} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
            </div>
            <div className="field">
              <label>Phone</label>
              <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
            <div className="field">
              <label>Organization</label>
              <input value={form.organization} onChange={(e) => setForm({ ...form, organization: e.target.value })} />
            </div>
            <button className="btn btn-primary w-full" disabled={busy}>
              {busy ? 'Creating account…' : 'Create account'}
            </button>
          </div>
          <p className="muted text-sm mt-2">
            Already registered? <Link to="/login">Sign in</Link>
          </p>
        </form>
      </div>
    </div>
  );
}
