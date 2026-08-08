import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Trash2, MapPinned, Navigation } from 'lucide-react';
import AppLayout from '../../components/layout/AppLayout';
import FileDropzone from '../../components/documents/FileDropzone';
import GeoMap from '../../components/map/GeoMap';
import api from '../../api/client';
import { useGeolocation } from '../../hooks/useGeolocation';

export default function DocumentManagementPage() {
  const [documents, setDocuments] = useState([]);
  const [users, setUsers] = useState([]);
  const [files, setFiles] = useState([]);
  const [textBoxes, setTextBoxes] = useState([{ title: 'Note 1', content: '' }]);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const { position, error: geoError, loading: geoLoading, refresh } = useGeolocation(false, { auto: false });
  const [form, setForm] = useState({
    title: '',
    description: '',
    latitude: 28.6139,
    longitude: 77.209,
    addressLabel: '',
    radiusValue: 100,
    radiusUnit: 'M',
    isPublicToUsers: true,
    requiresRequest: false,
    assignedUsers: [],
  });

  useEffect(() => {
    if (!position) return;
    setForm((f) => ({
      ...f,
      latitude: position.latitude,
      longitude: position.longitude,
      addressLabel: f.addressLabel || 'Admin current location',
    }));
  }, [position]);

  const load = async () => {
    const [docs, us] = await Promise.all([api.get('/documents'), api.get('/users')]);
    setDocuments(docs.data.documents || []);
    setUsers((us.data.users || []).filter((u) => u.role === 'user'));
  };

  useEffect(() => {
    load();
  }, []);

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => {
        if (k === 'assignedUsers') fd.append(k, JSON.stringify(v));
        else fd.append(k, v);
      });
      fd.append('textBoxes', JSON.stringify(textBoxes));
      files.forEach((f) => fd.append('files', f));
      await api.post('/documents', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setMessage('Document package uploaded and geo-fenced');
      setFiles([]);
      setTextBoxes([{ title: 'Note 1', content: '' }]);
      setForm((f) => ({ ...f, title: '', description: '', addressLabel: '' }));
      load();
    } catch (err) {
      setError(err.response?.data?.message || 'Upload failed');
    }
  };

  const onDelete = async (id) => {
    if (!window.confirm('Delete this document package?')) return;
    await api.delete(`/documents/${id}`);
    load();
  };

  return (
    <AppLayout
      title="Document Upload"
      subtitle="Upload multi-file packages and assign geo-fence rules"
      actions={
        <>
          <button
            type="button"
            className="btn btn-primary"
            onClick={refresh}
            disabled={geoLoading}
          >
            <Navigation size={16} />
            {geoLoading ? 'Locating…' : 'Current Location'}
          </button>
          <Link className="btn btn-secondary" to="/admin/geofence">
            <MapPinned size={16} /> Geo-fence setup
          </Link>
        </>
      }
    >
      {error && <div className="alert alert-error mb-2">{error}</div>}
      {geoError && <div className="alert alert-error mb-2">{geoError}</div>}
      {message && <div className="alert alert-success mb-2">{message}</div>}

      <form className="split-2" onSubmit={onSubmit}>
        <div className="stack">
          <div className="card" style={{ padding: '1.2rem' }}>
            <h3 className="mb-2">Package details</h3>
            <div className="form-stack">
              <div className="field">
                <label>Title</label>
                <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
              </div>
              <div className="field">
                <label>Description</label>
                <textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="field">
                <label>Location label</label>
                <input
                  value={form.addressLabel}
                  onChange={(e) => setForm({ ...form, addressLabel: e.target.value })}
                  placeholder="Campus library / HQ floor 3"
                />
              </div>
              <div className="row wrap">
                <div className="field" style={{ flex: 1 }}>
                  <label>Radius</label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    required
                    value={form.radiusValue}
                    onChange={(e) => setForm({ ...form, radiusValue: e.target.value })}
                  />
                </div>
                <div className="field" style={{ width: 120 }}>
                  <label>Unit</label>
                  <select value={form.radiusUnit} onChange={(e) => setForm({ ...form, radiusUnit: e.target.value })}>
                    <option value="KM">KM</option>
                    <option value="M">M</option>
                    <option value="CM">CM</option>
                  </select>
                </div>
              </div>
              <div className="field">
                <label>Visibility</label>
                <select
                  value={form.isPublicToUsers ? 'public' : 'assigned'}
                  onChange={(e) => setForm({ ...form, isPublicToUsers: e.target.value === 'public' })}
                >
                  <option value="public">All users</option>
                  <option value="assigned">Assigned users only</option>
                </select>
              </div>
              <label className="check-row">
                <input
                  type="checkbox"
                  checked={form.requiresRequest}
                  onChange={(e) => setForm({ ...form, requiresRequest: e.target.checked })}
                />
                <span>
                  <strong>Required Request</strong>
                  <small>
                    If enabled, users inside this place must request access and wait for admin approval
                    before the file is shown. If disabled, the file is visible to everyone in this place.
                  </small>
                </span>
              </label>
              {!form.isPublicToUsers && (
                <div className="field">
                  <label>Assign users</label>
                  <select
                    multiple
                    value={form.assignedUsers}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        assignedUsers: Array.from(e.target.selectedOptions).map((o) => o.value),
                      })
                    }
                    style={{ minHeight: 110 }}
                  >
                    {users.map((u) => (
                      <option key={u.id} value={u.id}>{u.name} ({u.email})</option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          </div>

          <div className="card" style={{ padding: '1.2rem' }}>
            <h3 className="mb-2">Files</h3>
            <FileDropzone files={files} setFiles={setFiles} />
          </div>

          <div className="card" style={{ padding: '1.2rem' }}>
            <div className="row-between mb-2">
              <h3>Text boxes</h3>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() =>
                  setTextBoxes((t) => [...t, { title: `Note ${t.length + 1}`, content: '' }])
                }
              >
                <Plus size={14} /> Add text box
              </button>
            </div>
            <div className="stack">
              {textBoxes.map((tb, i) => (
                <div key={i} className="stack gap-1">
                  <input
                    value={tb.title}
                    onChange={(e) => {
                      const next = [...textBoxes];
                      next[i] = { ...next[i], title: e.target.value };
                      setTextBoxes(next);
                    }}
                    placeholder="Title"
                  />
                  <textarea
                    rows={3}
                    value={tb.content}
                    onChange={(e) => {
                      const next = [...textBoxes];
                      next[i] = { ...next[i], content: e.target.value };
                      setTextBoxes(next);
                    }}
                    placeholder="Secure note content"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="stack">
          <div className="card" style={{ padding: '1.1rem' }}>
            <h3 className="mb-2">Select location on map</h3>
            <p className="muted text-sm mb-2">Click the map or use Current Location to set the geo-fence center.</p>
            <GeoMap
              pickable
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
              height={420}
            />
            <div className="row wrap mt-2 gap-1">
              <span className="badge badge-teal">Lat {Number(form.latitude).toFixed(5)}</span>
              <span className="badge badge-info">Lng {Number(form.longitude).toFixed(5)}</span>
            </div>
            <button
              className="btn btn-secondary w-full mt-2"
              type="button"
              onClick={refresh}
              disabled={geoLoading}
            >
              <Navigation size={16} />
              {geoLoading ? 'Locating…' : 'Use Current Location'}
            </button>
            <button className="btn btn-primary w-full mt-2" type="submit">
              Upload & lock to location
            </button>
          </div>
        </div>
      </form>

      <div className="card mt-2" style={{ padding: '1.1rem' }}>
        <h3 className="mb-2">Uploaded packages</h3>
        <div className="table-wrap">
          <table className="data">
            <thead>
              <tr>
                <th>Title</th>
                <th>Files</th>
                <th>Request</th>
                <th>Radius</th>
                <th>Views</th>
                <th>Location</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {documents.map((d) => (
                <tr key={d._id}>
                  <td>{d.title}</td>
                  <td>{d.files?.length || 0}</td>
                  <td>
                    <span className={`badge ${d.requiresRequest ? 'badge-warn' : 'badge-success'}`}>
                      {d.requiresRequest ? 'Required' : 'Open in place'}
                    </span>
                  </td>
                  <td>{d.geoFence?.radiusValue} {d.geoFence?.radiusUnit}</td>
                  <td>{d.viewCount}</td>
                  <td>{d.geoFence?.addressLabel || `${d.geoFence?.latitude?.toFixed(3)}, ${d.geoFence?.longitude?.toFixed(3)}`}</td>
                  <td>
                    <button className="btn btn-danger" onClick={() => onDelete(d._id)}>
                      <Trash2 size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AppLayout>
  );
}
