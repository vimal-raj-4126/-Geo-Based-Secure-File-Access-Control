import { useCallback, useEffect, useRef, useState } from 'react';
import { format } from 'date-fns';
import {
  Plus,
  Pencil,
  Trash2,
  Activity,
  Search,
  ChevronLeft,
  ChevronRight,
  Radio,
  ShieldPlus,
} from 'lucide-react';
import AppLayout from '../../components/layout/AppLayout';
import PasswordField from '../../components/PasswordField';
import api from '../../api/client';
import { useStableState } from '../../hooks/useStableState';

const emptyForm = {
  name: '',
  email: '',
  password: '',
  role: 'user',
  phone: '',
  organization: '',
  isActive: true,
};

const PAGE_SIZE = 8;
const POLL_MS = 5000;

export default function UserManagementPage() {
  const [users, setUsers] = useStableState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [formMode, setFormMode] = useState('user');
  const [activityUserId, setActivityUserId] = useState(null);
  const [activityUserName, setActivityUserName] = useState('');
  const [activity, setActivity] = useStableState([]);
  const [summary, setSummary] = useStableState(null);
  const [pagination, setPagination] = useStableState({
    page: 1,
    limit: PAGE_SIZE,
    total: 0,
    totalPages: 1,
  });
  const [search, setSearch] = useState('');
  const [actionFilter, setActionFilter] = useState('');
  const [viewedFilter, setViewedFilter] = useState('');
  const [live, setLive] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const searchTimer = useRef(null);
  const pageRef = useRef(1);

  const load = useCallback(async () => {
    const { data } = await api.get('/users');
    setUsers(data.users || []);
  }, [setUsers]);

  useEffect(() => {
    load();
    const timer = setInterval(load, POLL_MS);
    return () => clearInterval(timer);
  }, [load]);

  const loadActivity = useCallback(
    async (id, page = 1, opts = {}) => {
      if (!id) return;
      const { data } = await api.get(`/users/${id}/activity`, {
        params: {
          page,
          limit: PAGE_SIZE,
          search: opts.search !== undefined ? opts.search : search,
          action: (opts.action !== undefined ? opts.action : actionFilter) || undefined,
          viewed: (opts.viewed !== undefined ? opts.viewed : viewedFilter) || undefined,
        },
      });
      setActivity(data.logs || []);
      const nextPagination = data.pagination || { page: 1, limit: PAGE_SIZE, total: 0, totalPages: 1 };
      pageRef.current = nextPagination.page;
      setPagination(nextPagination);
      setSummary(data.summary || null);
    },
    [search, actionFilter, viewedFilter, setActivity, setPagination, setSummary]
  );

  useEffect(() => {
    if (!activityUserId) return undefined;
    loadActivity(activityUserId, 1);
  }, [activityUserId, loadActivity]);

  useEffect(() => {
    if (!activityUserId || !live) return undefined;
    const timer = setInterval(() => {
      loadActivity(activityUserId, pageRef.current);
    }, POLL_MS);
    return () => clearInterval(timer);
  }, [activityUserId, live, loadActivity]);

  const reset = () => {
    setForm({ ...emptyForm, role: formMode === 'admin' ? 'admin' : 'user' });
    setEditingId(null);
  };

  const startAddUser = () => {
    setFormMode('user');
    setEditingId(null);
    setForm({ ...emptyForm, role: 'user' });
    setMessage('');
    setError('');
  };

  const startAddAdmin = () => {
    setFormMode('admin');
    setEditingId(null);
    setForm({ ...emptyForm, role: 'admin' });
    setMessage('');
    setError('');
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      if (editingId) {
        const payload = { ...form };
        if (!payload.password) delete payload.password;
        await api.put(`/users/${editingId}`, payload);
        setMessage(payload.role === 'admin' ? 'Admin updated' : 'User updated');
      } else if (form.role === 'admin' || formMode === 'admin') {
        await api.post('/users/admins', { ...form, role: 'admin' });
        setMessage('Admin created');
      } else {
        await api.post('/users', form);
        setMessage('User created');
      }
      reset();
      load();
    } catch (err) {
      setError(err.response?.data?.message || 'Save failed');
    }
  };

  const onEdit = (user) => {
    setFormMode(user.role === 'admin' ? 'admin' : 'user');
    setEditingId(user.id);
    setForm({
      name: user.name,
      email: user.email,
      password: '',
      role: user.role,
      phone: user.phone || '',
      organization: user.organization || '',
      isActive: user.isActive,
    });
  };

  const onDelete = async (id) => {
    if (!window.confirm('Delete this account?')) return;
    await api.delete(`/users/${id}`);
    if (activityUserId === id) {
      setActivityUserId(null);
      setActivity([]);
      setSummary(null);
    }
    load();
  };

  const openActivity = (user) => {
    setActivityUserId(user.id);
    setActivityUserName(user.name);
    setSearch('');
    setActionFilter('');
    setViewedFilter('');
    pageRef.current = 1;
    setPagination((p) => ({ ...p, page: 1 }));
  };

  const onSearchChange = (value) => {
    setSearch(value);
    if (searchTimer.current) clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => {
      if (activityUserId) loadActivity(activityUserId, 1, { search: value });
    }, 300);
  };

  const admins = users.filter((u) => u.role === 'admin');
  const regularUsers = users.filter((u) => u.role === 'user');
  const creatingAdmin = !editingId && (formMode === 'admin' || form.role === 'admin');

  const renderAccountTable = (rows, title) => (
    <div className="card mt-2" style={{ padding: '1.1rem' }}>
      <h3 className="mb-2">{title}</h3>
      <div className="table-wrap">
        <table className="data">
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Role</th>
              <th>Status</th>
              <th>Last login</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((u) => (
              <tr key={u.id} className={activityUserId === u.id ? 'row-selected' : ''}>
                <td>{u.name}</td>
                <td>{u.email}</td>
                <td><span className="badge badge-info">{u.role}</span></td>
                <td>
                  <span className={`badge ${u.isActive ? 'badge-success' : 'badge-danger'}`}>
                    {u.isActive ? 'Active' : 'Inactive'}
                  </span>
                </td>
                <td>{u.lastLogin ? format(new Date(u.lastLogin), 'MMM d, yyyy HH:mm') : '—'}</td>
                <td>
                  <div className="row gap-1">
                    <button type="button" className="btn btn-secondary" onClick={() => onEdit(u)}>
                      <Pencil size={14} />
                    </button>
                    <button type="button" className="btn btn-secondary" onClick={() => openActivity(u)}>
                      <Activity size={14} />
                    </button>
                    <button type="button" className="btn btn-danger" onClick={() => onDelete(u.id)}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && <p className="muted mt-2">No accounts in this list yet.</p>}
      </div>
    </div>
  );

  return (
    <AppLayout title="User Management" subtitle="Create users, add admins, and monitor live activity">
      {error && <div className="alert alert-error mb-2">{error}</div>}
      {message && <div className="alert alert-success mb-2">{message}</div>}

      <div className="row wrap gap-1 mb-2">
        <button type="button" className={`btn ${formMode === 'user' && !editingId ? 'btn-primary' : 'btn-secondary'}`} onClick={startAddUser}>
          <Plus size={16} /> Add User
        </button>
        <button type="button" className={`btn ${formMode === 'admin' && !editingId ? 'btn-primary' : 'btn-secondary'}`} onClick={startAddAdmin}>
          <ShieldPlus size={16} /> Add Admin
        </button>
      </div>

      <div className="split-2">
        <form className="card" style={{ padding: '1.2rem' }} onSubmit={onSubmit}>
          <div className="row-between mb-2">
            <h3>
              {editingId
                ? form.role === 'admin'
                  ? 'Edit admin'
                  : 'Edit user'
                : creatingAdmin
                  ? 'Add admin'
                  : 'Add user'}
            </h3>
            {editingId && (
              <button type="button" className="btn btn-ghost" onClick={reset}>Cancel</button>
            )}
          </div>
          <div className="form-stack">
            <div className="field">
              <label>Name</label>
              <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="field">
              <label>Email</label>
              <input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
            <PasswordField
              label={editingId ? 'New password (optional)' : 'Password'}
              required={!editingId}
              minLength={3}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              autoComplete="new-password"
            />
            <div className="field">
              <label>Role</label>
              <select
                value={form.role}
                onChange={(e) => {
                  const role = e.target.value;
                  setFormMode(role === 'admin' ? 'admin' : 'user');
                  setForm({ ...form, role });
                }}
              >
                <option value="user">User</option>
                <option value="admin">Admin</option>
              </select>
            </div>
            <div className="field">
              <label>Phone</label>
              <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
            <div className="field">
              <label>Organization</label>
              <input value={form.organization} onChange={(e) => setForm({ ...form, organization: e.target.value })} />
            </div>
            <div className="field">
              <label>Status</label>
              <select
                value={form.isActive ? 'active' : 'inactive'}
                onChange={(e) => setForm({ ...form, isActive: e.target.value === 'active' })}
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
            <button className="btn btn-primary">
              {editingId ? (
                <>
                  <Pencil size={16} /> Update {form.role === 'admin' ? 'admin' : 'user'}
                </>
              ) : creatingAdmin ? (
                <>
                  <ShieldPlus size={16} /> Create admin
                </>
              ) : (
                <>
                  <Plus size={16} /> Create user
                </>
              )}
            </button>
          </div>
        </form>

        <div className="card" style={{ padding: '1.1rem' }}>
          <div className="row-between wrap mb-2">
            <div>
              <h3>Live activity {activityUserName ? `· ${activityUserName}` : ''}</h3>
              {summary && (
                <p className="muted text-sm mt-1">
                  {summary.viewedCount} viewed · {summary.deniedCount} denied · {summary.totalEvents} total
                  {summary.latestView && (
                    <> · last view: {summary.latestView.document?.title || 'document'} at{' '}
                      {format(new Date(summary.latestView.createdAt), 'HH:mm:ss')}
                    </>
                  )}
                </p>
              )}
            </div>
            <button
              type="button"
              className={`btn ${live ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setLive((v) => !v)}
              disabled={!activityUserId}
              title="Poll for new activity every few seconds"
            >
              <Radio size={14} /> {live ? 'Live' : 'Paused'}
            </button>
          </div>

          <div className="row wrap gap-1 mb-2">
            <div className="field" style={{ flex: 1, minWidth: 160 }}>
              <label><Search size={12} /> Search</label>
              <input
                placeholder="Document, action, message…"
                value={search}
                disabled={!activityUserId}
                onChange={(e) => onSearchChange(e.target.value)}
              />
            </div>
            <div className="field" style={{ width: 150 }}>
              <label>Action</label>
              <select
                value={actionFilter}
                disabled={!activityUserId}
                onChange={(e) => {
                  setActionFilter(e.target.value);
                  if (activityUserId) loadActivity(activityUserId, 1, { action: e.target.value });
                }}
              >
                <option value="">All</option>
                <option value="view">View</option>
                <option value="check">Check</option>
                <option value="denied">Denied</option>
                <option value="login">Login</option>
                <option value="signup">Signup</option>
                <option value="profile_update">Profile</option>
                <option value="location_update">Location</option>
                <option value="password_update">Password</option>
                <option value="access_request">Access request</option>
                <option value="access_approved">Access approved</option>
                <option value="access_rejected">Access rejected</option>
              </select>
            </div>
            <div className="field" style={{ width: 130 }}>
              <label>Viewed</label>
              <select
                value={viewedFilter}
                disabled={!activityUserId}
                onChange={(e) => {
                  setViewedFilter(e.target.value);
                  if (activityUserId) loadActivity(activityUserId, 1, { viewed: e.target.value });
                }}
              >
                <option value="">All</option>
                <option value="true">Viewed</option>
                <option value="false">Not viewed</option>
              </select>
            </div>
          </div>

          <div className="table-wrap">
            <table className="data">
              <thead>
                <tr>
                  <th>Time</th>
                  <th>Document</th>
                  <th>Action</th>
                  <th>Viewed</th>
                </tr>
              </thead>
              <tbody>
                {activity.map((log) => (
                  <tr key={log._id} className={log.viewed ? 'row-live-view' : ''}>
                    <td>{format(new Date(log.createdAt), 'MMM d, HH:mm:ss')}</td>
                    <td>{log.document?.title || '—'}</td>
                    <td><span className="badge badge-info">{log.action}</span></td>
                    <td>
                      <span className={`badge ${log.viewed ? 'badge-success' : 'badge-warn'}`}>
                        {log.viewed ? 'Viewed' : 'Not viewed'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!activityUserId && <p className="muted mt-2">Select a user or admin to inspect activity.</p>}
            {activityUserId && !activity.length && <p className="muted mt-2">No matching activity.</p>}
          </div>

          {activityUserId && pagination.totalPages > 0 && (
            <div className="pagination-bar mt-2">
              <span className="muted text-sm">
                Page {pagination.page} of {pagination.totalPages} · {pagination.total} events
              </span>
              <div className="row gap-1">
                <button
                  type="button"
                  className="btn btn-secondary"
                  disabled={pagination.page <= 1}
                  onClick={() => loadActivity(activityUserId, pagination.page - 1)}
                >
                  <ChevronLeft size={14} />
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() => loadActivity(activityUserId, pagination.page + 1)}
                >
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {renderAccountTable(admins, 'Admin List')}
      {renderAccountTable(regularUsers, 'User List')}
    </AppLayout>
  );
}
