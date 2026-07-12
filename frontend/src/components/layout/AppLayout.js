import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  FileLock2,
  MapPinned,
  History,
  BarChart3,
  FolderOpen,
  Map,
  UserRound,
  LogOut,
  Menu,
  Shield,
} from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';

const adminLinks = [
  { to: '/admin', end: true, label: 'Dashboard', icon: LayoutDashboard },
  { to: '/admin/users', label: 'User Management', icon: Users },
  { to: '/admin/documents', label: 'Documents', icon: FileLock2 },
  { to: '/admin/geofence', label: 'Geo-Fence Setup', icon: MapPinned },
  { to: '/admin/location', label: 'Current Location', icon: Map },
  { to: '/admin/history', label: 'Access History', icon: History },
  { to: '/admin/reports', label: 'Reports', icon: BarChart3 },
];

const userLinks = [
  { to: '/app', end: true, label: 'Dashboard', icon: LayoutDashboard },
  { to: '/app/map', label: 'Map Location', icon: Map },
  { to: '/app/documents', label: 'Document Access', icon: FolderOpen },
  { to: '/app/profile', label: 'Profile', icon: UserRound },
];

export default function AppLayout({ title, subtitle, children, actions }) {
  const { user, logout, isAdmin } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const links = isAdmin ? adminLinks : userLinks;

  const handleLogout = () => {
    logout();
    navigate(isAdmin ? '/admin/login' : '/login');
  };

  return (
    <div className="app-shell">
      {open && <div className="backdrop" onClick={() => setOpen(false)} />}
      <aside className={`sidebar ${open ? 'open' : ''}`}>
        <div className="brand">
          <div className="brand-mark">
            <Shield size={20} color="#fff" />
          </div>
          <div>
            <strong>Geo Lock Files</strong>
            <span>{isAdmin ? 'Admin Console' : 'Secure Access'}</span>
          </div>
        </div>

        <nav className="nav-group">
          {links.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              onClick={() => setOpen(false)}
            >
              <Icon size={18} />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-foot">
          <div className="text-sm" style={{ marginBottom: '0.65rem' }}>
            <strong>{user?.name}</strong>
            <div className="muted" style={{ color: 'rgba(237,244,251,.7)' }}>{user?.email}</div>
          </div>
          <button className="btn btn-secondary w-full" onClick={handleLogout}>
            <LogOut size={16} /> Sign out
          </button>
        </div>
      </aside>

      <div className="main-panel">
        <div className="topbar">
          <div className="row gap-1">
            <button className="mobile-toggle" onClick={() => setOpen(true)} aria-label="Open menu">
              <Menu size={18} />
            </button>
            <div className="page-title">
              <h1>{title}</h1>
              {subtitle && <p>{subtitle}</p>}
            </div>
          </div>
          <div className="row wrap">{actions}</div>
        </div>
        {children}
      </div>
    </div>
  );
}
