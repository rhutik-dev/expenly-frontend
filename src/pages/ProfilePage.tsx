import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  getUserProfile,
  getExpenses,
  updateUserProfile,
  changePassword,
} from '../services/api';
import {
  LogOut,
  ChevronRight,
  Bell,
  DollarSign,
  Lock,
  Pencil,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import Skeleton from 'react-loading-skeleton';
import 'react-loading-skeleton/dist/skeleton.css';
import EditProfileModal from '../components/EditProfileModal';
import ChangePasswordModal from '../components/ChangePasswordModal';

export default function ProfilePage() {
  const { user, logout, updateUser, isLoading } = useAuth();
  const navigate = useNavigate();
  const [totalExpenses, setTotalExpenses] = useState(0);
  const [loading, setLoading] = useState(true);
  const [editOpen, setEditOpen] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const hasLoadedRef = useRef(false);

  useEffect(() => {
    if (isLoading || !user || hasLoadedRef.current) return; // Wait for auth context to restore user
    hasLoadedRef.current = true;
    loadProfile();
  }, [isLoading]);

  const loadProfile = async () => {
    try {
      const [profileRes, expRes] = await Promise.all([
        getUserProfile(user!.id),
        getExpenses(),
      ]);
      updateUser({ ...user, ...profileRes.data });

      const now = new Date();
      const thisMonthTotal = expRes.data
        .filter((e: any) => {
          const d = new Date(e.expenseDate);
          return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
        })
        .reduce((sum: number, e: any) => sum + parseFloat(e.amount), 0);

      setTotalExpenses(thisMonthTotal);
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
    toast.success('Logged out successfully');
  };

  const handleUpdateProfile = async (data: { name: string; email: string }) => {
    if (!user) return;
    try {
      const res = await updateUserProfile(user.id, data);
      updateUser({ ...user, ...res.data });
      toast.success('Profile updated');
    } catch (err: any) {
      toast.error(err.message || 'Failed to update profile');
      throw err;
    }
  };

  const handleChangePassword = async (data: {
    currentPassword: string;
    newPassword: string;
  }) => {
    try {
      await changePassword(data);
      toast.success('Password changed');
    } catch (err: any) {
      toast.error(err.message || 'Failed to change password');
      throw err;
    }
  };

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(amount);

  const formatDate = (date: string) =>
    new Date(date).toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });

  if (loading) {
    return (
      <div className="profile-page">
        {/* Header skeleton */}
        <div className="profile-header-section">
          <Skeleton height={32} width={120} />
        </div>

        {/* Profile card skeleton */}
        <div className="profile-card">
          <Skeleton circle height={76} width={76} style={{ marginBottom: '16px' }} />
          <Skeleton height={20} width={150} style={{ marginBottom: '8px' }} />
          <Skeleton height={16} width={180} style={{ marginBottom: '12px' }} />
          <Skeleton height={20} width={80} />
        </div>

        {/* Stats skeleton */}
        <div className="profile-stat-card">
          <Skeleton height={14} width="40%" style={{ marginBottom: '8px' }} />
          <Skeleton height={24} width="60%" />
        </div>

        {/* Settings section skeleton */}
        <div className="settings-section">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="settings-item" style={{ padding: '16px 20px' }}>
              <Skeleton circle height={38} width={38} style={{ marginRight: '12px' }} />
              <Skeleton height={15} width="50%" style={{ flex: 1 }} />
              <Skeleton circle height={18} width={18} />
            </div>
          ))}
        </div>

        {/* Logout button skeleton */}
        <Skeleton height={48} width="100%" style={{ borderRadius: '10px' }} />

        {/* Meta skeleton */}
        <div className="profile-meta">
          <Skeleton height={14} width={150} />
        </div>
      </div>
    );
  }

  return (
    <div className="profile-page">
      <div className="profile-header-section">
        <h1>Profile</h1>
      </div>

      {/* User card */}
      <div className="profile-card">
        <div className="profile-avatar-large">
          <span>{user?.name?.charAt(0).toUpperCase() || 'U'}</span>
        </div>
        <h2 className="profile-name">{user?.name}</h2>
        <p className="profile-email">{user?.email}</p>
        <span className="profile-badge">{user?.role}</span>
        {!user?.isGuest && (
          <button
            type="button"
            className="edit-profile-btn"
            onClick={() => setEditOpen(true)}
            id="edit-profile-btn"
            style={{
              marginTop: 16,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '8px 16px',
              borderRadius: 8,
              border: '1px solid var(--border, #e5e7eb)',
              background: 'transparent',
              color: 'inherit',
              cursor: 'pointer',
              fontSize: 14,
            }}
          >
            <Pencil size={14} />
            Edit Profile
          </button>
        )}
      </div>

      {/* Stats */}
      <div className="profile-stat-card">
        <div className="stat-label">Total expenses this month</div>
        <div className="stat-value">{formatCurrency(totalExpenses)}</div>
      </div>

      {/* Settings */}
      <div className="settings-section">
        <div className="settings-item">
          <div className="settings-icon">
            <Bell size={20} />
          </div>
          <span>Notification Settings</span>
          <ChevronRight size={18} className="settings-chevron" />
        </div>
        <div className="settings-item">
          <div className="settings-icon">
            <DollarSign size={20} />
          </div>
          <span>Currency Preference</span>
          <span className="settings-value">INR</span>
          <ChevronRight size={18} className="settings-chevron" />
        </div>
        {!user?.isGuest && (
          <div
            className="settings-item"
            role="button"
            tabIndex={0}
            onClick={() => setPasswordOpen(true)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') setPasswordOpen(true);
            }}
            style={{ cursor: 'pointer' }}
            id="change-password-btn"
          >
            <div className="settings-icon">
              <Lock size={20} />
            </div>
            <span>Change Password</span>
            <ChevronRight size={18} className="settings-chevron" />
          </div>
        )}
      </div>

      {/* Logout */}
      <button className="logout-btn" onClick={handleLogout} id="logout-btn">
        <LogOut size={20} />
        Sign Out
      </button>

      <div className="profile-meta">
        <p>Member since {user?.createdAt ? formatDate(user.createdAt) : '—'}</p>
      </div>

      <EditProfileModal
        isOpen={editOpen}
        onClose={() => setEditOpen(false)}
        onSave={handleUpdateProfile}
        initialName={user?.name || ''}
        initialEmail={user?.email || ''}
      />

      <ChangePasswordModal
        isOpen={passwordOpen}
        onClose={() => setPasswordOpen(false)}
        onSave={handleChangePassword}
      />
    </div>
  );
}
