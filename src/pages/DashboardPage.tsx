import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { getExpenses } from '../services/api';
import type { Expense } from '../types';
import { getCategoryEmoji } from '../utils/categoryEmoji';
import { useNavigate } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import toast from 'react-hot-toast';
import Skeleton from 'react-loading-skeleton';
import 'react-loading-skeleton/dist/skeleton.css';

// `hour` is 0-23 in the user's own timezone
function getGreeting(hour: number) {
  if (hour >= 5 && hour < 12) return 'Good morning';
  if (hour >= 12 && hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export default function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [expRes] = await Promise.all([getExpenses()]);
      setExpenses(expRes.data);
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  const now = new Date();
  const currentMonth = now.getMonth();
  const currentYear = now.getFullYear();
  const thisMonthExpenses = expenses.filter((e) => {
    const d = new Date(e.expenseDate);
    return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
  });
  const thisMonthTotal = thisMonthExpenses.reduce((sum, e) => sum + parseFloat(e.amount), 0);
  const totalCategories = new Set(thisMonthExpenses.filter(e => e.tag).map((e) => e.tag!.name)).size;

  // Category breakdown
  const categoryMap = new Map<string, { total: number; color: string }>();
  thisMonthExpenses.forEach((e) => {
    const name = e.tag?.name || 'Uncategorized';
    const color = e.tag?.color || '#6b7280';
    const existing = categoryMap.get(name) || { total: 0, color };
    existing.total += parseFloat(e.amount);
    categoryMap.set(name, existing);
  });
  const categories = Array.from(categoryMap.entries())
    .sort((a, b) => b[1].total - a[1].total);

  // Recent expenses (last 5)
  const recentExpenses = [...expenses]
    .sort((a, b) => new Date(b.expenseDate).getTime() - new Date(a.expenseDate).getTime())
    .slice(0, 5);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-IN', {
      month: 'short',
      day: 'numeric',
    });
  };

  if (loading) {
    return (
      <div className="dashboard-page">
        {/* Header skeleton */}
        <div className="dashboard-header">
          <div className="dashboard-greeting">
            <Skeleton height={20} width={120} style={{ marginBottom: '8px' }} />
            <Skeleton height={32} width={200} />
          </div>
        </div>

        {/* Total card skeleton */}
        <div className="total-card" style={{ marginBottom: '28px' }}>
          <div className="total-card-content">
            <Skeleton height={16} width={100} style={{ marginBottom: '12px' }} />
            <Skeleton height={48} width="80%" style={{ marginBottom: '16px' }} />
            <div style={{ display: 'flex', gap: '16px', marginTop: '16px' }}>
              <Skeleton height={16} width={60} />
              <Skeleton height={16} width={60} />
            </div>
          </div>
        </div>

        {/* Category section skeleton */}
        <div className="section">
          <Skeleton height={20} width={150} style={{ marginBottom: '16px' }} />
          <div className="category-list">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="category-item">
                <Skeleton circle height={10} width={10} style={{ marginRight: '8px' }} />
                <Skeleton height={14} width="60%" style={{ flex: 1 }} />
                <Skeleton height={14} width={80} />
              </div>
            ))}
          </div>
        </div>

        {/* Recent expenses skeleton */}
        <div className="section">
          <Skeleton height={20} width={150} style={{ marginBottom: '16px' }} />
          <div className="recent-list">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="expense-card">
                <Skeleton circle height={42} width={42} style={{ marginRight: '12px' }} />
                <div style={{ flex: 1 }}>
                  <Skeleton height={14} width="70%" style={{ marginBottom: '4px' }} />
                  <Skeleton height={12} width="50%" />
                </div>
                <Skeleton height={14} width={60} />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-page">
      <div className="dashboard-header">
        <div className="dashboard-greeting">
          <p className="greeting-label">{getGreeting(now.getHours())},</p>
          <h1 className="greeting-name">{user?.name || 'User'}</h1>
        </div>
        <div className="dashboard-avatar" onClick={() => navigate('/profile')}>
          <span>{user?.name?.charAt(0).toUpperCase() || 'U'}</span>
        </div>
      </div>

      {/* Total Spent Card */}
      <div className="total-card">
        <div className="total-card-bg" />
        <div className="total-card-content">
          <p className="total-label">Monthly Spent</p>
          <h2 className="total-amount">{formatCurrency(thisMonthTotal)}</h2>
          <div className="total-meta">
            <div className="total-meta-item">
              <span className="meta-label">Transactions</span>
              <span className="meta-value">{thisMonthExpenses.length}</span>
            </div>
            <div className="total-meta-divider" />
            <div className="total-meta-item">
              <span className="meta-label">Categories</span>
              <span className="meta-value">{totalCategories}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Spending by Category */}
      {categories.length > 0 && (
        <div className="section">
          <div className="section-header">
            <h3>Spending by Category</h3>
            <span className="section-subtitle">This month</span>
          </div>
          <div className="category-list">
            {categories.map(([name, { total, color }]) => (
              <div key={name} className="category-item">
                <div className="category-emoji" style={{ backgroundColor: color }} aria-hidden>
                  {getCategoryEmoji(name)}
                </div>
                <span className="category-name">{name}</span>
                <span className="category-amount">{formatCurrency(total)}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recent Expenses */}
      <div className="section">
        <div className="section-header">
          <h3>Recent Expenses</h3>
          <button className="see-all-btn" onClick={() => navigate('/expenses')}>
            See All <ArrowUpRight size={14} />
          </button>
        </div>
        <div className="recent-list">
          {recentExpenses.length === 0 ? (
            <div className="empty-state">
              <p>No expenses yet. Start tracking!</p>
            </div>
          ) : (
            recentExpenses.map((exp) => (
              <div key={exp.id} className="expense-card" onClick={() => navigate('/expenses')}>
                <div
                  className="expense-icon"
                  style={{ backgroundColor: exp.tag?.color || '#6b7280' }}
                  aria-hidden
                >
                  {getCategoryEmoji(exp.tag?.name)}
                </div>
                <div className="expense-info">
                  <h4>{exp.title}</h4>
                  <p>{exp.tag?.name || 'Uncategorized'} • {formatDate(exp.expenseDate)}</p>
                </div>
                <span className="expense-amount">
                  -{formatCurrency(parseFloat(exp.amount))}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
