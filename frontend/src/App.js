import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ProtectedRoute, PublicOnly } from './components/layout/ProtectedRoute';
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/auth/LoginPage';
import SignupPage from './pages/auth/SignupPage';
import UserDashboard from './pages/user/UserDashboard';
import MapLocationPage from './pages/user/MapLocationPage';
import DocumentAccessPage from './pages/user/DocumentAccessPage';
import DocumentViewerPage from './pages/user/DocumentViewerPage';
import ProfilePage from './pages/user/ProfilePage';
import AdminDashboard from './pages/admin/AdminDashboard';
import UserManagementPage from './pages/admin/UserManagementPage';
import DocumentManagementPage from './pages/admin/DocumentManagementPage';
import GeoFenceSetupPage from './pages/admin/GeoFenceSetupPage';
import AccessHistoryPage from './pages/admin/AccessHistoryPage';
import ReportsPage from './pages/admin/ReportsPage';
import AdminCurrentLocationPage from './pages/admin/AdminCurrentLocationPage';
import './styles/global.css';

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route
            path="/login"
            element={
              <PublicOnly>
                <LoginPage />
              </PublicOnly>
            }
          />
          <Route
            path="/signup"
            element={
              <PublicOnly>
                <SignupPage />
              </PublicOnly>
            }
          />
          <Route
            path="/admin/login"
            element={
              <PublicOnly>
                <LoginPage admin />
              </PublicOnly>
            }
          />

          <Route
            path="/app"
            element={
              <ProtectedRoute userOnly>
                <UserDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/app/map"
            element={
              <ProtectedRoute userOnly>
                <MapLocationPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/app/documents"
            element={
              <ProtectedRoute userOnly>
                <DocumentAccessPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/app/documents/:id"
            element={
              <ProtectedRoute userOnly>
                <DocumentViewerPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/app/profile"
            element={
              <ProtectedRoute userOnly>
                <ProfilePage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin"
            element={
              <ProtectedRoute adminOnly>
                <AdminDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/users"
            element={
              <ProtectedRoute adminOnly>
                <UserManagementPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/documents"
            element={
              <ProtectedRoute adminOnly>
                <DocumentManagementPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/geofence"
            element={
              <ProtectedRoute adminOnly>
                <GeoFenceSetupPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/location"
            element={
              <ProtectedRoute adminOnly>
                <AdminCurrentLocationPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/history"
            element={
              <ProtectedRoute adminOnly>
                <AccessHistoryPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/reports"
            element={
              <ProtectedRoute adminOnly>
                <ReportsPage />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
