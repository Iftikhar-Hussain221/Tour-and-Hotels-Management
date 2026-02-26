const { body, param, query, validationResult } = require('express-validator');
const AppError = require('../utils/AppError');

// Validation middleware
const validate = (validations) => {
  return async (req, res, next) => {
    await Promise.all(validations.map(validation => validation.run(req)));

    const errors = validationResult(req);
    if (errors.isEmpty()) {
      return next();
    }

    const extractedErrors = [];
    errors.array().map(err => extractedErrors.push({ [err.path]: err.msg }));

    return res.status(400).json({
      success: false,
      errors: extractedErrors
    });
  };
};

// Common validations
const commonValidations = {
  // ID validation
  id: param('id').isMongoId().withMessage('Invalid ID format'),

  // Pagination
  page: query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  limit: query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),

  // User
  email: body('email').isEmail().withMessage('Valid email is required').normalizeEmail(),
  password: body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  name: body('name').notEmpty().withMessage('Name is required').trim(),

  // Package
  packageTitle: body('title').notEmpty().withMessage('Package title is required').trim(),
  packagePrice: body('price').isNumeric().withMessage('Price must be a number').custom(value => value > 0),

  // Booking
  bookingType: body('bookingType').isIn(['package', 'custom_package', 'hotel', 'car']),
  startDate: body('bookingDetails.startDate').isISO8601().withMessage('Valid start date required'),
  endDate: body('bookingDetails.endDate').isISO8601().withMessage('Valid end date required'),

  // Dates
  date: body('date').optional().isISO8601().withMessage('Valid date required'),
};

module.exports = {
  validate,
  commonValidations
};

