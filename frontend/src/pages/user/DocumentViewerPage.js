import { useEffect, useMemo, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import AppLayout from '../../components/layout/AppLayout';
import DocumentViewer from '../../components/documents/DocumentViewer';
import GeoMap from '../../components/map/GeoMap';
import api, { API_BASE } from '../../api/client';
import { useGeolocation, formatDistance } from '../../hooks/useGeolocation';
import { useAuth } from '../../context/AuthContext';
import { ArrowLeft, Lock, Unlock } from 'lucide-react';

export default function DocumentViewerPage() {
  const { id } = useParams();
  const { token } = useAuth();
  const { position, error, refresh } = useGeolocation();
  const [payload, setPayload] = useState(null);
  const [meta, setMeta] = useState(null);
  const [denied, setDenied] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.get(`/documents/${id}`).then(({ data }) => setMeta(data.document));
  }, [id]);

  const openDocument = async () => {
    if (!position) {
      refresh();
      return;
    }
    setBusy(true);
    setDenied(null);
    try {
      const { data } = await api.post(`/documents/${id}/view`, {
        latitude: position.latitude,
        longitude: position.longitude,
      });
      setPayload(data);
    } catch (err) {
      setDenied(err.response?.data || { message: 'Unable to open document' });
      setPayload(null);
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    if (!position) return undefined;
    const timer = setTimeout(() => {
      openDocument();
    }, 400);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [position?.latitude, position?.longitude, id]);

  const fileUrls = useMemo(() => {
    const map = {};
    (payload?.document?.files || []).forEach((f) => {
      const qs = position
        ? `?latitude=${position.latitude}&longitude=${position.longitude}`
        : '';
      map[f._id] = `${API_BASE}/documents/${id}/files/${f._id}${qs}`;
      // Attach auth via fetch blob alternative is complex; for iframe we need token in query OR
      // use blob URLs. We'll create authenticated blob URLs below in effect.
    });
    return map;
  }, [payload, id, position]);

  const [blobUrls, setBlobUrls] = useState({});

  useEffect(() => {
    let cancelled = false;
    async function loadBlobs() {
      if (!payload?.document?.files?.length || !position) return;
      const next = {};
      await Promise.all(
        payload.document.files.map(async (f) => {
          const url = `${API_BASE}/documents/${id}/files/${f._id}?latitude=${position.latitude}&longitude=${position.longitude}`;
          const res = await fetch(url, {
            headers: { Authorization: `Bearer ${token}` },
          });
          if (!res.ok) return;
          const blob = await res.blob();
          next[f._id] = URL.createObjectURL(blob);
        })
      );
      if (!cancelled) setBlobUrls(next);
    }
    loadBlobs();
    return () => {
      cancelled = true;
      Object.values(blobUrls).forEach((u) => URL.revokeObjectURL(u));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [payload, position, id, token]);

  const unlocked = !!payload?.allowed;

  return (
    <AppLayout
      title="Document Viewer"
      subtitle="Secure preview gated by live geo-validation"
      actions={
        <>
          <Link className="btn btn-secondary" to="/app/documents">
            <ArrowLeft size={16} /> Back
          </Link>
          <button className="btn btn-primary" onClick={openDocument} disabled={busy}>
            {busy ? 'Validating…' : 'Re-check access'}
          </button>
        </>
      }
    >
      {error && <div className="alert alert-error mb-2">{error}</div>}

      <div className="row wrap mb-2 gap-1">
        <span className={`status-pill ${unlocked ? 'unlocked' : 'locked'}`}>
          {unlocked ? <Unlock size={14} /> : <Lock size={14} />}
          {unlocked ? 'Access granted' : 'Access locked'}
        </span>
        {(payload || denied)?.distanceMeters != null && (
          <span className="badge badge-info">
            Distance {formatDistance((payload || denied).distanceMeters)} / allowed{' '}
            {formatDistance((payload || denied).allowedRadiusMeters)}
          </span>
        )}
      </div>

      <div className="split-2 mb-2">
        <div className="card" style={{ padding: '1rem' }}>
          <GeoMap
            userPosition={position}
            fence={meta?.geoFence || payload?.document?.geoFence}
            height={280}
          />
        </div>
        <div className="card" style={{ padding: '1.1rem' }}>
          <h3>{meta?.title || 'Document'}</h3>
          <p className="muted mt-1">{meta?.description}</p>
          {denied && <div className="alert alert-error mt-2">{denied.message}</div>}
          {unlocked && <div className="alert alert-success mt-2">Location validated. Viewer unlocked.</div>}
        </div>
      </div>

      {unlocked && payload?.document && (
        <div className="card" style={{ padding: '1.1rem' }}>
          <DocumentViewer document={payload.document} fileUrls={{ ...fileUrls, ...blobUrls }} />
        </div>
      )}
    </AppLayout>
  );
}
