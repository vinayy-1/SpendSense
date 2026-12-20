const Transaction = require('../models/Transaction');
const Budget = require('../models/Budget');
const asyncHandler = require('../utils/asyncHandler');
const { getMonthDateRange, getRecentMonths } = require('../utils/date');
const { computeBudgetStatus } = require('../utils/budget');

const getDashboardSummary = asyncHandler(async (req, res) => {
  const { month, start, end } = getMonthDateRange(req.query.month);
  const recentMonths = getRecentMonths(month, 6);
  const trendStart = getMonthDateRange(recentMonths[0].key).start;

  const [totalsAgg, categoryAgg, trendAgg, recentTransactions, budgets] = await Promise.all([
    Transaction.aggregate([
      {
        $match: {
          user: req.user._id,
          date: { $gte: start, $lt: end },
        },
      },
      {
        $group: {
          _id: '$type',
          total: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
    ]),
    Transaction.aggregate([
      {
        $match: {
          user: req.user._id,
          type: 'expense',
          date: { $gte: start, $lt: end },
        },
      },
      {
        $group: {
          _id: '$category',
          amount: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
      { $sort: { amount: -1 } },
    ]),
    Transaction.aggregate([
      {
        $match: {
          user: req.user._id,
          date: { $gte: trendStart, $lt: end },
        },
      },
      {
        $group: {
          _id: {
            month: { $dateToString: { format: '%Y-%m', date: '$date' } },
            type: '$type',
          },
          total: { $sum: '$amount' },
        },
      },
    ]),
    Transaction.find({ user: req.user._id, date: { $gte: start, $lt: end } })
      .sort({ date: -1, createdAt: -1 })
      .limit(6)
      .lean(),
    Budget.find({ user: req.user._id, month }).lean(),
  ]);

  let totalIncome = 0;
  let totalExpenses = 0;
  let transactionCount = 0;

  for (const row of totalsAgg) {
    transactionCount += row.count;
    if (row._id === 'income') totalIncome = row.total;
    if (row._id === 'expense') totalExpenses = row.total;
  }

  const netSavings = Math.round((totalIncome - totalExpenses) * 100) / 100;
  const savingsRate =
    totalIncome > 0 ? Math.round(((totalIncome - totalExpenses) / totalIncome) * 1000) / 10 : 0;

  const spentByCategory = new Map(categoryAgg.map((row) => [row._id, row.amount]));

  const categoryBreakdown = categoryAgg.map((row) => ({
    category: row._id,
    amount: Math.round(row.amount * 100) / 100,
    count: row.count,
    share: totalExpenses > 0 ? Math.round((row.amount / totalExpenses) * 1000) / 10 : 0,
  }));

  const trendMap = new Map();
  for (const row of trendAgg) {
    const key = row._id.month;
    const entry = trendMap.get(key) || { income: 0, expense: 0 };
    entry[row._id.type] = Math.round(row.total * 100) / 100;
    trendMap.set(key, entry);
  }

  const monthlyTrend = recentMonths.map((m) => ({
    month: m.key,
    label: m.label,
    income: trendMap.get(m.key)?.income || 0,
    expense: trendMap.get(m.key)?.expense || 0,
  }));

  const budgetAlerts = budgets
    .map((budget) => {
      const spent = spentByCategory.get(budget.category) || 0;
      return {
        _id: budget._id,
        category: budget.category,
        ...computeBudgetStatus(spent, budget.limitAmount),
      };
    })
    .filter((b) => b.status === 'warning' || b.status === 'exceeded')
    .sort((a, b) => b.percentage - a.percentage);

  res.json({
    success: true,
    data: {
      month,
      summary: {
        totalIncome: Math.round(totalIncome * 100) / 100,
        totalExpenses: Math.round(totalExpenses * 100) / 100,
        netSavings,
        savingsRate,
        transactionCount,
        budgetAlertCount: budgetAlerts.length,
      },
      categoryBreakdown,
      monthlyTrend,
      budgetAlerts,
      recentTransactions,
    },
  });
});

module.exports = { getDashboardSummary };
