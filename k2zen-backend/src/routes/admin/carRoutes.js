const express = require('express');
const router = express.Router();
const {
  getAllCars,
  getCar,
  createCar,
  updateCar,
  deleteCar,
  uploadImages,
  deleteImage,
  updateAvailability,
  removeUnavailableDate,
  checkAvailability,
  getCarBookings,
  verifyCar,
  getCarStats
} = require('../../controllers/admin/carController');

const { protect } = require('../../middleware/auth');
const { authorize } = require('../../middleware/roleCheck');
const { uploadCarImages } = require('../../middleware/upload');
const { validate, commonValidations } = require('../../middleware/validation');

// All routes require authentication and admin role
router.use(protect, authorize('admin'));

// Statistics route
router.get('/stats', getCarStats);

// Car bookings route
router.get('/:id/bookings',
  validate([commonValidations.id]),
  getCarBookings
);

// Main CRUD routes
router.route('/')
  .get(getAllCars)
  .post(
    uploadCarImages,
    createCar
  );

router.route('/:id')
  .get(
    validate([commonValidations.id]),
    getCar
  )
  .put(
    validate([commonValidations.id]),
    updateCar
  )
  .delete(
    validate([commonValidations.id]),
    deleteCar
  );

// Car verification
router.patch(
  '/:id/verify',
  validate([commonValidations.id]),
  verifyCar
);

// Car images routes
router.post(
  '/:id/images',
  validate([commonValidations.id]),
  uploadCarImages,
  uploadImages
);

router.delete(
  '/:id/images/:imageId',
  validate([commonValidations.id]),
  deleteImage
);

// Car availability routes
router.patch(
  '/:id/availability',
  validate([commonValidations.id]),
  updateAvailability
);

router.delete(
  '/:id/unavailable-dates/:dateId',
  validate([commonValidations.id]),
  removeUnavailableDate
);

router.post(
  '/:id/check-availability',
  validate([commonValidations.id]),
  checkAvailability
);

module.exports = router;