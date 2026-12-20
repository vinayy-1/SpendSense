import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { Plus, Target, Pencil, Trash2, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatCurrency, getCurrentMonth } from '../utils/format';
import { getCategoryColor } from '../constants/categories';
import MonthPicker from '../components/MonthPicker';
import StatCard from '../components/StatCard';
import BudgetModal from '../components/BudgetModal';
import ConfirmDialog from '../components/ConfirmDialog';
import { LoadingSpinner, EmptyState, ErrorBanner } from '../components/Feedback';

const STATUS_LABEL = {
  on_track: 'On track',
  warning: 'Warning',
  exceeded: 'Exceeded',
};

export default function BudgetsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const currency = user?.currency || 'USD';

  const [month, setMonth] = useState(getCurrentMonth());
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingBudget, setEditingBudget] = useState(null);
  const [deletingBudget, setDeletingBudget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadBudgets = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.getBudgets(month);
      setData(res.data);
    } catch (err) {
      setError(err.message || 'Failed to load budgets.');
    } finally {
      setLoading(false);
    }
  }, [month]);

  useEffect(() => {
    loadBudgets();
  }, [loadBudgets]);

  async function handleSave(payload) {
    await api.upsertBudget(payload);
    showToast(`Budget saved for ${payload.category}.`);
    loadBudgets();
  }

  async function handleDelete() {
    if (!deletingBudget) return;
    setDeleting(true);
    try {
      await api.deleteBudget(deletingBudget._id);
      showToast('Budget deleted.');
      setDeletingBudget(null);
      loadBudgets();
    } catch (err) {
      showToast(err.message || 'Could not delete budget.', 'error');
    } finally {
      setDeleting(false);
    }
  }

  const items = data?.items || [];
  const existingCategories = useMemo(
    () => (data?.items ? data.items.map((i) => i.category) : []),
    [data]
  );
  const summary = data?.summary || {
    limitAmount: 0,
    spent: 0,
    remaining: 0,
    percentage: 0,
    exceededCount: 0,
    warningCount: 0,
    count: 0,
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Budgets</h1>
          <p className="page-subtitle">Set monthly limits per category and catch overspending early.</p>
        </div>
        <div className="header-actions">
          <MonthPicker month={month} onChange={setMonth} />
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setEditingBudget(null);
              setModalOpen(true);
            }}
          >
            <Plus size={16} />
            Set budget
          </button>
        </div>
      </div>

      <ErrorBanner message={error} onRetry={loadBudgets} />

      {loading && !data ? (
        <div className="card">
          <LoadingSpinner label="Loading monthly budgets..." />
        </div>
      ) : (
        <>
          <div className="stats-grid">
            <StatCard
              label="Total Budgeted"
              value={formatCurrency(summary.limitAmount, currency)}
              meta={`${summary.count} categories tracked`}
              icon={Target}
              tone="primary"
            />
            <StatCard
              label="Spent Against Budgets"
              value={formatCurrency(summary.spent, currency)}
              meta={`${summary.percentage}% of total limit used`}
              icon={AlertTriangle}
              tone={summary.percentage >= 100 ? 'expense' : summary.percentage >= 80 ? 'warning' : 'income'}
            />
            <StatCard
              label="Remaining Budget"
              value={formatCurrency(summary.remaining, currency)}
              meta={summary.remaining < 0 ? 'Over total monthly limit' : 'Available to spend'}
              icon={CheckCircle2}
              tone={summary.remaining < 0 ? 'expense' : 'income'}
            />
            <StatCard
              label="At Risk / Exceeded"
              value={`${summary.warningCount + summary.exceededCount}`}
              meta={`${summary.exceededCount} exceeded · ${summary.warningCount} warning`}
              icon={AlertTriangle}
              tone="warning"
            />
          </div>

          {items.length === 0 ? (
            <div className="card">
              <EmptyState
                icon={Target}
                title="No budgets configured for this month"
                description="Create spending limits for categories like Food, Housing, or Entertainment to track progress automatically."
                action={
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => {
                      setEditingBudget(null);
                      setModalOpen(true);
                    }}
                  >
                    <Plus size={15} /> Create first budget
                  </button>
                }
              />
            </div>
          ) : (
            <div className="budget-grid">
              {items.map((budget) => (
                <div className="card budget-card" key={budget._id}>
                  <div className="budget-card-head">
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span
                          className="dot"
                          style={{ backgroundColor: getCategoryColor(budget.category), width: 10, height: 10 }}
                        />
                        <h3 style={{ fontSize: 15, fontWeight: 700 }}>{budget.category}</h3>
                      </div>
                      <span className={`badge badge-${budget.status}`} style={{ width: 'fit-content' }}>
                        {STATUS_LABEL[budget.status]} · {budget.percentage}%
                      </span>
                    </div>

                    <div style={{ display: 'flex', gap: 2 }}>
                      <button
                        type="button"
                        className="btn-icon"
                        onClick={() => {
                          setEditingBudget(budget);
                          setModalOpen(true);
                        }}
                        aria-label={`Edit ${budget.category} budget`}
                      >
                        <Pencil size={15} />
                      </button>
                      <button
                        type="button"
                        className="btn-icon danger"
                        onClick={() => setDeletingBudget(budget)}
                        aria-label={`Delete ${budget.category} budget`}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>

                  <div className="budget-figures">
                    <span className="budget-spent">{formatCurrency(budget.spent, currency)}</span>
                    <span className="budget-limit">of {formatCurrency(budget.limitAmount, currency)}</span>
                  </div>

                  <div className="progress-track">
                    <div
                      className={`progress-fill ${budget.status}`}
                      style={{ width: `${Math.min(budget.percentage, 100)}%` }}
                    />
                  </div>

                  <div className="budget-foot">
                    <span>
                      {budget.remaining >= 0
                        ? `${formatCurrency(budget.remaining, currency)} remaining`
                        : `${formatCurrency(Math.abs(budget.remaining), currency)} over limit`}
                    </span>
                    <span>Alert at 80%</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      <BudgetModal
        isOpen={modalOpen}
        month={month}
        budget={editingBudget}
        existingCategories={existingCategories}
        onClose={() => setModalOpen(false)}
        onSave={handleSave}
      />

      <ConfirmDialog
        isOpen={Boolean(deletingBudget)}
        title="Delete budget"
        message={`Remove the monthly budget limit for ${deletingBudget?.category}? Your transactions will not be deleted.`}
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeletingBudget(null)}
      />
    </div>
  );
}
