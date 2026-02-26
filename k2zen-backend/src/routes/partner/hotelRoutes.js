// const express = require('express');
// const router = express.Router();
// const {
//   getMyHotels,
//   getMyHotel,
//   updateMyHotel,
//   uploadImages,
//   deleteImage,
//   addRoom,
//   updateRoom,
//   deleteRoom,
//   getRoomAvailability,
//   getMyHotelBookings,
//   updateBookingStatus,
//   getDashboardStats
// } = require('../../controllers/partner/hotelPartnerController');

// const { protect } = require('../../middleware/auth');
// const { authorize } = require('../../middleware/roleCheck');
// const { uploadHotelImages } = require('../../middleware/upload');

// router.use(protect, authorize('hotel_partner'));

// router.get('/dashboard/stats', getDashboardStats);
// router.get('/', getMyHotels);
// router.get('/:id', getMyHotel);
// router.put('/:id', updateMyHotel);

// router.post('/:id/images', uploadHotelImages, uploadImages);
// router.delete('/:id/images/:imageId', deleteImage);

// router.post('/:id/rooms', addRoom);
// router.put('/:id/rooms/:roomId', updateRoom);
// router.delete('/:id/rooms/:roomId', deleteRoom);

// router.get('/:id/rooms/availability', getRoomAvailability);
// router.get('/:id/bookings', getMyHotelBookings);
// router.patch('/:hotelId/bookings/:bookingId/status', updateBookingStatus);

// module.exports = router;

const express = require('express');
const router = express.Router();
const {
  getMyHotels,
  getMyHotel,
  updateMyHotel,
  uploadImages,
  deleteImage,
  addRoom,
  updateRoom,
  deleteRoom,
  getRoomAvailability,
  getMyHotelBookings,
  updateBookingStatus,
  getDashboardStats
} = require('../../controllers/partner/hotelPartnerController');

const { protect } = require('../../middleware/auth');
const { authorize } = require('../../middleware/roleCheck');
const { uploadHotelImages } = require('../../middleware/upload');

// All routes require authentication and hotel_partner role
router.use(protect, authorize('hotel_partner'));

// Dashboard stats
router.get('/dashboard/stats', getDashboardStats);

// Hotel management
router.get('/', getMyHotels);
router.get('/:id', getMyHotel);
router.put('/:id', updateMyHotel);

// Image management
router.post('/:id/images', uploadHotelImages, uploadImages);
router.delete('/:id/images/:imageId', deleteImage);

// Room management
router.post('/:id/rooms', addRoom);
router.put('/:id/rooms/:roomId', updateRoom);
router.delete('/:id/rooms/:roomId', deleteRoom);
router.get('/:id/rooms/availability', getRoomAvailability);

// Booking management
router.get('/:id/bookings', getMyHotelBookings);
router.patch('/:hotelId/bookings/:bookingId/status', updateBookingStatus);

module.exports = router;