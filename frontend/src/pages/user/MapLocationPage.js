import AppLayout from '../../components/layout/AppLayout';
import GeoMap from '../../components/map/GeoMap';
import { useGeolocation } from '../../hooks/useGeolocation';
import { Navigation, Crosshair } from 'lucide-react';
import { useEffect, useState } from 'react';
import api from '../../api/client';

export default function MapLocationPage() {
  const { position, error, loading, refresh } = useGeolocation();
  const [documents, setDocuments] = useState([]);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    api.get('/documents').then(({ data }) => {
      setDocuments(data.documents || []);
      if (data.documents?.[0]) setSelected(data.documents[0]);
    });
  }, []);

  useEffect(() => {
    if (position) {
      api.put('/auth/location', {
        latitude: position.latitude,
        longitude: position.longitude,
      }).catch(() => {});
    }
  }, [position]);

  return (
    <AppLayout
      title="Map Location"
      subtitle="Track your position against document geo-fences"
      actions={
        <button className="btn btn-primary" onClick={refresh}>
          <Navigation size={16} /> Update GPS
        </button>
      }
    >
      {error && <div className="alert alert-error mb-2">{error}</div>}
      {loading && <div className="alert alert-info mb-2">Requesting precise location permission…</div>}

      <div className="split-2">
        <div className="card" style={{ padding: '1rem' }}>
          <GeoMap
            userPosition={position}
            fence={selected?.geoFence}
            height={480}
          />
        </div>
        <div className="stack">
          <div className="card" style={{ padding: '1.1rem' }}>
            <h3>Current coordinates</h3>
            {position ? (
              <div className="stack mt-2">
                <div className="file-chip">
                  <span>Latitude</span>
                  <strong className="mono">{position.latitude.toFixed(6)}</strong>
                </div>
                <div className="file-chip">
                  <span>Longitude</span>
                  <strong className="mono">{position.longitude.toFixed(6)}</strong>
                </div>
                <div className="file-chip">
                  <span>Accuracy</span>
                  <strong>±{Math.round(position.accuracy)} m</strong>
                </div>
              </div>
            ) : (
              <p className="muted mt-2">Waiting for browser geolocation…</p>
            )}
          </div>

          <div className="card" style={{ padding: '1.1rem' }}>
            <h3>Overlay geo-fence</h3>
            <div className="stack mt-2">
              {documents.map((doc) => (
                <button
                  key={doc._id}
                  className={`btn ${selected?._id === doc._id ? 'btn-primary' : 'btn-secondary'} w-full`}
                  onClick={() => setSelected(doc)}
                >
                  <Crosshair size={15} /> {doc.title}
                </button>
              ))}
              {!documents.length && <p className="muted">No fences available.</p>}
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
