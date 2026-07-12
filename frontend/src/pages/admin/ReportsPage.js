import { useEffect, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import AppLayout from '../../components/layout/AppLayout';
import api from '../../api/client';

export default function ReportsPage() {
  const [report, setReport] = useState(null);

  useEffect(() => {
    api.get('/admin/reports').then(({ data }) => setReport(data));
  }, []);

  const totals = report?.totals || {};

  return (
    <AppLayout title="Reports" subtitle="Usage summaries across users and secured documents">
      <div className="grid-stats mb-2">
        <div className="card stat-card">
          <div className="label">Total users</div>
          <div className="value">{totals.users ?? '—'}</div>
        </div>
        <div className="card stat-card">
          <div className="label">Documents</div>
          <div className="value">{totals.documents ?? '—'}</div>
        </div>
        <div className="card stat-card">
          <div className="label">Access events</div>
          <div className="value">{totals.accessEvents ?? '—'}</div>
        </div>
        <div className="card stat-card">
          <div className="label">Successful views</div>
          <div className="value">{totals.successfulViews ?? '—'}</div>
        </div>
      </div>

      <div className="split-2">
        <div className="card" style={{ padding: '1.1rem', height: 380 }}>
          <h3 className="mb-2">Top viewed documents</h3>
          <ResponsiveContainer width="100%" height="85%">
            <BarChart data={report?.topDocuments || []} layout="vertical" margin={{ left: 24 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis type="number" allowDecimals={false} />
              <YAxis type="category" dataKey="title" width={120} />
              <Tooltip />
              <Bar dataKey="views" fill="#1f4e79" radius={[0, 8, 8, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="card" style={{ padding: '1.1rem' }}>
          <h3 className="mb-2">Most active users (30 days)</h3>
          <div className="table-wrap">
            <table className="data">
              <thead>
                <tr>
                  <th>User</th>
                  <th>Events</th>
                  <th>Views</th>
                </tr>
              </thead>
              <tbody>
                {(report?.mostActiveUsers || []).map((u) => (
                  <tr key={u.userId}>
                    <td>
                      <div>{u.name}</div>
                      <div className="muted text-sm">{u.email}</div>
                    </td>
                    <td>{u.events}</td>
                    <td>{u.views}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!report?.mostActiveUsers?.length && (
              <p className="muted mt-2">No activity recorded yet.</p>
            )}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
