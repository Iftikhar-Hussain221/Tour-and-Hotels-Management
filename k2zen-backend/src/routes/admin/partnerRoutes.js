const express = require('express');
const router = express.Router();
const {
  getAllPartners,
  getPartner,
  updatePartner,
  verifyPartner,
  togglePartnerStatus,
  getPartnerHotels,
  getPartnerCars,
  getPartnerBookings,
  getPartnerStats
} = require('../../controllers/admin/partnerController');

const { protect } = require('../../middleware/auth');
const { authorize } = require('../../middleware/roleCheck');
const { validate, commonValidations } = require('../../middleware/validation');

// All routes require authentication and admin role
router.use(protect, authorize('admin'));

// Statistics route
router.get('/stats', getPartnerStats);

// Partner specific resource routes
router.get('/:id/hotels',
  validate([commonValidations.id]),
  getPartnerHotels
);

router.get('/:id/cars',
  validate([commonValidations.id]),
  getPartnerCars
);

router.get('/:id/bookings',
  validate([commonValidations.id]),
  getPartnerBookings
);

// Main CRUD routes
router.route('/')
  .get(getAllPartners);

router.route('/:id')
  .get(
    validate([commonValidations.id]),
    getPartner
  )
  .put(
    validate([commonValidations.id]),
    updatePartner
  );

// Partner verification
router.patch(
  '/:id/verify',
  validate([commonValidations.id]),
  verifyPartner
);

// Partner status toggle (block/unblock)
router.patch(
  '/:id/toggle-status',
  validate([commonValidations.id]),
  togglePartnerStatus
);

module.exports = router;