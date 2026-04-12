import { useLocation, useNavigate } from 'react-router-dom';
import { Home, Receipt, MessageCircle, User } from 'lucide-react';

const navItems = [
  { path: '/', icon: Home, label: 'Home' },
  { path: '/expenses', icon: Receipt, label: 'Expenses' },
  { path: '/chat', icon: MessageCircle, label: 'AI Chat' },
  { path: '/profile', icon: User, label: 'Profile' },
];

export default function BottomNav() {
  const location = useLocation();
  const navigate = useNavigate();

  return (
    <nav className="bottom-nav">
      {navItems.map((item) => {
        const isActive = location.pathname === item.path;
        return (
          <button
            key={item.path}
            className={`bottom-nav-item ${isActive ? 'active' : ''}`}
            onClick={() => navigate(item.path)}
            id={`nav-${item.label.toLowerCase().replace(' ', '-')}`}
          >
            <item.icon size={22} strokeWidth={isActive ? 2.5 : 1.5} />
            <span>{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
