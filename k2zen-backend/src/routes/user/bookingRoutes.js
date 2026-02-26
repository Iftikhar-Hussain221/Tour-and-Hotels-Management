const express = require('express');
const router = express.Router();
const {
  createBooking,
  getMyBookings,
  getBooking,
  cancelBooking,
  makePayment
} = require('../../controllers/user/bookingController');
const { protect } = require('../../middleware/auth');
const { authorize } = require('../../middleware/roleCheck');

router.use(protect, authorize('user'));

router.post('/', createBooking);
router.get('/', getMyBookings);
router.get('/:id', getBooking);
router.patch('/:id/cancel', cancelBooking);
router.post('/:id/payment', makePayment);

module.exports = router;