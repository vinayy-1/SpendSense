export const EXPENSE_CATEGORIES = [
  'Food',
  'Transport',
  'Housing',
  'Utilities',
  'Entertainment',
  'Healthcare',
  'Shopping',
  'Education',
  'Other',
];

export const INCOME_CATEGORIES = ['Salary', 'Freelance', 'Investment', 'Gift', 'Other'];

export const ALL_CATEGORIES = Array.from(new Set([...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES]));

export const PAYMENT_METHODS = ['Card', 'Cash', 'Bank Transfer', 'UPI', 'Other'];

export const CURRENCIES = [
  { code: 'USD', label: 'USD ($)' },
  { code: 'INR', label: 'INR (₹)' },
  { code: 'EUR', label: 'EUR (€)' },
  { code: 'GBP', label: 'GBP (£)' },
];

export const CATEGORY_COLORS = {
  Food: '#f97316',
  Transport: '#3b82f6',
  Housing: '#6366f1',
  Utilities: '#14b8a6',
  Entertainment: '#ec4899',
  Healthcare: '#ef4444',
  Shopping: '#a855f7',
  Education: '#06b6d4',
  Salary: '#10b981',
  Freelance: '#22c55e',
  Investment: '#059669',
  Gift: '#eab308',
  Other: '#64748b',
};

export function getCategoryColor(category) {
  return CATEGORY_COLORS[category] || '#64748b';
}
