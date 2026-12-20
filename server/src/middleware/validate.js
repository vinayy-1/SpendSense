const { validationResult } = require('express-validator');
const AppError = require('../utils/AppError');

function handleValidation(req, _res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const details = errors.array().map((err) => ({
      field: err.path,
      message: err.msg,
    }));
    return next(new AppError('Validation failed', 400, details));
  }
  return next();
}

module.exports = { handleValidation };
