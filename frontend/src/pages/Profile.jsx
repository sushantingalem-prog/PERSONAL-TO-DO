import { useEffect, useState } from 'react';
import api from '../api/axios';
import Navbar from '../components/Navbar';

function Profile({ darkMode, onToggleDarkMode, userName, onUserUpdate }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(true);

  const [profileSaving, setProfileSaving] = useState(false);
  const [profileError, setProfileError] = useState('');
  const [profileSuccess, setProfileSuccess] = useState('');

  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordError, setPasswordError] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState('');

  useEffect(() => {
    async function fetchProfile() {
      setLoading(true);
      setProfileError('');
      try {
        const res = await api.get('/profile');
        setName(res.data.name || '');
        setEmail(res.data.email || '');
      } catch (err) {
        setProfileError(err.response?.data?.message || 'Failed to load profile.');
      } finally {
        setLoading(false);
      }
    }
    fetchProfile();
  }, []);

  async function handleProfileSubmit(e) {
    e.preventDefault();
    setProfileError('');
    setProfileSuccess('');

    if (!name.trim() || !email.trim()) {
      setProfileError('Name and email are required.');
      return;
    }

    setProfileSaving(true);
    try {
      const res = await api.put('/profile', {
        name: name.trim(),
        email: email.trim(),
      });
      localStorage.setItem('user', JSON.stringify(res.data));
      onUserUpdate(res.data.name);
      setProfileSuccess('Profile updated successfully.');
    } catch (err) {
      setProfileError(err.response?.data?.message || 'Failed to update profile.');
    } finally {
      setProfileSaving(false);
    }
  }

  async function handlePasswordSubmit(e) {
    e.preventDefault();
    setPasswordError('');
    setPasswordSuccess('');

    if (!oldPassword) {
      setPasswordError('Please enter your current password.');
      return;
    }
    if (newPassword.length < 6) {
      setPasswordError('New password must be at least 6 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('New passwords do not match.');
      return;
    }

    setPasswordSaving(true);
    try {
      const res = await api.put('/profile/password', {
        oldPassword,
        newPassword,
      });
      setPasswordSuccess(res.data.message || 'Password updated successfully.');
      setOldPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setPasswordError(err.response?.data?.message || 'Failed to update password.');
    } finally {
      setPasswordSaving(false);
    }
  }

  return (
    <div className="app-shell">
      <Navbar
        darkMode={darkMode}
        onToggleDarkMode={onToggleDarkMode}
        userName={userName}
      />

      <main className="container container-narrow">
        <div className="page-header">
          <div>
            <h1>Profile Settings</h1>
            <p className="muted-text">Manage your account details and password</p>
          </div>
        </div>

        {loading ? (
          <div className="status-box">Loading profile...</div>
        ) : (
          <div className="profile-grid">
            {/* Basic Details Card */}
            <section className="card card-accent-indigo">
              <h2>Account Details</h2>
              {profileError && <div className="alert alert-error">{profileError}</div>}
              {profileSuccess && <div className="alert alert-success">{profileSuccess}</div>}

              <form onSubmit={handleProfileSubmit} className="form">
                <div className="form-group">
                  <label htmlFor="profile-name">Full Name</label>
                  <input
                    id="profile-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="profile-email">Email</label>
                  <input
                    id="profile-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>

                <button type="submit" className="btn btn-primary" disabled={profileSaving}>
                  {profileSaving ? 'Saving...' : 'Update Profile'}
                </button>
              </form>
            </section>

            {/* Change Password Card */}
            <section className="card card-accent-teal">
              <h2>Change Password</h2>
              {passwordError && <div className="alert alert-error">{passwordError}</div>}
              {passwordSuccess && (
                <div className="alert alert-success">{passwordSuccess}</div>
              )}

              <form onSubmit={handlePasswordSubmit} className="form">
                <div className="form-group">
                  <label htmlFor="old-password">Current Password</label>
                  <input
                    id="old-password"
                    type="password"
                    value={oldPassword}
                    onChange={(e) => setOldPassword(e.target.value)}
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="new-password">New Password</label>
                  <input
                    id="new-password"
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    minLength={6}
                    placeholder="Minimum 6 characters"
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="confirm-password">Confirm New Password</label>
                  <input
                    id="confirm-password"
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    minLength={6}
                    required
                  />
                </div>

                <button type="submit" className="btn btn-primary" disabled={passwordSaving}>
                  {passwordSaving ? 'Updating...' : 'Change Password'}
                </button>
              </form>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}

export default Profile;

