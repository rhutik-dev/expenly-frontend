import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { signin, signinAsGuest, signup } from '../services/api';
import toast from 'react-hot-toast';
import { Wallet } from 'lucide-react';
import Footer from '../components/Footer';

export default function LoginPage() {
  const [isSignup, setIsSignup] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { login, isAuthenticated, isLoading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      navigate('/', { replace: true });
    }
  }, [isAuthenticated, isLoading, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      let result;
      if (isSignup) {
        result = await signup(name, email, password);
      } else {
        result = await signin(email, password);
      }
      login(result.data, result.token, { welcome: isSignup });
      toast.success(result.message);
      navigate('/');
    } catch (err: any) {
      toast.error(err.message || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  const handleGuest = async () => {
    setLoading(true);
    try {
      const result = await signinAsGuest();
      login(result.data, result.token, { welcome: true });
      toast.success(result.message);
      navigate('/');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not enter guest mode');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-container">
        <div className="auth-brand">
          <div className="auth-logo">
            <Wallet size={28} />
          </div>
          <h1>ExpenseTrack</h1>
        </div>

        <div className="auth-welcome">
          <h2>{isSignup ? 'Create account' : 'Welcome back'}</h2>
          <p>{isSignup ? 'Start tracking your expenses' : 'Sign in to your account'}</p>
        </div>

        <form className="auth-form" onSubmit={handleSubmit}>
          {isSignup && (
            <div className="form-group">
              <label>Name</label>
              <input
                type="text"
                placeholder="John Doe"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                id="auth-name-input"
              />
            </div>
          )}
          <div className="form-group">
            <label>Email</label>
            <input
              type="email"
              placeholder="john@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              id="auth-email-input"
            />
          </div>
          <div className="form-group">
            <label>Password</label>
            <input
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              id="auth-password-input"
            />
          </div>

          <button type="submit" className="auth-submit-btn" disabled={loading} id="auth-submit-btn">
            {loading ? (
              <span className="spinner" />
            ) : isSignup ? (
              'Sign Up'
            ) : (
              'Sign In'
            )}
          </button>
        </form>

        <button
          type="button"
          className="auth-guest-btn"
          onClick={handleGuest}
          disabled={loading}
          id="auth-guest-btn"
        >
          Continue as guest
        </button>

        <p className="auth-toggle">
          {isSignup ? 'Already have an account?' : "Don't have an account?"}{' '}
          <button onClick={() => setIsSignup(!isSignup)} className="auth-toggle-btn">
            {isSignup ? 'Sign In' : 'Sign Up'}
          </button>
        </p>

        <Footer />
      </div>
    </div>
  );
}
