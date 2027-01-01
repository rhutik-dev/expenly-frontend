import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import ProtectedRoute from './components/ProtectedRoute';
import BottomNav from './components/BottomNav';
import Sidebar from './components/Sidebar';
import Footer from './components/Footer';
import GuestBanner from './components/GuestBanner';
import WelcomeModal from './components/WelcomeModal';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import ExpensesPage from './pages/ExpensesPage';
import ChatPage from './pages/ChatPage';
import ProfilePage from './pages/ProfilePage';
import './App.css';

function AppLayout() {
  const location = useLocation();
  const showNav = location.pathname !== '/login';
  const isDesktop = window.innerWidth >= 768;

  return (
    <div className="app-shell">
      {showNav && isDesktop && <Sidebar />}
      <main className={`app-main ${showNav ? (isDesktop ? 'with-sidebar' : 'with-nav') : ''}`}>
        {showNav && <GuestBanner />}
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <DashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/expenses"
            element={
              <ProtectedRoute>
                <ExpensesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/chat"
            element={
              <ProtectedRoute>
                <ChatPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <ProfilePage />
              </ProtectedRoute>
            }
          />
        </Routes>
        {/* The chat fills the screen, and the login page places its own footer */}
        {showNav && location.pathname !== '/chat' && <Footer />}
      </main>
      {showNav && !isDesktop && <BottomNav />}
      <WelcomeModal />
      <Toaster
        position="top-center"
        toastOptions={{
          style: {
            background: 'var(--bg-card)',
            color: 'var(--text-primary)',
            border: '1px solid var(--border)',
            borderRadius: '12px',
            fontSize: '14px',
          },
        }}
      />
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <AppLayout />
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}
