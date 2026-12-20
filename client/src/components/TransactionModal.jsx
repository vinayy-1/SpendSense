import React, { useEffect, useState } from 'react';
import Modal from './Modal';
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES, PAYMENT_METHODS } from '../constants/categories';
import { getTodayInputDate } from '../utils/format';

const INITIAL_FORM = {
  title: '',
  amount: '',
  type: 'expense',
  category: 'Food',
  date: getTodayInputDate(),
  paymentMethod: 'Card',
  notes: '',
};

export default function TransactionModal({ isOpen, transaction, onClose, onSave }) {
  const [form, setForm] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [apiError, setApiError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    if (transaction) {
      setForm({
        title: transaction.title || '',
        amount: String(transaction.amount ?? ''),
        type: transaction.type || 'expense',
        category: transaction.category || 'Food',
        date: transaction.date ? new Date(transaction.date).toISOString().slice(0, 10) : getTodayInputDate(),
        paymentMethod: transaction.paymentMethod || 'Card',
        notes: transaction.notes || '',
      });
    } else {
      setForm({ ...INITIAL_FORM, date: getTodayInputDate() });
    }
    setErrors({});
    setApiError('');
  }, [isOpen, transaction]);

  const categories = form.type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  function handleTypeSwitch(nextType) {
    const nextCategories = nextType === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
    setForm((prev) => ({
      ...prev,
      type: nextType,
      category: nextCategories.includes(prev.category) ? prev.category : nextCategories[0],
    }));
  }

  function validate() {
    const next = {};
    if (!form.title.trim() || form.title.trim().length < 2) {
      next.title = 'Title must be at least 2 characters.';
    }
    const amt = Number(form.amount);
    if (!form.amount || Number.isNaN(amt) || amt <= 0) {
      next.amount = 'Enter a valid amount greater than 0.';
    }
    if (!form.date) {
      next.date = 'Select a transaction date.';
    }
    if (form.notes.length > 300) {
      next.notes = 'Notes cannot exceed 300 characters.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    setApiError('');
    try {
      await onSave({
        title: form.title.trim(),
        amount: Number(form.amount),
        type: form.type,
        category: form.category,
        date: form.date,
        paymentMethod: form.paymentMethod,
        notes: form.notes.trim(),
      });
      onClose();
    } catch (err) {
      if (err.errors?.length) {
        const mapped = {};
        err.errors.forEach((item) => {
          mapped[item.field] = item.message;
        });
        setErrors(mapped);
      } else {
        setApiError(err.message || 'Could not save transaction.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      title={transaction ? 'Edit transaction' : 'Add transaction'}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </button>
          <button type="submit" form="tx-form" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Saving...' : transaction ? 'Save changes' : 'Add transaction'}
          </button>
        </>
      }
    >
      <form id="tx-form" className="form-stack" onSubmit={handleSubmit} noValidate>
        {apiError && <div className="error-banner" style={{ marginBottom: 0 }}>{apiError}</div>}

        <div className="field">
          <label>Transaction type</label>
          <div className="segmented">
            <button
              type="button"
              className={form.type === 'expense' ? 'active-expense' : ''}
              onClick={() => handleTypeSwitch('expense')}
            >
              Expense
            </button>
            <button
              type="button"
              className={form.type === 'income' ? 'active-income' : ''}
              onClick={() => handleTypeSwitch('income')}
            >
              Income
            </button>
          </div>
        </div>

        <div className="field">
          <label htmlFor="tx-title">Title</label>
          <input
            id="tx-title"
            className="input"
            placeholder="e.g., Weekly groceries"
            value={form.title}
            onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
            maxLength={100}
          />
          {errors.title && <div className="field-error">{errors.title}</div>}
        </div>

        <div className="form-row">
          <div className="field">
            <label htmlFor="tx-amount">Amount</label>
            <input
              id="tx-amount"
              className="input"
              type="number"
              step="0.01"
              min="0.01"
              placeholder="0.00"
              value={form.amount}
              onChange={(e) => setForm((p) => ({ ...p, amount: e.target.value }))}
            />
            {errors.amount && <div className="field-error">{errors.amount}</div>}
          </div>

          <div className="field">
            <label htmlFor="tx-date">Date</label>
            <input
              id="tx-date"
              className="input"
              type="date"
              value={form.date}
              onChange={(e) => setForm((p) => ({ ...p, date: e.target.value }))}
            />
            {errors.date && <div className="field-error">{errors.date}</div>}
          </div>
        </div>

        <div className="form-row">
          <div className="field">
            <label htmlFor="tx-category">Category</label>
            <select
              id="tx-category"
              className="select"
              value={form.category}
              onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
            >
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="tx-method">Payment method</label>
            <select
              id="tx-method"
              className="select"
              value={form.paymentMethod}
              onChange={(e) => setForm((p) => ({ ...p, paymentMethod: e.target.value }))}
            >
              {PAYMENT_METHODS.map((method) => (
                <option key={method} value={method}>
                  {method}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="field">
          <label htmlFor="tx-notes">Notes (optional)</label>
          <textarea
            id="tx-notes"
            className="textarea"
            rows={2}
            placeholder="Add context or receipt reference"
            value={form.notes}
            onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
            maxLength={300}
          />
          {errors.notes && <div className="field-error">{errors.notes}</div>}
        </div>
      </form>
    </Modal>
  );
}
