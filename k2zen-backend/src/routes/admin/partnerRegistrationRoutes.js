const express = require('express');
const router = express.Router();
const {
  createHotelPartner,
  createCarPartner,
  getAllPartners,
  getPartner,
  verifyPartner,
  togglePartnerStatus
} = require('../../controllers/admin/partnerRegistrationController');
const { protect } = require('../../middleware/auth');
const { authorize } = require('../../middleware/roleCheck');


// All routes require authentication and admin role
router.use(protect, authorize('admin'));

// Partner creation routes
router.post('/create-hotel-partner', createHotelPartner);
router.post('/create-car-partner', createCarPartner);

// Partner management routes
router.get('/', getAllPartners);
router.get('/:id', getPartner);
router.patch('/:id/verify', verifyPartner);
router.patch('/:id/toggle-status', togglePartnerStatus);


module.exports = router;    