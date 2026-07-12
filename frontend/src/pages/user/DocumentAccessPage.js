import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Lock, Unlock, MapPinned } from 'lucide-react';
import AppLayout from '../../components/layout/AppLayout';
import api from '../../api/client';
import { useGeolocation, formatDistance } from '../../hooks/useGeolocation';

export default function DocumentAccessPage() {
  const { position, error, refresh } = useGeolocation();
  const [documents, setDocuments] = useState([]);
  const [statuses, setStatuses] = useState({});
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    api.get('/documents').then(({ data }) => setDocuments(data.documents || []));
  }, []);

  const checkAll = async () => {
    if (!position) {
      refresh();
      return;
    }
    setChecking(true);
    const next = {};
    await Promise.all(
      documents.map(async (doc) => {
        try {
          const { data } = await api.post(`/documents/${doc._id}/check-access`, {
            latitude: position.latitude,
            longitude: position.longitude,
          });
          next[doc._id] = data;
        } catch (err) {
          next[doc._id] = {
            allowed: false,
            status: 'locked',
            message: err.response?.data?.message || 'Check failed',
          };
        }
      })
    );
    setStatuses(next);
    setChecking(false);
  };

  useEffect(() => {
    if (position && documents.length) checkAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [position?.latitude, position?.longitude, documents.length]);

  return (
    <AppLayout
      title="Document Access"
      subtitle="Validate your presence and unlock secured packages"
      actions={
        <button className="btn btn-primary" onClick={checkAll} disabled={checking}>
          {checking ? 'Checking…' : 'Re-validate location'}
        </button>
      }
    >
      {error && <div className="alert alert-error mb-2">{error}</div>}
      {!position && (
        <div className="alert alert-info mb-2">
          Location permission is required to evaluate geo-fence access.
        </div>
      )}

      <div className="stack">
        {documents.map((doc) => {
          const st = statuses[doc._id];
          const unlocked = !!st?.allowed;
          return (
            <div className="card" key={doc._id} style={{ padding: '1.1rem' }}>
              <div className="row-between wrap">
                <div>
                  <h3>{doc.title}</h3>
                  <p className="muted text-sm mt-1">{doc.description || 'No description'}</p>
                  <div className="row wrap mt-2 gap-1">
                    <span className="badge badge-info">
                      <MapPinned size={12} />
                      {doc.geoFence?.addressLabel || `${doc.geoFence?.latitude?.toFixed(4)}, ${doc.geoFence?.longitude?.toFixed(4)}`}
                    </span>
                    <span className="badge badge-teal">
                      Radius {doc.geoFence?.radiusValue} {doc.geoFence?.radiusUnit}
                    </span>
                    <span className="badge badge-warn">{doc.files?.length || 0} files</span>
                  </div>
                </div>
                <div className="stack" style={{ alignItems: 'flex-end' }}>
                  <span className={`status-pill ${unlocked ? 'unlocked' : 'locked'}`}>
                    {unlocked ? <Unlock size={14} /> : <Lock size={14} />}
                    {unlocked ? 'Unlocked' : 'Locked'}
                  </span>
                  {st?.distanceMeters != null && (
                    <span className="muted text-sm">Distance: {formatDistance(st.distanceMeters)}</span>
                  )}
                  <Link
                    className={`btn ${unlocked ? 'btn-primary' : 'btn-secondary'}`}
                    to={`/app/documents/${doc._id}`}
                  >
                    {unlocked ? 'Open viewer' : 'Try open'}
                  </Link>
                </div>
              </div>
              {st?.message && (
                <div className={`alert ${unlocked ? 'alert-success' : 'alert-error'} mt-2`}>
                  {st.message}
                </div>
              )}
            </div>
          );
        })}
        {!documents.length && <div className="card" style={{ padding: '1.5rem' }}>No documents available.</div>}
      </div>
    </AppLayout>
  );
}
