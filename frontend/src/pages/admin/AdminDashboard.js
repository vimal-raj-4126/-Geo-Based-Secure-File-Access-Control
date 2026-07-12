import { useEffect, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { format } from 'date-fns';
import AppLayout from '../../components/layout/AppLayout';
import api from '../../api/client';

const COLORS = ['#0b7a75', '#1f4e79', '#c47b16', '#b42318'];

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    api.get('/admin/stats').then(({ data }) => setStats(data));
  }, []);

  const cards = stats?.cards || {};
  const pieData = (stats?.accessByAction || []).map((a) => ({
    name: a._id,
    value: a.count,
  }));

  return (
    <AppLayout title="Admin Dashboard" subtitle="Security analytics and live access intelligence">
      <div className="grid-stats mb-2">
        <div className="card stat-card">
          <div className="label">Users</div>
          <div className="value">{cards.users ?? '—'}</div>
        </div>
        <div className="card stat-card">
          <div className="label">Active documents</div>
          <div className="value">{cards.documents ?? '—'}</div>
        </div>
        <div className="card stat-card">
          <div className="label">Successful views</div>
          <div className="value">{cards.views ?? '—'}</div>
        </div>
        <div className="card stat-card">
          <div className="label">Access denials</div>
          <div className="value">{cards.denials ?? '—'}</div>
        </div>
      </div>

      <div className="split-2 mb-2">
        <div className="card" style={{ padding: '1.1rem', height: 340 }}>
          <h3 className="mb-2">Views — last 7 days</h3>
          <ResponsiveContainer width="100%" height="85%">
            <BarChart data={stats?.viewsLast7Days || []}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="label" />
              <YAxis allowDecimals={false} />
              <Tooltip />
              <Bar dataKey="views" fill="#0b7a75" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="card" style={{ padding: '1.1rem', height: 340 }}>
          <h3 className="mb-2">Access events by type</h3>
          <ResponsiveContainer width="100%" height="85%">
            <PieChart>
              <Pie data={pieData} dataKey="value" nameKey="name" innerRadius={55} outerRadius={95}>
                {pieData.map((_, i) => (
                  <Cell key={i} fill={COLORS[i % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="card" style={{ padding: '1.1rem' }}>
        <h3 className="mb-2">Recent activity</h3>
        <div className="table-wrap">
          <table className="data">
            <thead>
              <tr>
                <th>Time</th>
                <th>User</th>
                <th>Document</th>
                <th>Action</th>
                <th>Viewed</th>
                <th>Result</th>
              </tr>
            </thead>
            <tbody>
              {(stats?.recentLogs || []).map((log) => (
                <tr key={log._id}>
                  <td>{format(new Date(log.createdAt), 'MMM d, HH:mm')}</td>
                  <td>{log.user?.name || '—'}</td>
                  <td>{log.document?.title || '—'}</td>
                  <td><span className="badge badge-info">{log.action}</span></td>
                  <td>{log.viewed ? 'Yes' : 'No'}</td>
                  <td>
                    <span className={`badge ${log.allowed ? 'badge-success' : 'badge-danger'}`}>
                      {log.allowed ? 'Allowed' : 'Denied'}
                    </span>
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
