const express = require('express');
const router = express.Router();
const {
  getAllBookings,
  getBooking,
  updateBookingStatus,
  updatePaymentStatus,
  getPackageBookings,
  getCustomPackageBookings,
  getHotelBookings,
  getCarBookings,
  getBookingStats,
  exportBookings
} = require('../../controllers/admin/bookingController');

const { protect } = require('../../middleware/auth');
const { authorize } = require('../../middleware/roleCheck');
const { validate, commonValidations } = require('../../middleware/validation');

// All routes require authentication and admin role
router.use(protect, authorize('admin'));

// Statistics and export routes
router.get('/stats', getBookingStats);
router.get('/export', exportBookings);

// Booking type specific routes
router.get('/package', getPackageBookings);
router.get('/custom-package', getCustomPackageBookings);
router.get('/hotel', getHotelBookings);
router.get('/car', getCarBookings);

// Main CRUD routes
router.route('/')
  .get(getAllBookings);

router.route('/:id')
  .get(
    validate([commonValidations.id]),
    getBooking
  );

// Booking status update
router.patch(
  '/:id/status',
  validate([commonValidations.id]),
  updateBookingStatus
);

// Payment status update
router.patch(
  '/:id/payment',
  validate([commonValidations.id]),
  updatePaymentStatus
);

module.exports = router;