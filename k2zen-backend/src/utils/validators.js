const { body, validationResult } = require('express-validator');

// Validation rules
exports.validateRegister = [
  body('name').notEmpty().withMessage('Name is required'),
  body('email').isEmail().withMessage('Valid email is required'),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  body('role').optional().isIn(['user', 'hotel_partner', 'car_partner']).withMessage('Invalid role')
];

exports.validateLogin = [
  body('email').isEmail().withMessage('Valid email is required'),
  body('password').notEmpty().withMessage('Password is required')
];

exports.validatePackage = [
  body('title').notEmpty().withMessage('Title is required'),
  body('description').notEmpty().withMessage('Description is required'),
  body('price').isNumeric().withMessage('Price must be a number'),
  body('duration').isNumeric().withMessage('Duration must be a number'),
  body('maxPeople').isNumeric().withMessage('Max people must be a number')
];

exports.validateBooking = [
  body('bookingType').isIn(['package', 'custom_package', 'hotel', 'car']).withMessage('Invalid booking type'),
  body('bookingDetails.startDate').isISO8601().withMessage('Valid start date required'),
  body('bookingDetails.endDate').isISO8601().withMessage('Valid end date required'),
  body('contactInfo.fullName').notEmpty().withMessage('Full name required'),
  body('contactInfo.email').isEmail().withMessage('Valid email required'),
  body('contactInfo.phone').notEmpty().withMessage('Phone number required')
];

// Validation result handler
exports.validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      errors: errors.array()
    });
  }
  next();
};

// Custom validators
exports.isValidObjectId = (id) => {
  return mongoose.Types.ObjectId.isValid(id);
};

exports.isValidDate = (date) => {
  return !isNaN(new Date(date).getTime());
};

exports.isValidEmail = (email) => {
  const re = /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/;
  return re.test(email);
};

exports.isValidPhone = (phone) => {
  const re = /^[\+]?[(]?[0-9]{3}[)]?[-\s\.]?[0-9]{3}[-\s\.]?[0-9]{4,6}$/;
  return re.test(phone);
};