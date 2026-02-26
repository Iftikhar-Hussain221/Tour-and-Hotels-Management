const express = require('express');
const router = express.Router();
const {
  register,
  login,
  getMe,
  updatePassword,
  logout,
  forgotPassword,
  resetPassword,
  updateProfile
} = require('../controllers/authController');

const { protect } = require('../middleware/auth');
const { validate, commonValidations } = require('../middleware/validation');

// Public routes
router.post('/register',
  validate([
    commonValidations.name,
    commonValidations.email,
    commonValidations.password
  ]),
  register
);

router.post('/login',
  validate([
    commonValidations.email,
    commonValidations.password
  ]),
  login
);

router.post('/forgot-password', forgotPassword);
router.put('/reset-password/:token', resetPassword);

// Protected routes
router.use(protect);
router.get('/me', getMe);
router.get('/logout', logout);
router.put('/update-password', updatePassword);
router.put('/update-profile', updateProfile);

module.exports = router;