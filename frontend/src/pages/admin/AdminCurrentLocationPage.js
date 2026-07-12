import { Navigation, Crosshair, MapPin } from 'lucide-react';
import AppLayout from '../../components/layout/AppLayout';
import GeoMap from '../../components/map/GeoMap';
import { useGeolocation } from '../../hooks/useGeolocation';
import api from '../../api/client';
import { useEffect } from 'react';

export default function AdminCurrentLocationPage() {
  const { position, error, loading, refresh } = useGeolocation(true);

  useEffect(() => {
    if (!position) return;
    api
      .put('/auth/location', {
        latitude: position.latitude,
        longitude: position.longitude,
      })
      .catch(() => {});
  }, [position]);

  return (
    <AppLayout
      title="Current Location"
      subtitle="Track your admin GPS position for geo-fence alignment"
      actions={
        <button className="btn btn-primary" onClick={refresh} disabled={loading}>
          <Navigation size={16} />
          {loading ? 'Locating…' : 'Current Location'}
        </button>
      }
    >
      {error && <div className="alert alert-error mb-2">{error}</div>}
      {!error && loading && (
        <div className="alert alert-info mb-2">Requesting browser location permission…</div>
      )}

      <div className="split-2">
        <div className="card" style={{ padding: '1.1rem' }}>
          <div className="row-between mb-2">
            <h3>Live map</h3>
            {position && (
              <span className="badge badge-teal">
                <MapPin size={12} /> Tracking
              </span>
            )}
          </div>
          <GeoMap userPosition={position} height={440} zoom={position ? 16 : 5} />
        </div>

        <div className="stack">
          <div className="card" style={{ padding: '1.2rem' }}>
            <h3>Coordinates</h3>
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
              <p className="muted mt-2">Click Current Location to capture your GPS position.</p>
            )}
            <button className="btn btn-primary w-full mt-2" onClick={refresh}>
              <Crosshair size={16} /> Refresh current location
            </button>
          </div>
          <div className="card" style={{ padding: '1.2rem' }}>
            <h3>Tip</h3>
            <p className="muted mt-1 text-sm">
              Use this position when placing geo-fences so access zones match your campus or office
              coordinates. Document Upload and Geo-Fence Setup also include a Current Location button.
            </p>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
