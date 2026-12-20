const express = require('express');
const { body, param, query } = require('express-validator');
const {
  listTransactions,
  getTransactionById,
  createTransaction,
  updateTransaction,
  deleteTransaction,
  exportTransactionsCsv,
} = require('../controllers/transactionController');
const { protect } = require('../middleware/auth');
const { handleValidation } = require('../middleware/validate');
const { ALL_CATEGORIES, PAYMENT_METHODS, TRANSACTION_TYPES } = require('../constants/categories');

const router = express.Router();

router.use(protect);

const filterValidators = [
  query('type').optional().isIn(TRANSACTION_TYPES).withMessage('Invalid type filter'),
  query('month')
    .optional()
    .matches(/^\d{4}-(0[1-9]|1[0-2])$/)
    .withMessage('Month must follow YYYY-MM format'),
  query('startDate').optional().isISO8601().withMessage('Invalid startDate'),
  query('endDate').optional().isISO8601().withMessage('Invalid endDate'),
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
  query('sortBy')
    .optional()
    .isIn(['date', 'amount', 'title', 'createdAt'])
    .withMessage('Invalid sortBy field'),
  query('sortOrder').optional().isIn(['asc', 'desc']).withMessage('sortOrder must be asc or desc'),
  handleValidation,
];

router.get('/export', filterValidators, exportTransactionsCsv);
router.get('/', filterValidators, listTransactions);

router.get(
  '/:id',
  [param('id').isMongoId().withMessage('Invalid transaction ID'), handleValidation],
  getTransactionById
);

router.post(
  '/',
  [
    body('title').trim().isLength({ min: 2, max: 100 }).withMessage('Title must be 2–100 characters'),
    body('amount')
      .isFloat({ gt: 0, max: 100000000 })
      .withMessage('Amount must be a number greater than 0'),
    body('type').isIn(TRANSACTION_TYPES).withMessage('Type must be income or expense'),
    body('category').isIn(ALL_CATEGORIES).withMessage('Please select a valid category'),
    body('date').optional().isISO8601().withMessage('Date must be a valid ISO date'),
    body('paymentMethod').optional().isIn(PAYMENT_METHODS).withMessage('Invalid payment method'),
    body('notes').optional().trim().isLength({ max: 300 }).withMessage('Notes cannot exceed 300 characters'),
    handleValidation,
  ],
  createTransaction
);

router.put(
  '/:id',
  [
    param('id').isMongoId().withMessage('Invalid transaction ID'),
    body('title')
      .optional()
      .trim()
      .isLength({ min: 2, max: 100 })
      .withMessage('Title must be 2–100 characters'),
    body('amount')
      .optional()
      .isFloat({ gt: 0, max: 100000000 })
      .withMessage('Amount must be a number greater than 0'),
    body('type').optional().isIn(TRANSACTION_TYPES).withMessage('Type must be income or expense'),
    body('category').optional().isIn(ALL_CATEGORIES).withMessage('Please select a valid category'),
    body('date').optional().isISO8601().withMessage('Date must be a valid ISO date'),
    body('paymentMethod').optional().isIn(PAYMENT_METHODS).withMessage('Invalid payment method'),
    body('notes').optional().trim().isLength({ max: 300 }).withMessage('Notes cannot exceed 300 characters'),
    handleValidation,
  ],
  updateTransaction
);

router.delete(
  '/:id',
  [param('id').isMongoId().withMessage('Invalid transaction ID'), handleValidation],
  deleteTransaction
);

module.exports = router;
