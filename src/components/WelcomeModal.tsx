import { useEffect } from 'react';
import { List, MessageCircle, PieChart, Search } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const features = [
  {
    icon: PieChart,
    title: 'Monthly dashboard',
    text: 'See what you spent this month and which categories it went to.',
  },
  {
    icon: List,
    title: 'Expense tracking',
    text: 'Add, edit and delete expenses with a category, date and notes.',
  },
  {
    icon: Search,
    title: 'Search and filters',
    text: 'Find any expense by its title, notes or category.',
  },
  {
    icon: MessageCircle,
    title: 'AI assistant',
    text: 'Ask about your recent spending and get tips to save money.',
  },
];

export default function WelcomeModal() {
  const { user, showWelcome, dismissWelcome } = useAuth();
  const isOpen = showWelcome && !!user;

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => e.key === 'Escape' && dismissWelcome();
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, dismissWelcome]);

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={dismissWelcome}>
      <div
        className="modal-content welcome-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="welcome-title"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="welcome-title">
          {user.isGuest ? 'Welcome to ExpenseTrack' : `Welcome, ${user.name}`}
        </h2>
        <p className="welcome-intro">
          {user.isGuest
            ? 'We added sample expenses so you can try everything. Guest data is shared, so please don’t enter real details.'
            : 'Your account is ready. Here’s what you can do:'}
        </p>

        <ul className="welcome-features">
          {features.map(({ icon: Icon, title, text }) => (
            <li key={title}>
              <Icon size={20} aria-hidden />
              <div>
                <h3>{title}</h3>
                <p>{text}</p>
              </div>
            </li>
          ))}
        </ul>

        <button
          type="button"
          className="auth-submit-btn"
          onClick={dismissWelcome}
          id="welcome-start-btn"
          autoFocus
        >
          {user.isGuest ? 'Explore the app' : 'Get started'}
        </button>
      </div>
    </div>
  );
}
