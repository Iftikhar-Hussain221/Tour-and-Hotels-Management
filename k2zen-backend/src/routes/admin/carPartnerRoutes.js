const express = require('express');
const router = express.Router();
const {
  createCarPartner,
  getAllCarPartners,
  getCarPartner,
  verifyCarPartner,
  toggleCarPartnerStatus,
  getCarPartnerStats
} = require('../../controllers/admin/carPartnerRegistrationController');
const { protect } = require('../../middleware/auth');
const { authorize } = require('../../middleware/roleCheck');

// All routes require authentication and admin role
router.use(protect, authorize('admin'));

// Statistics route
router.get('/stats', getCarPartnerStats);

// Partner creation routes
router.post('/create-car-partner', createCarPartner);

// Partner management routes
router.get('/', getAllCarPartners);
router.get('/:id', getCarPartner);
router.patch('/:id/verify', verifyCarPartner);
router.patch('/:id/toggle-status', toggleCarPartnerStatus);

module.exports = router;