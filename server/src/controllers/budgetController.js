const Budget = require('../models/Budget');
const Transaction = require('../models/Transaction');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { getMonthDateRange } = require('../utils/date');
const { computeBudgetStatus } = require('../utils/budget');

const listBudgets = asyncHandler(async (req, res) => {
  const { month, start, end } = getMonthDateRange(req.query.month);

  const [budgets, spendingAgg] = await Promise.all([
    Budget.find({ user: req.user._id, month }).sort({ category: 1 }).lean(),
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
          totalSpent: { $sum: '$amount' },
        },
      },
    ]),
  ]);

  const spentByCategory = new Map(spendingAgg.map((row) => [row._id, row.totalSpent]));

  const items = budgets.map((budget) => {
    const spent = spentByCategory.get(budget.category) || 0;
    return {
      ...budget,
      ...computeBudgetStatus(spent, budget.limitAmount),
    };
  });

  const totalBudgeted = items.reduce((sum, item) => sum + item.limitAmount, 0);
  const totalSpent = items.reduce((sum, item) => sum + item.spent, 0);

  res.json({
    success: true,
    data: {
      month,
      items,
      summary: {
        ...computeBudgetStatus(totalSpent, totalBudgeted),
        count: items.length,
        exceededCount: items.filter((i) => i.status === 'exceeded').length,
        warningCount: items.filter((i) => i.status === 'warning').length,
      },
    },
  });
});

const upsertBudget = asyncHandler(async (req, res) => {
  const { category, month, limitAmount } = req.body;
  const { start, end } = getMonthDateRange(month);

  const budget = await Budget.findOneAndUpdate(
    { user: req.user._id, category, month },
    { $set: { limitAmount: Number(limitAmount) } },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
  ).lean();

  const spendingAgg = await Transaction.aggregate([
    {
      $match: {
        user: req.user._id,
        type: 'expense',
        category,
        date: { $gte: start, $lt: end },
      },
    },
    {
      $group: {
        _id: null,
        totalSpent: { $sum: '$amount' },
      },
    },
  ]);

  const spent = spendingAgg[0]?.totalSpent || 0;

  res.status(200).json({
    success: true,
    data: {
      budget: {
        ...budget,
        ...computeBudgetStatus(spent, budget.limitAmount),
      },
    },
  });
});

const deleteBudget = asyncHandler(async (req, res) => {
  const deleted = await Budget.findOneAndDelete({
    _id: req.params.id,
    user: req.user._id,
  });

  if (!deleted) {
    throw new AppError('Budget not found.', 404);
  }

  res.json({
    success: true,
    message: 'Budget deleted successfully.',
  });
});

module.exports = { listBudgets, upsertBudget, deleteBudget };
