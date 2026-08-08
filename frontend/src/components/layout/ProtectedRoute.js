import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

function LoadingGate({ label = 'Verifying secure session…' }) {
  return (
    <div className="loading-screen">
      <div className="world-loader" aria-hidden="true">
        <span className="world-loader-orb" />
        <span className="world-loader-ring" />
      </div>
      <div className="pulse">{label}</div>
    </div>
  );
}

export function ProtectedRoute({ children, adminOnly = false, userOnly = false }) {
  const { loading, hasAdminSession, hasUserSession } = useAuth();
  const location = useLocation();

  if (loading) return <LoadingGate />;

  if (adminOnly) {
    if (!hasAdminSession) {
      return <Navigate to="/admin/login" state={{ from: location }} replace />;
    }
    return children;
  }

  if (userOnly) {
    if (!hasUserSession) {
      return <Navigate to="/login" state={{ from: location }} replace />;
    }
    return children;
  }

  if (!hasAdminSession && !hasUserSession) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return children;
}

export function PublicOnly({ children, admin = false }) {
  const { loading, hasAdminSession, hasUserSession } = useAuth();

  if (loading) return <LoadingGate label="Loading…" />;

  // Only redirect when the matching role is already signed in.
  // A user session must not block admin login (and vice versa).
  if (admin && hasAdminSession) {
    return <Navigate to="/admin" replace />;
  }
  if (!admin && hasUserSession) {
    return <Navigate to="/app" replace />;
  }

  return children;
}
