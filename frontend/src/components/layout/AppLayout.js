import { NavLink, useNavigate, Link } from 'react-router-dom';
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
  ArrowLeftRight,
  Inbox,
} from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import BrandTitle from '../BrandTitle';

const adminLinks = [
  { to: '/admin', end: true, label: 'Dashboard', icon: LayoutDashboard },
  { to: '/admin/users', label: 'User Management', icon: Users },
  { to: '/admin/documents', label: 'Documents', icon: FileLock2 },
  { to: '/admin/geofence', label: 'Geo-Fence Setup', icon: MapPinned },
  { to: '/admin/location', label: 'Current Location', icon: Map },
  { to: '/admin/history', label: 'Access History', icon: History },
  { to: '/admin/requests', label: 'Access Requests', icon: Inbox },
  { to: '/admin/reports', label: 'Reports', icon: BarChart3 },
];

const userLinks = [
  { to: '/app', end: true, label: 'Dashboard', icon: LayoutDashboard },
  { to: '/app/map', label: 'Map Location', icon: Map },
  { to: '/app/documents', label: 'Document Access', icon: FolderOpen },
  { to: '/app/profile', label: 'Profile', icon: UserRound },
];

export default function AppLayout({ title, subtitle, children, actions }) {
  const { user, logout, isAdmin, hasAdminSession, hasUserSession } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const links = isAdmin ? adminLinks : userLinks;

  const handleLogout = () => {
    const wasAdmin = isAdmin;
    logout();
    navigate(wasAdmin ? '/admin/login' : '/login');
  };

  return (
    <div className={`app-shell ${isAdmin ? 'shell-admin' : 'shell-user'}`}>
      {open && <div className="backdrop" onClick={() => setOpen(false)} />}
      <aside className={`sidebar ${open ? 'open' : ''}`}>
        <div className="brand">
          <div className="brand-mark">
            <Shield size={20} color="#fff" />
          </div>
          <BrandTitle variant="compact" light tagline={isAdmin ? 'Admin Console' : 'Secure Access'} />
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
          {isAdmin && hasUserSession && (
            <Link className="btn btn-ghost w-full mb-1 session-switch" to="/app">
              <ArrowLeftRight size={14} /> Switch to User
            </Link>
          )}
          {!isAdmin && hasAdminSession && (
            <Link className="btn btn-ghost w-full mb-1 session-switch" to="/admin">
              <ArrowLeftRight size={14} /> Switch to Admin
            </Link>
          )}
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
            <div className="page-title page-enter">
              <h1>{title}</h1>
              {subtitle && <p>{subtitle}</p>}
            </div>
          </div>
          <div className="row wrap">{actions}</div>
        </div>
        <div className="page-enter d1">{children}</div>
      </div>
    </div>
  );
}
