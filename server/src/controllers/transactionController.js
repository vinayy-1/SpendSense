const Transaction = require('../models/Transaction');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { getMonthDateRange, isValidMonth } = require('../utils/date');
const { toCsv } = require('../utils/csv');

const ALLOWED_SORT_FIELDS = {
  date: 'date',
  amount: 'amount',
  title: 'title',
  createdAt: 'createdAt',
};

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildTransactionFilter(userId, query) {
  const filter = { user: userId };

  if (query.type && ['income', 'expense'].includes(query.type)) {
    filter.type = query.type;
  }

  if (query.category && query.category !== 'all') {
    filter.category = query.category;
  }

  if (query.month && isValidMonth(query.month)) {
    const { start, end } = getMonthDateRange(query.month);
    filter.date = { $gte: start, $lt: end };
  } else if (query.startDate || query.endDate) {
    filter.date = {};
    if (query.startDate) {
      filter.date.$gte = new Date(query.startDate);
    }
    if (query.endDate) {
      const end = new Date(query.endDate);
      end.setUTCHours(23, 59, 59, 999);
      filter.date.$lte = end;
    }
  }

  if (query.search && query.search.trim()) {
    const safePattern = new RegExp(escapeRegex(query.search.trim()), 'i');
    filter.$or = [{ title: safePattern }, { notes: safePattern }, { category: safePattern }];
  }

  return filter;
}

const listTransactions = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 15));
  const skip = (page - 1) * limit;

  const sortField = ALLOWED_SORT_FIELDS[req.query.sortBy] || 'date';
  const sortOrder = req.query.sortOrder === 'asc' ? 1 : -1;
  const sort = { [sortField]: sortOrder, createdAt: -1 };

  const filter = buildTransactionFilter(req.user._id, req.query);

  const [items, total] = await Promise.all([
    Transaction.find(filter).sort(sort).skip(skip).limit(limit),
    Transaction.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: {
      items,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    },
  });
});

const getTransactionById = asyncHandler(async (req, res) => {
  const transaction = await Transaction.findOne({
    _id: req.params.id,
    user: req.user._id,
  });

  if (!transaction) {
    throw new AppError('Transaction not found.', 404);
  }

  res.json({
    success: true,
    data: { transaction },
  });
});

const createTransaction = asyncHandler(async (req, res) => {
  const { title, amount, type, category, date, paymentMethod, notes } = req.body;

  const transaction = await Transaction.create({
    user: req.user._id,
    title,
    amount: Number(amount),
    type,
    category,
    date: date ? new Date(date) : new Date(),
    paymentMethod,
    notes,
  });

  res.status(201).json({
    success: true,
    data: { transaction },
  });
});

const updateTransaction = asyncHandler(async (req, res) => {
  const allowedFields = ['title', 'amount', 'type', 'category', 'date', 'paymentMethod', 'notes'];
  const updates = {};

  for (const field of allowedFields) {
    if (req.body[field] !== undefined) {
      updates[field] =
        field === 'amount'
          ? Number(req.body[field])
          : field === 'date'
            ? new Date(req.body[field])
            : req.body[field];
    }
  }

  const transaction = await Transaction.findOneAndUpdate(
    { _id: req.params.id, user: req.user._id },
    updates,
    { new: true, runValidators: true }
  );

  if (!transaction) {
    throw new AppError('Transaction not found.', 404);
  }

  res.json({
    success: true,
    data: { transaction },
  });
});

const deleteTransaction = asyncHandler(async (req, res) => {
  const transaction = await Transaction.findOneAndDelete({
    _id: req.params.id,
    user: req.user._id,
  });

  if (!transaction) {
    throw new AppError('Transaction not found.', 404);
  }

  res.json({
    success: true,
    message: 'Transaction deleted successfully.',
  });
});

const exportTransactionsCsv = asyncHandler(async (req, res) => {
  const filter = buildTransactionFilter(req.user._id, req.query);
  const items = await Transaction.find(filter).sort({ date: -1, createdAt: -1 }).limit(2000).lean();

  const csv = toCsv(items, [
    { label: 'Date', value: (row) => new Date(row.date).toISOString().slice(0, 10) },
    { label: 'Title', key: 'title' },
    { label: 'Type', key: 'type' },
    { label: 'Category', key: 'category' },
    { label: 'Amount', value: (row) => Number(row.amount).toFixed(2) },
    { label: 'Payment Method', key: 'paymentMethod' },
    { label: 'Notes', key: 'notes' },
  ]);

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="spendsense-transactions.csv"');
  res.status(200).send(csv);
});

module.exports = {
  listTransactions,
  getTransactionById,
  createTransaction,
  updateTransaction,
  deleteTransaction,
  exportTransactionsCsv,
};
