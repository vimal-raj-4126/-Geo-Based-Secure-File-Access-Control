import { Link } from 'react-router-dom';
import { Shield, MapPinned, LockKeyhole, Eye } from 'lucide-react';

export default function LandingPage() {
  return (
    <div className="landing">
      <nav className="landing-nav">
        <div className="brand" style={{ color: 'var(--ink)' }}>
          <div className="brand-mark">
            <Shield size={20} color="#fff" />
          </div>
          <div>
            <strong style={{ color: 'var(--ink)' }}>Geo Lock Files</strong>
            <span style={{ color: 'var(--ink-soft)' }}>Location-based document security</span>
          </div>
        </div>
        <div className="row wrap">
          <Link className="btn btn-ghost" to="/login">User Login</Link>
          <Link className="btn btn-secondary" to="/admin/login">Admin</Link>
          <Link className="btn btn-primary" to="/signup">Get Started</Link>
        </div>
      </nav>

      <section className="landing-hero">
        <div className="hero-content">
          <div className="brand-hero">Geo Lock Files</div>
          <p>
            Open sensitive documents only when you are physically inside the approved location.
            Enterprise-grade geo-fencing for PDF, Office files, images, and notes.
          </p>
          <div className="hero-actions">
            <Link className="btn btn-primary" to="/signup">Create secure account</Link>
            <Link className="btn btn-secondary" to="/login">Access documents</Link>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <h2>Built for location-aware security</h2>
          <p>
            Combine interactive street maps, precise radius controls, and role-based dashboards
            to keep files locked until presence is verified.
          </p>
        </div>
        <div className="feature-row">
          <article className="card feature">
            <div className="icon"><MapPinned size={20} /></div>
            <h3>Interactive geo-fence</h3>
            <p className="muted mt-1">
              Pin any street location and set access radius in kilometers, meters, or centimeters.
            </p>
          </article>
          <article className="card feature">
            <div className="icon"><LockKeyhole size={20} /></div>
            <h3>Presence-gated unlock</h3>
            <p className="muted mt-1">
              Files stay locked until the user’s live GPS position falls inside the fence.
            </p>
          </article>
          <article className="card feature">
            <div className="icon"><Eye size={20} /></div>
            <h3>Access intelligence</h3>
            <p className="muted mt-1">
              Track views, denials, and activity with admin analytics and history logs.
            </p>
          </article>
        </div>
      </section>
    </div>
  );
}
