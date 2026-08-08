import { useCallback, useEffect, useRef, useState } from 'react';
import { format } from 'date-fns';
import { ChevronLeft, ChevronRight, Radio, Search } from 'lucide-react';
import AppLayout from '../../components/layout/AppLayout';
import api from '../../api/client';
import { formatDistance } from '../../hooks/useGeolocation';
import { useStableState } from '../../hooks/useStableState';

const PAGE_SIZE = 15;
const POLL_MS = 5000;

export default function AccessHistoryPage() {
  const [logs, setLogs] = useStableState([]);
  const [action, setAction] = useState('');
  const [viewed, setViewed] = useState('');
  const [search, setSearch] = useState('');
  const [live, setLive] = useState(true);
  const [pagination, setPagination] = useStableState({
    page: 1,
    limit: PAGE_SIZE,
    total: 0,
    totalPages: 1,
  });
  const searchTimer = useRef(null);
  const pageRef = useRef(1);

  const loadLogs = useCallback(
    async (page = 1, opts = {}) => {
      const { data } = await api.get('/admin/access-logs', {
        params: {
          page,
          limit: PAGE_SIZE,
          action: (opts.action !== undefined ? opts.action : action) || undefined,
          viewed: (opts.viewed !== undefined ? opts.viewed : viewed) || undefined,
          search: (opts.search !== undefined ? opts.search : search) || undefined,
        },
      });
      setLogs(data.logs || []);
      const nextPagination = data.pagination || { page: 1, limit: PAGE_SIZE, total: 0, totalPages: 1 };
      pageRef.current = nextPagination.page;
      setPagination(nextPagination);
    },
    [action, viewed, search, setLogs, setPagination]
  );

  useEffect(() => {
    loadLogs(1);
  }, [action, viewed, loadLogs]);

  useEffect(() => {
    if (!live) return undefined;
    const timer = setInterval(() => {
      loadLogs(pageRef.current);
    }, POLL_MS);
    return () => clearInterval(timer);
  }, [live, loadLogs]);

  const onSearchChange = (value) => {
    setSearch(value);
    if (searchTimer.current) clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => {
      loadLogs(1, { search: value });
    }, 300);
  };

  return (
    <AppLayout
      title="Access History"
      subtitle="Audit trail of checks, views, logins, and denials — synced with live user actions"
      actions={
        <button className={`btn ${live ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setLive((v) => !v)}>
          <Radio size={16} /> {live ? 'Live updates on' : 'Live updates paused'}
        </button>
      }
    >
      <div className="row wrap mb-2 gap-1">
        <div className="field" style={{ flex: 1, minWidth: 200 }}>
          <label><Search size={12} /> Search</label>
          <input
            placeholder="User, email, document, message…"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
          />
        </div>
        <div className="field" style={{ width: 180 }}>
          <label>Filter by action</label>
          <select value={action} onChange={(e) => setAction(e.target.value)}>
            <option value="">All actions</option>
            <option value="check">Check</option>
            <option value="view">View</option>
            <option value="denied">Denied</option>
            <option value="download">Download</option>
            <option value="login">Login</option>
            <option value="signup">Signup</option>
            <option value="profile_update">Profile update</option>
            <option value="location_update">Location update</option>
            <option value="password_update">Password update</option>
            <option value="access_request">Access request</option>
            <option value="access_approved">Access approved</option>
            <option value="access_rejected">Access rejected</option>
          </select>
        </div>
        <div className="field" style={{ width: 160 }}>
          <label>Viewed status</label>
          <select value={viewed} onChange={(e) => setViewed(e.target.value)}>
            <option value="">All</option>
            <option value="true">Viewed</option>
            <option value="false">Not viewed</option>
          </select>
        </div>
      </div>

      <div className="card" style={{ padding: '1.1rem' }}>
        <div className="table-wrap">
          <table className="data">
            <thead>
              <tr>
                <th>Time</th>
                <th>User</th>
                <th>Document</th>
                <th>Action</th>
                <th>Viewed</th>
                <th>Distance</th>
                <th>Result</th>
                <th>Message</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => (
                <tr key={log._id} className={log.viewed ? 'row-live-view' : ''}>
                  <td>{format(new Date(log.createdAt), 'MMM d, yyyy HH:mm:ss')}</td>
                  <td>
                    <div>{log.user?.name}</div>
                    <div className="muted text-sm">{log.user?.email}</div>
                  </td>
                  <td>{log.document?.title || '—'}</td>
                  <td><span className="badge badge-info">{log.action}</span></td>
                  <td>
                    <span className={`badge ${log.viewed ? 'badge-success' : 'badge-warn'}`}>
                      {log.viewed ? 'Viewed' : 'Not viewed'}
                    </span>
                  </td>
                  <td>{formatDistance(log.distanceMeters)}</td>
                  <td>
                    <span className={`badge ${log.allowed ? 'badge-success' : 'badge-danger'}`}>
                      {log.allowed ? 'Allowed' : 'Denied'}
                    </span>
                  </td>
                  <td className="text-sm">{log.message}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!logs.length && <p className="muted mt-2">No access events yet.</p>}
        </div>

        <div className="pagination-bar mt-2">
          <span className="muted text-sm">
            Page {pagination.page} of {pagination.totalPages} · {pagination.total} events
          </span>
          <div className="row gap-1">
            <button
              type="button"
              className="btn btn-secondary"
              disabled={pagination.page <= 1}
              onClick={() => loadLogs(pagination.page - 1)}
            >
              <ChevronLeft size={14} /> Prev
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => loadLogs(pagination.page + 1)}
            >
              Next <ChevronRight size={14} />
            </button>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
