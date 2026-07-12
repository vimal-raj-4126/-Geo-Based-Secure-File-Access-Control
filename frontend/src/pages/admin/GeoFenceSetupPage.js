import { useEffect, useState } from 'react';
import { Navigation } from 'lucide-react';
import AppLayout from '../../components/layout/AppLayout';
import GeoMap from '../../components/map/GeoMap';
import api from '../../api/client';
import { useGeolocation } from '../../hooks/useGeolocation';

export default function GeoFenceSetupPage() {
  const [documents, setDocuments] = useState([]);
  const [selectedId, setSelectedId] = useState('');
  const [form, setForm] = useState({
    latitude: 28.6139,
    longitude: 77.209,
    addressLabel: '',
    radiusValue: 50,
    radiusUnit: 'M',
  });
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const { position, error: geoError, loading: geoLoading, refresh } = useGeolocation(false, { auto: false });

  const load = async () => {
    const { data } = await api.get('/documents');
    setDocuments(data.documents || []);
  };

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    const doc = documents.find((d) => d._id === selectedId);
    if (!doc) return;
    setForm({
      latitude: doc.geoFence.latitude,
      longitude: doc.geoFence.longitude,
      addressLabel: doc.geoFence.addressLabel || '',
      radiusValue: doc.geoFence.radiusValue,
      radiusUnit: doc.geoFence.radiusUnit,
    });
  }, [selectedId, documents]);

  useEffect(() => {
    if (!position) return;
    setForm((f) => ({
      ...f,
      latitude: position.latitude,
      longitude: position.longitude,
      addressLabel: f.addressLabel || 'Admin current location',
    }));
  }, [position]);

  const save = async (e) => {
    e.preventDefault();
    if (!selectedId) return;
    setError('');
    setMessage('');
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, v));
      await api.put(`/documents/${selectedId}`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setMessage('Geo-fence updated');
      load();
    } catch (err) {
      setError(err.response?.data?.message || 'Update failed');
    }
  };

  return (
    <AppLayout
      title="Geo-Fence Setup"
      subtitle="Tune map pins and access radius for each package"
      actions={
        <button className="btn btn-primary" type="button" onClick={refresh} disabled={geoLoading}>
          <Navigation size={16} />
          {geoLoading ? 'Locating…' : 'Current Location'}
        </button>
      }
    >
      {error && <div className="alert alert-error mb-2">{error}</div>}
      {geoError && <div className="alert alert-error mb-2">{geoError}</div>}
      {message && <div className="alert alert-success mb-2">{message}</div>}

      <div className="split-2">
        <form className="card" style={{ padding: '1.2rem' }} onSubmit={save}>
          <div className="form-stack">
            <div className="field">
              <label>Document package</label>
              <select required value={selectedId} onChange={(e) => setSelectedId(e.target.value)}>
                <option value="">Select document</option>
                {documents.map((d) => (
                  <option key={d._id} value={d._id}>{d.title}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>Location label</label>
              <input
                value={form.addressLabel}
                onChange={(e) => setForm({ ...form, addressLabel: e.target.value })}
              />
            </div>
            <div className="row wrap">
              <div className="field" style={{ flex: 1 }}>
                <label>Radius</label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={form.radiusValue}
                  onChange={(e) => setForm({ ...form, radiusValue: e.target.value })}
                />
              </div>
              <div className="field" style={{ width: 120 }}>
                <label>Unit</label>
                <select
                  value={form.radiusUnit}
                  onChange={(e) => setForm({ ...form, radiusUnit: e.target.value })}
                >
                  <option value="KM">KM</option>
                  <option value="M">M</option>
                  <option value="CM">CM</option>
                </select>
              </div>
            </div>
            <div className="alert alert-info">
              Click the street map or use Current Location to set the fence center. Radius supports KM, M, and CM.
            </div>
            <button className="btn btn-primary" disabled={!selectedId}>Save geo-fence</button>
          </div>
        </form>

        <div className="card" style={{ padding: '1.1rem' }}>
          <GeoMap
            pickable={!!selectedId}
            userPosition={position}
            fence={{
              latitude: Number(form.latitude),
              longitude: Number(form.longitude),
              radiusValue: form.radiusValue,
              radiusUnit: form.radiusUnit,
            }}
            onPick={({ latitude, longitude }) =>
              setForm((f) => ({ ...f, latitude, longitude }))
            }
            height={460}
          />
        </div>
      </div>
    </AppLayout>
  );
}
