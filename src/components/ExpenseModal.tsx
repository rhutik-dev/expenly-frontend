import { useState, useEffect } from 'react';
import type { Expense, Tag } from '../types';
import { getCategoryEmoji } from '../utils/categoryEmoji';

interface ExpenseModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (expense: {
    title: string;
    amount: number;
    currency: string;
    notes?: string;
    expenseDate: string;
    tagId?: string;
  }) => void;
  tags: Tag[];
  expense?: Expense | null;
}

export default function ExpenseModal({ isOpen, onClose, onSave, tags, expense }: ExpenseModalProps) {
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState('INR');
  const [date, setDate] = useState('');
  const [selectedTag, setSelectedTag] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (expense) {
      setTitle(expense.title);
      setAmount(parseFloat(expense.amount).toString());
      setCurrency(expense.currency);
      setDate(expense.expenseDate.split('T')[0]);
      setSelectedTag(expense.tagId || '');
      setNotes(expense.notes || '');
    } else {
      setTitle('');
      setAmount('');
      setCurrency('INR');
      setDate(new Date().toISOString().split('T')[0]);
      setSelectedTag('');
      setNotes('');
    }
  }, [expense, isOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave({
        title,
        amount: parseFloat(amount),
        currency,
        notes: notes || undefined,
        expenseDate: new Date(date).toISOString(),
        tagId: selectedTag || undefined,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <button className="modal-close-btn" onClick={onClose}>Cancel</button>
          <h2>{expense ? 'Edit Expense' : 'New Expense'}</h2>
          <button
            className="modal-save-btn"
            onClick={handleSubmit}
            disabled={!title || !amount || saving}
          >
            {saving ? '...' : 'Save'}
          </button>
        </div>

        <form className="modal-form" onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Grocery Shopping"
              required
              id="expense-title-input"
            />
          </div>

          <div className="form-row">
            <div className="form-group flex-1">
              <label>Amount</label>
              <input
                type="number"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="850"
                step="0.01"
                min="0"
                required
                id="expense-amount-input"
              />
            </div>
            <div className="form-group currency-group">
              <label>Currency</label>
              <select value={currency} onChange={(e) => setCurrency(e.target.value)} id="expense-currency-select">
                <option value="INR">INR ₹</option>
                <option value="USD">USD $</option>
                <option value="EUR">EUR €</option>
                <option value="GBP">GBP £</option>
              </select>
            </div>
          </div>

          <div className="form-group">
            <label>Date</label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
              id="expense-date-input"
            />
          </div>

          <div className="form-group">
            <label>Category</label>
            <div className="tag-chips">
              {tags.map((tag) => (
                <button
                  type="button"
                  key={tag.id}
                  className={`tag-chip ${selectedTag === tag.id ? 'selected' : ''}`}
                  style={{
                    '--tag-color': tag.color,
                    backgroundColor: selectedTag === tag.id ? tag.color : 'transparent',
                    borderColor: tag.color,
                    color: selectedTag === tag.id ? '#fff' : tag.color,
                  } as React.CSSProperties}
                  onClick={() => setSelectedTag(selectedTag === tag.id ? '' : tag.id)}
                >
                  <span aria-hidden>{getCategoryEmoji(tag.name)}</span> {tag.name}
                </button>
              ))}
            </div>
          </div>

          <div className="form-group">
            <label>Notes (optional)</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Add a note..."
              rows={3}
              id="expense-notes-input"
            />
          </div>
        </form>
      </div>
    </div>
  );
}
