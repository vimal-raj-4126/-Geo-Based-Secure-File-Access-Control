import { useCallback, useEffect, useState } from 'react';
import { format } from 'date-fns';
import { Check, X, RefreshCw } from 'lucide-react';
import AppLayout from '../../components/layout/AppLayout';
import api from '../../api/client';
import { useStableState } from '../../hooks/useStableState';

export default function AccessRequestsPage() {
  const [requests, setRequests] = useStableState([]);
  const [status, setStatus] = useState('pending');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState('');

  const load = useCallback(async () => {
    try {
      const { data } = await api.get('/access-requests', {
        params: status ? { status } : undefined,
      });
      setRequests(data.requests || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load requests');
    }
  }, [status, setRequests]);

  useEffect(() => {
    load();
    const timer = setInterval(load, 5000);
    return () => clearInterval(timer);
  }, [load]);

  const review = async (id, nextStatus) => {
    setBusyId(id);
    setError('');
    setMessage('');
    try {
      await api.put(`/access-requests/${id}/review`, { status: nextStatus });
      setMessage(nextStatus === 'approved' ? 'Request approved' : 'Request rejected');
      await load();
    } catch (err) {
      setError(err.response?.data?.message || 'Review failed');
    } finally {
      setBusyId('');
    }
  };

  return (
    <AppLayout
      title="Access Requests"
      subtitle="Approve or reject user requests for documents that require permission"
      actions={
        <button type="button" className="btn btn-secondary" onClick={load}>
          <RefreshCw size={14} /> Refresh
        </button>
      }
    >
      {error && <div className="alert alert-error mb-2">{error}</div>}
      {message && <div className="alert alert-success mb-2">{message}</div>}

      <div className="field mb-2" style={{ maxWidth: 220 }}>
        <label>Filter status</label>
        <select value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
          <option value="">All</option>
        </select>
      </div>

      <div className="card" style={{ padding: '1.1rem' }}>
        <div className="table-wrap">
          <table className="data">
            <thead>
              <tr>
                <th>Requested</th>
                <th>User</th>
                <th>Document</th>
                <th>Status</th>
                <th>Message</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {requests.map((r) => (
                <tr key={r._id}>
                  <td>{format(new Date(r.createdAt), 'MMM d, yyyy HH:mm')}</td>
                  <td>
                    <div>{r.user?.name}</div>
                    <div className="muted text-sm">{r.user?.email}</div>
                  </td>
                  <td>{r.document?.title || '—'}</td>
                  <td>
                    <span
                      className={`badge ${
                        r.status === 'approved'
                          ? 'badge-success'
                          : r.status === 'rejected'
                            ? 'badge-danger'
                            : 'badge-warn'
                      }`}
                    >
                      {r.status}
                    </span>
                  </td>
                  <td className="text-sm">{r.message || '—'}</td>
                  <td>
                    {r.status === 'pending' ? (
                      <div className="row gap-1">
                        <button
                          type="button"
                          className="btn btn-primary"
                          disabled={busyId === r._id}
                          onClick={() => review(r._id, 'approved')}
                        >
                          <Check size={14} /> Approve
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger"
                          disabled={busyId === r._id}
                          onClick={() => review(r._id, 'rejected')}
                        >
                          <X size={14} /> Reject
                        </button>
                      </div>
                    ) : (
                      <span className="muted text-sm">
                        {r.reviewedAt ? format(new Date(r.reviewedAt), 'MMM d, HH:mm') : '—'}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!requests.length && <p className="muted mt-2">No access requests in this filter.</p>}
        </div>
      </div>
    </AppLayout>
  );
}
