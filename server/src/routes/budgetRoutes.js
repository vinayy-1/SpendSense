const express = require('express');
const { body, param, query } = require('express-validator');
const { listBudgets, upsertBudget, deleteBudget } = require('../controllers/budgetController');
const { protect } = require('../middleware/auth');
const { handleValidation } = require('../middleware/validate');
const { EXPENSE_CATEGORIES } = require('../constants/categories');

const router = express.Router();

router.use(protect);

router.get(
  '/',
  [
    query('month')
      .optional()
      .matches(/^\d{4}-(0[1-9]|1[0-2])$/)
      .withMessage('Month must follow YYYY-MM format'),
    handleValidation,
  ],
  listBudgets
);

router.put(
  '/',
  [
    body('category').isIn(EXPENSE_CATEGORIES).withMessage('Please select a valid expense category'),
    body('month')
      .matches(/^\d{4}-(0[1-9]|1[0-2])$/)
      .withMessage('Month must follow YYYY-MM format'),
    body('limitAmount')
      .isFloat({ min: 1, max: 100000000 })
      .withMessage('Budget limit must be at least 1'),
    handleValidation,
  ],
  upsertBudget
);

router.delete(
  '/:id',
  [param('id').isMongoId().withMessage('Invalid budget ID'), handleValidation],
  deleteBudget
);

module.exports = router;
