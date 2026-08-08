import { useState } from 'react';
import AppLayout from '../../components/layout/AppLayout';
import PasswordField from '../../components/PasswordField';
import api from '../../api/client';
import { useAuth } from '../../context/AuthContext';

export default function ProfilePage() {
  const { user, updateUser } = useAuth();
  const [profile, setProfile] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    organization: user?.organization || '',
  });
  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '' });
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const saveProfile = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      const { data } = await api.put('/auth/profile', profile);
      updateUser(data.user);
      setMessage('Profile updated');
    } catch (err) {
      setError(err.response?.data?.message || 'Update failed');
    }
  };

  const savePassword = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      await api.put('/auth/password', passwords);
      setPasswords({ currentPassword: '', newPassword: '' });
      setMessage('Password updated');
    } catch (err) {
      setError(err.response?.data?.message || 'Password update failed');
    }
  };

  return (
    <AppLayout title="Profile" subtitle="Manage your identity and session credentials">
      {message && <div className="alert alert-success mb-2">{message}</div>}
      {error && <div className="alert alert-error mb-2">{error}</div>}

      <div className="split-2">
        <form className="card" style={{ padding: '1.2rem' }} onSubmit={saveProfile}>
          <h3>Profile details</h3>
          <div className="form-stack mt-2">
            <div className="field">
              <label>Name</label>
              <input value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} />
            </div>
            <div className="field">
              <label>Email</label>
              <input value={user?.email || ''} disabled />
            </div>
            <div className="field">
              <label>Phone</label>
              <input value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} />
            </div>
            <div className="field">
              <label>Organization</label>
              <input value={profile.organization} onChange={(e) => setProfile({ ...profile, organization: e.target.value })} />
            </div>
            <button className="btn btn-primary">Save profile</button>
          </div>
        </form>

        <form className="card" style={{ padding: '1.2rem' }} onSubmit={savePassword}>
          <h3>Change password</h3>
          <div className="form-stack mt-2">
            <PasswordField
              label="Current password"
              id="current-password"
              required
              value={passwords.currentPassword}
              onChange={(e) => setPasswords({ ...passwords, currentPassword: e.target.value })}
              autoComplete="current-password"
            />
            <PasswordField
              label="New password"
              id="new-password"
              required
              minLength={3}
              value={passwords.newPassword}
              onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })}
              autoComplete="new-password"
            />
            <button className="btn btn-primary">Update password</button>
          </div>
        </form>
      </div>
    </AppLayout>
  );
}
