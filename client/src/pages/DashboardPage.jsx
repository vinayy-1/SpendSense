import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  TrendingUp,
  TrendingDown,
  PiggyBank,
  AlertTriangle,
  Plus,
  ArrowRight,
  Receipt,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatCurrency, formatDate, getCurrentMonth } from '../utils/format';
import { getCategoryColor } from '../constants/categories';
import StatCard from '../components/StatCard';
import MonthPicker from '../components/MonthPicker';
import TransactionModal from '../components/TransactionModal';
import { LoadingSpinner, EmptyState, ErrorBanner } from '../components/Feedback';

export default function DashboardPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const currency = user?.currency || 'USD';

  const [month, setMonth] = useState(getCurrentMonth());
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);

  const loadDashboard = useCallback(async (signal) => {
    setLoading(true);
    setError('');
    try {
      const res = await api.getDashboardSummary(month, { signal });
      if (!signal?.aborted) {
        setData(res.data);
      }
    } catch (err) {
      if (err.name !== 'AbortError') {
        setError(err.message || 'Failed to load dashboard summary.');
      }
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  }, [month]);

  useEffect(() => {
    const controller = new AbortController();
    loadDashboard(controller.signal);
    return () => controller.abort();
  }, [loadDashboard]);

  async function handleAddTransaction(payload) {
    await api.createTransaction(payload);
    showToast('Transaction added successfully.');
    loadDashboard(); // manual retry - no signal needed
  }

  const summary = data?.summary || {
    totalIncome: 0,
    totalExpenses: 0,
    netSavings: 0,
    savingsRate: 0,
    transactionCount: 0,
    budgetAlertCount: 0,
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">Monthly cashflow, category breakdown, and budget alerts.</p>
        </div>
        <div className="header-actions">
          <MonthPicker month={month} onChange={setMonth} />
          <button type="button" className="btn btn-primary" onClick={() => setModalOpen(true)}>
            <Plus size={16} />
            Add transaction
          </button>
        </div>
      </div>

      <ErrorBanner message={error} onRetry={loadDashboard} />

      {loading && !data ? (
        <div className="card">
          <LoadingSpinner label="Analyzing your monthly finances..." />
        </div>
      ) : (
        <>
          <div className="stats-grid">
            <StatCard
              label="Total Income"
              value={formatCurrency(summary.totalIncome, currency)}
              meta="Earnings recorded this month"
              icon={TrendingUp}
              tone="income"
            />
            <StatCard
              label="Total Expenses"
              value={formatCurrency(summary.totalExpenses, currency)}
              meta={`${summary.transactionCount} total transactions`}
              icon={TrendingDown}
              tone="expense"
            />
            <StatCard
              label="Net Savings"
              value={formatCurrency(summary.netSavings, currency)}
              meta={`${summary.savingsRate}% savings rate`}
              icon={PiggyBank}
              tone="primary"
            />
            <StatCard
              label="Budget Alerts"
              value={summary.budgetAlertCount}
              meta={summary.budgetAlertCount > 0 ? 'Categories at or above 80%' : 'All budgets on track'}
              icon={AlertTriangle}
              tone="warning"
            />
          </div>

          <div className="charts-grid">
            <div className="card">
              <div className="card-header">
                <div>
                  <h2 className="card-title">6-Month Cashflow Trend</h2>
                  <p className="card-subtitle">Income compared against expenses</p>
                </div>
              </div>
              <div className="chart-box">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data?.monthlyTrend || []} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis dataKey="label" tick={{ fill: '#64748b', fontSize: 12 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: '#64748b', fontSize: 12 }} axisLine={false} tickLine={false} />
                    <Tooltip
                      formatter={(val) => formatCurrency(val, currency)}
                      contentStyle={{
                        borderRadius: 10,
                        border: '1px solid #e2e8f0',
                        boxShadow: '0 8px 24px rgba(15,23,42,0.08)',
                      }}
                    />
                    <Bar dataKey="income" name="Income" fill="#10b981" radius={[5, 5, 0, 0]} />
                    <Bar dataKey="expense" name="Expenses" fill="#f43f5e" radius={[5, 5, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="card">
              <div className="card-header">
                <div>
                  <h2 className="card-title">Expense Breakdown</h2>
                  <p className="card-subtitle">Spending share by category</p>
                </div>
              </div>
              {data?.categoryBreakdown?.length ? (
                <>
                  <div style={{ width: '100%', height: 180 }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={data.categoryBreakdown}
                          dataKey="amount"
                          nameKey="category"
                          innerRadius={52}
                          outerRadius={80}
                          paddingAngle={2}
                        >
                          {data.categoryBreakdown.map((entry) => (
                            <Cell key={entry.category} fill={getCategoryColor(entry.category)} />
                          ))}
                        </Pie>
                        <Tooltip formatter={(val) => formatCurrency(val, currency)} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="legend-list">
                    {data.categoryBreakdown.slice(0, 5).map((item) => (
                      <div className="legend-item" key={item.category}>
                        <div className="legend-left">
                          <span
                            className="dot"
                            style={{ backgroundColor: getCategoryColor(item.category) }}
                          />
                          <span>{item.category}</span>
                        </div>
                        <span style={{ fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>
                          {formatCurrency(item.amount, currency)} ({item.share}%)
                        </span>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <EmptyState
                  icon={Receipt}
                  title="No expenses yet"
                  description="Add an expense for this month to see your category breakdown."
                />
              )}
            </div>
          </div>

          <div className="dashboard-bottom-grid">
            <div className="card">
              <div className="card-header">
                <div>
                  <h2 className="card-title">Recent Transactions</h2>
                  <p className="card-subtitle">Latest activity for the selected month</p>
                </div>
                <Link to="/transactions" className="btn btn-ghost" style={{ color: 'var(--primary)' }}>
                  View all <ArrowRight size={15} />
                </Link>
              </div>
              {data?.recentTransactions?.length ? (
                <div className="table-wrap">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Transaction</th>
                        <th>Category</th>
                        <th>Date</th>
                        <th style={{ textAlign: 'right' }}>Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.recentTransactions.map((tx) => (
                        <tr key={tx._id}>
                          <td>
                            <div className="tx-title">{tx.title}</div>
                            {tx.paymentMethod && <div className="tx-notes">{tx.paymentMethod}</div>}
                          </td>
                          <td>
                            <span className="badge badge-neutral">
                              <span
                                className="dot"
                                style={{ backgroundColor: getCategoryColor(tx.category) }}
                              />
                              {tx.category}
                            </span>
                          </td>
                          <td style={{ color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>
                            {formatDate(tx.date)}
                          </td>
                          <td
                            style={{ textAlign: 'right' }}
                            className={`amount-cell ${tx.type === 'income' ? 'amount-income' : 'amount-expense'}`}
                          >
                            {tx.type === 'income' ? '+' : '-'}
                            {formatCurrency(tx.amount, currency)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <EmptyState
                  icon={Receipt}
                  title="No transactions this month"
                  description="Record your first income or expense to populate your dashboard."
                  action={
                    <button type="button" className="btn btn-primary" onClick={() => setModalOpen(true)}>
                      <Plus size={15} /> Add transaction
                    </button>
                  }
                />
              )}
            </div>

            <div className="card">
              <div className="card-header">
                <div>
                  <h2 className="card-title">Budget Alerts</h2>
                  <p className="card-subtitle">Categories nearing or over monthly limits</p>
                </div>
                <Link to="/budgets" className="btn btn-ghost" style={{ color: 'var(--primary)' }}>
                  Manage <ArrowRight size={15} />
                </Link>
              </div>
              {data?.budgetAlerts?.length ? (
                <div className="alert-list">
                  {data.budgetAlerts.map((alert) => (
                    <div className="alert-row" key={alert._id}>
                      <div className="alert-row-top">
                        <strong>{alert.category}</strong>
                        <span className={`badge badge-${alert.status}`}>
                          {alert.status === 'exceeded' ? 'Exceeded' : 'Warning'} · {alert.percentage}%
                        </span>
                      </div>
                      <div className="progress-track">
                        <div
                          className={`progress-fill ${alert.status}`}
                          style={{ width: `${Math.min(alert.percentage, 100)}%` }}
                        />
                      </div>
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          fontSize: 12,
                          color: 'var(--text-muted)',
                          marginTop: 6,
                        }}
                      >
                        <span>Spent {formatCurrency(alert.spent, currency)}</span>
                        <span>Limit {formatCurrency(alert.limitAmount, currency)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyState
                  icon={AlertTriangle}
                  title="No budget alerts"
                  description="You're safely below 80% on all tracked categories for this month."
                />
              )}
            </div>
          </div>
        </>
      )}

      <TransactionModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSave={handleAddTransaction}
      />
    </div>
  );
}
