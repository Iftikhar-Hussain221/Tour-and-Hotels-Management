const express = require('express');
const router = express.Router();
const {
  getAllHotels,
  getHotel,
  createHotel,
  updateHotel,
  deleteHotel,
  uploadImages,
  deleteImage,
  addRoom,
  updateRoom,
  deleteRoom,
  getRoomAvailability,
  getHotelBookings,
  verifyHotel,
  getHotelStats
} = require('../../controllers/admin/hotelController');

const { protect } = require('../../middleware/auth');
const { authorize } = require('../../middleware/roleCheck');
const { uploadHotelImages } = require('../../middleware/upload');
const { validate, commonValidations } = require('../../middleware/validation');

// All routes require authentication and admin role
router.use(protect, authorize('admin'));

// Statistics route
router.get('/stats', getHotelStats);

// Room availability route
router.get('/:id/rooms/availability', 
  validate([commonValidations.id]),
  getRoomAvailability
);

// Hotel bookings route
router.get('/:id/bookings',
  validate([commonValidations.id]),
  getHotelBookings
);

// Main CRUD routes
router.route('/')
  .get(getAllHotels)
  .post(
    uploadHotelImages,
    createHotel
  );

router.route('/:id')
  .get(
    validate([commonValidations.id]),
    getHotel
  )
  .put(
    validate([commonValidations.id]),
    updateHotel
  )
  .delete(
    validate([commonValidations.id]),
    deleteHotel
  );

// Hotel verification
router.patch(
  '/:id/verify',
  validate([commonValidations.id]),
  verifyHotel
);

// Hotel images routes
router.post(
  '/:id/images',
  validate([commonValidations.id]),
  uploadHotelImages,
  uploadImages
);

router.delete(
  '/:id/images/:imageId',
  validate([commonValidations.id]),
  deleteImage
);

// Room management routes
router.post(
  '/:id/rooms',
  validate([commonValidations.id]),
  addRoom
);

router.put(
  '/:id/rooms/:roomId',
  validate([commonValidations.id]),
  updateRoom
);

router.delete(
  '/:id/rooms/:roomId',
  validate([commonValidations.id]),
  deleteRoom
);

module.exports = router;