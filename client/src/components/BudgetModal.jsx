import React, { useEffect, useState } from 'react';
import Modal from './Modal';
import { EXPENSE_CATEGORIES } from '../constants/categories';
import { formatMonthLabel } from '../utils/format';

export default function BudgetModal({ isOpen, month, budget, existingCategories = [], onClose, onSave }) {
  const [category, setCategory] = useState('Food');
  const [limitAmount, setLimitAmount] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if (budget) {
      setCategory(budget.category);
      setLimitAmount(String(budget.limitAmount));
    } else {
      const firstAvailable =
        EXPENSE_CATEGORIES.find((cat) => !existingCategories.includes(cat)) || 'Food';
      setCategory(firstAvailable);
      setLimitAmount('');
    }
    setError('');
  }, [isOpen, budget, existingCategories]);

  async function handleSubmit(e) {
    e.preventDefault();
    const numericLimit = Number(limitAmount);
    if (!limitAmount || Number.isNaN(numericLimit) || numericLimit < 1) {
      setError('Enter a monthly limit of at least 1.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      await onSave({ category, month, limitAmount: numericLimit });
      onClose();
    } catch (err) {
      setError(err.message || 'Could not save budget.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      title={budget ? `Edit ${budget.category} budget` : 'Set category budget'}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </button>
          <button type="submit" form="budget-form" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Saving...' : 'Save budget'}
          </button>
        </>
      }
    >
      <form id="budget-form" className="form-stack" onSubmit={handleSubmit} noValidate>
        <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>
          Monthly spending target for <strong>{formatMonthLabel(month)}</strong>.
        </p>

        {error && <div className="error-banner" style={{ marginBottom: 0 }}>{error}</div>}

        <div className="field">
          <label htmlFor="budget-category">Expense category</label>
          <select
            id="budget-category"
            className="select"
            value={category}
            disabled={Boolean(budget)}
            onChange={(e) => setCategory(e.target.value)}
          >
            {EXPENSE_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
                {!budget && existingCategories.includes(cat) ? ' (updates existing)' : ''}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label htmlFor="budget-limit">Monthly limit</label>
          <input
            id="budget-limit"
            className="input"
            type="number"
            min="1"
            step="1"
            placeholder="e.g., 500"
            value={limitAmount}
            onChange={(e) => setLimitAmount(e.target.value)}
          />
        </div>
      </form>
    </Modal>
  );
}
