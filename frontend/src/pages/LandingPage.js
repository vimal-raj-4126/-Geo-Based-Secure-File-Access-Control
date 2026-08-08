import { Link } from 'react-router-dom';
import { Shield, MapPinned, LockKeyhole, Eye, ArrowUpRight, Radio } from 'lucide-react';
import { PROJECT_TAGLINE } from '../constants/brand';
import BrandTitle from '../components/BrandTitle';
import WorldGlobe from '../components/visuals/WorldGlobe';
import WorldMapScene from '../components/visuals/WorldMapScene';
import { useAuth } from '../context/AuthContext';

export default function LandingPage() {
  const { hasAdminSession, hasUserSession } = useAuth();

  return (
    <div className="landing">
      <div className="landing-sky" aria-hidden="true" />
      <nav className="landing-nav glass-nav">
        <div className="brand">
          <div className="brand-mark">
            <Shield size={20} color="#fff" />
          </div>
          <BrandTitle variant="nav" showTagline />
        </div>
        <div className="row wrap nav-actions">
          {hasUserSession ? (
            <Link className="btn btn-ghost" to="/app">Open User Console</Link>
          ) : (
            <Link className="btn btn-ghost" to="/login">User Login</Link>
          )}
          {hasAdminSession ? (
            <Link className="btn btn-secondary" to="/admin">Open Admin</Link>
          ) : (
            <Link className="btn btn-secondary" to="/admin/login">Admin</Link>
          )}
          <Link className="btn btn-primary" to="/signup">Get Started</Link>
        </div>
      </nav>

      <section className="landing-hero landing-hero-globe">
        <div className="hero-stage">
          <WorldGlobe size="xl" className="hero-globe" />
          <div className="orbit-copy float-a">Geo fence live</div>
          <div className="orbit-copy float-b">Presence verified</div>
          <div className="orbit-copy float-c">Access locked</div>
        </div>
        <div className="hero-content">
          <p className="hero-kicker">Global presence · Local unlock</p>
          <BrandTitle variant="hero" />
          <p className="hero-lead">
            Secure files stay sealed until the viewer is physically inside the approved location.
            One system for geo-fences, role access, and live audit trails.
          </p>
          <div className="hero-actions">
            <Link className="btn btn-primary btn-glow" to="/signup">
              Create secure account <ArrowUpRight size={16} />
            </Link>
            <Link className="btn btn-secondary" to="/login">Access documents</Link>
          </div>
        </div>
      </section>

      <section className="section section-map-band">
        <div className="map-band-card reveal">
          <div className="map-band-copy">
            <p className="hero-kicker">Worldwide coverage</p>
            <h2>Presence checked against the map before every unlock</h2>
            <p>
              {PROJECT_TAGLINE}. Routes, pins, and fences stay visible to admins while users only see
              what their location allows.
            </p>
          </div>
          <WorldMapScene className="map-band-visual" />
        </div>
      </section>

      <section className="section section-features">
        <div className="section-head reveal">
          <h2>Built for location-aware security</h2>
          <p>
            Combine interactive street maps, precise radius controls, and dual Admin/User sessions
            so both consoles can stay signed in from the same browser.
          </p>
        </div>
        <div className="feature-row">
          <article className="card feature reveal d1">
            <div className="icon"><MapPinned size={20} /></div>
            <h3>Interactive geo-fence</h3>
            <p className="muted mt-1">
              Pin any street location and set access radius in kilometers, meters, or centimeters.
            </p>
          </article>
          <article className="card feature reveal d2">
            <div className="icon"><LockKeyhole size={20} /></div>
            <h3>Presence-gated unlock</h3>
            <p className="muted mt-1">
              Files stay locked until the user’s live GPS position falls inside the fence.
            </p>
          </article>
          <article className="card feature reveal d3">
            <div className="icon"><Eye size={20} /></div>
            <h3>Access intelligence</h3>
            <p className="muted mt-1">
              Track views, denials, and activity with admin analytics and history logs.
            </p>
          </article>
          <article className="card feature reveal d4">
            <div className="icon"><Radio size={20} /></div>
            <h3>Dual live sessions</h3>
            <p className="muted mt-1">
              Keep Admin and User signed in together in one browser—switch consoles without conflict.
            </p>
          </article>
        </div>
      </section>
    </div>
  );
}
