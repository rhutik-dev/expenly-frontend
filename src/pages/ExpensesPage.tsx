import { useState, useEffect } from 'react';
import {
  getExpenses,
  getTags,
  addExpense,
  updateExpense,
  deleteExpense,
} from '../services/api';
import type { Expense, Tag } from '../types';
import { getCategoryEmoji } from '../utils/categoryEmoji';
import ExpenseModal from '../components/ExpenseModal';
import { Plus, Search, Trash2, Edit3 } from 'lucide-react';
import toast from 'react-hot-toast';
import Skeleton from 'react-loading-skeleton';
import 'react-loading-skeleton/dist/skeleton.css';

export default function ExpensesPage() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [search, setSearch] = useState('');
  const [filterTag, setFilterTag] = useState('');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [expRes, tagRes] = await Promise.all([getExpenses(), getTags()]);
      setExpenses(expRes.data);
      setTags(tagRes.data);
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleAddExpense = async (data: any) => {
    try {
      await addExpense(data);
      toast.success('Expense added!');
      loadData();
    } catch (err: any) {
      toast.error(err.message);
      throw err;
    }
  };

  const handleUpdateExpense = async (data: any) => {
    if (!editingExpense) return;
    try {
      await updateExpense(editingExpense.id, data);
      toast.success('Expense updated!');
      setEditingExpense(null);
      loadData();
    } catch (err: any) {
      toast.error(err.message);
      throw err;
    }
  };

  const handleDeleteExpense = async (id: string) => {
    if (!confirm('Delete this expense?')) return;
    try {
      await deleteExpense(id);
      toast.success('Expense deleted!');
      loadData();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const filteredExpenses = expenses
    .filter((e) => {
      const matchSearch =
        !search ||
        e.title.toLowerCase().includes(search.toLowerCase()) ||
        (e.notes && e.notes.toLowerCase().includes(search.toLowerCase()));
      const matchTag = !filterTag || e.tagId === filterTag;
      return matchSearch && matchTag;
    })
    .sort((a, b) => new Date(b.expenseDate).getTime() - new Date(a.expenseDate).getTime());

  // Group by date
  const groupedExpenses = new Map<string, Expense[]>();
  filteredExpenses.forEach((exp) => {
    const dateKey = new Date(exp.expenseDate).toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
    const existing = groupedExpenses.get(dateKey) || [];
    existing.push(exp);
    groupedExpenses.set(dateKey, existing);
  });

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(amount);

  if (loading) {
    return (
      <div className="expenses-page">
        {/* Header skeleton */}
        <div className="expenses-header">
          <Skeleton height={32} width={150} />
          <Skeleton height={40} width={100} />
        </div>

        {/* Filter bar skeleton */}
        <div className="filter-bar">
          {[...Array(4)].map((_, i) => (
            <Skeleton key={i} height={36} width={80} style={{ borderRadius: '20px' }} />
          ))}
        </div>

        {/* Search bar skeleton */}
        <div className="search-bar">
          <Skeleton height={40} width="100%" style={{ borderRadius: '10px' }} />
        </div>

        {/* Expense list skeleton */}
        <div className="expense-groups">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="expense-group">
              <Skeleton height={16} width={120} style={{ marginBottom: '12px' }} />
              {[...Array(2)].map((_, j) => (
                <div key={j} className="expense-list-card">
                  <Skeleton circle height={42} width={42} style={{ marginRight: '12px' }} />
                  <div style={{ flex: 1 }}>
                    <Skeleton height={14} width="60%" style={{ marginBottom: '4px' }} />
                    <Skeleton height={12} width="40%" />
                  </div>
                  <Skeleton height={14} width={60} />
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="expenses-page">
      <div className="expenses-header">
        <h1>Expenses</h1>
        <button
          className="add-btn"
          onClick={() => {
            setEditingExpense(null);
            setModalOpen(true);
          }}
          id="add-expense-btn"
        >
          <Plus size={20} /> Add
        </button>
      </div>

      {/* Filter chips */}
      <div className="filter-bar">
        <button
          className={`filter-chip ${filterTag === '' ? 'active' : ''}`}
          onClick={() => setFilterTag('')}
        >
          All
        </button>
        {tags.map((tag) => (
          <button
            key={tag.id}
            className={`filter-chip ${filterTag === tag.id ? 'active' : ''}`}
            style={{
              '--chip-color': tag.color,
            } as React.CSSProperties}
            onClick={() => setFilterTag(filterTag === tag.id ? '' : tag.id)}
          >
            <span aria-hidden>{getCategoryEmoji(tag.name)}</span> {tag.name}
          </button>
        ))}
      </div>

      {/* Search */}
      <div className="search-bar">
        <Search size={18} />
        <input
          type="text"
          placeholder="Search expenses..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          id="search-expenses-input"
        />
      </div>

      {/* Expense list */}
      <div className="expense-groups">
        {filteredExpenses.length === 0 ? (
          <div className="empty-state">
            <p>No expenses found</p>
          </div>
        ) : (
          Array.from(groupedExpenses.entries()).map(([date, exps]) => (
            <div key={date} className="expense-group">
              <h3 className="group-date">{date}</h3>
              {exps.map((exp) => (
                <div key={exp.id} className="expense-list-card">
                  <div
                    className="expense-icon"
                    style={{ backgroundColor: exp.tag?.color || '#6b7280' }}
                    aria-hidden
                  >
                    {getCategoryEmoji(exp.tag?.name)}
                  </div>
                  <div className="expense-info">
                    <h4>{exp.title}</h4>
                    <p>
                      <span
                        className="expense-tag-badge"
                        style={{ backgroundColor: exp.tag?.color || '#6b7280' }}
                      >
                        {exp.tag?.name || 'Uncategorized'}
                      </span>
                    </p>
                  </div>
                  <div className="expense-actions-col">
                    <span className="expense-amount">
                      -{formatCurrency(parseFloat(exp.amount))}
                    </span>
                    <div className="expense-action-btns">
                      <button
                        className="action-btn edit"
                        onClick={() => {
                          setEditingExpense(exp);
                          setModalOpen(true);
                        }}
                        title="Edit"
                      >
                        <Edit3 size={15} />
                      </button>
                      <button
                        className="action-btn delete"
                        onClick={() => handleDeleteExpense(exp.id)}
                        title="Delete"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ))
        )}
      </div>

      <ExpenseModal
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingExpense(null);
        }}
        onSave={editingExpense ? handleUpdateExpense : handleAddExpense}
        tags={tags}
        expense={editingExpense}
      />
    </div>
  );
}
