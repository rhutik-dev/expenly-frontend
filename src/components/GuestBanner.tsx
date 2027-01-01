import { useAuth } from '../context/AuthContext';

export default function GuestBanner() {
  const { user, logout } = useAuth();
  if (!user?.isGuest) return null;

  return (
    <div className="guest-banner" role="status">
      <span>Guest mode: sample data, shared with other guests and reset regularly.</span>
      {/* Logging out sends the visitor to the login page */}
      <button type="button" onClick={logout}>
        Sign up
      </button>
    </div>
  );
}
