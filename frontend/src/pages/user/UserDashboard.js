import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FolderOpen, Lock, Unlock, MapPin, Navigation } from 'lucide-react';
import AppLayout from '../../components/layout/AppLayout';
import GeoMap from '../../components/map/GeoMap';
import api from '../../api/client';
import { useGeolocation, formatDistance } from '../../hooks/useGeolocation';
import { useAuth } from '../../context/AuthContext';

export default function UserDashboard() {
  const { user } = useAuth();
  const { position, error, loading, refresh } = useGeolocation();
  const [documents, setDocuments] = useState([]);
  const [statuses, setStatuses] = useState({});

  useEffect(() => {
    api.get('/documents').then(({ data }) => setDocuments(data.documents || []));
  }, []);

  useEffect(() => {
    if (!position || !documents.length) return;
    let cancelled = false;
    (async () => {
      const next = {};
      await Promise.all(
        documents.slice(0, 8).map(async (doc) => {
          try {
            const { data } = await api.post(`/documents/${doc._id}/check-access`, {
              latitude: position.latitude,
              longitude: position.longitude,
            });
            next[doc._id] = data;
          } catch {
            next[doc._id] = { status: 'locked', allowed: false };
          }
        })
      );
      if (!cancelled) setStatuses(next);
    })();
    return () => {
      cancelled = true;
    };
  }, [position, documents]);

  const unlocked = Object.values(statuses).filter((s) => s.allowed).length;

  return (
    <AppLayout
      title={`Hello, ${user?.name?.split(' ')[0] || 'there'}`}
      subtitle="Check your location and open documents inside approved fences"
      actions={
        <button className="btn btn-secondary" onClick={refresh}>
          <Navigation size={16} /> Refresh location
        </button>
      }
    >
      <div className="grid-stats mb-2">
        <div className="card stat-card">
          <div className="label">Assigned documents</div>
          <div className="value">{documents.length}</div>
        </div>
        <div className="card stat-card">
          <div className="label">Currently unlocked</div>
          <div className="value">{unlocked}</div>
        </div>
        <div className="card stat-card">
          <div className="label">Location accuracy</div>
          <div className="value" style={{ fontSize: '1.3rem' }}>
            {position ? `±${Math.round(position.accuracy)}m` : '—'}
          </div>
        </div>
        <div className="card stat-card">
          <div className="label">GPS status</div>
          <div className="value" style={{ fontSize: '1.2rem' }}>
            {loading ? 'Locating…' : error ? 'Denied' : 'Active'}
          </div>
        </div>
      </div>

      <div className="split-2">
        <div className="card" style={{ padding: '1rem' }}>
          <div className="row-between mb-2">
            <h3>Live map</h3>
            {position && (
              <span className="badge badge-teal">
                <MapPin size={12} /> {position.latitude.toFixed(5)}, {position.longitude.toFixed(5)}
              </span>
            )}
          </div>
          {error && <div className="alert alert-error mb-2">{error}</div>}
          <GeoMap userPosition={position} height={360} zoom={position ? 15 : 5} />
        </div>

        <div className="card" style={{ padding: '1rem' }}>
          <div className="row-between mb-2">
            <h3>Document status</h3>
            <Link className="btn btn-primary" to="/app/documents">
              <FolderOpen size={16} /> Open vault
            </Link>
          </div>
          <div className="stack">
            {documents.length === 0 && <p className="muted">No documents assigned yet.</p>}
            {documents.slice(0, 6).map((doc) => {
              const st = statuses[doc._id];
              const unlockedDoc = st?.allowed;
              return (
                <div className="file-chip" key={doc._id}>
                  <div>
                    <strong>{doc.title}</strong>
                    <div className="muted text-sm">
                      {doc.geoFence?.addressLabel || 'Mapped location'}
                      {st?.distanceMeters != null && ` · ${formatDistance(st.distanceMeters)} away`}
                    </div>
                  </div>
                  <span className={`status-pill ${unlockedDoc ? 'unlocked' : 'locked'}`}>
                    {unlockedDoc ? <Unlock size={14} /> : <Lock size={14} />}
                    {unlockedDoc ? 'Unlocked' : 'Locked'}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
