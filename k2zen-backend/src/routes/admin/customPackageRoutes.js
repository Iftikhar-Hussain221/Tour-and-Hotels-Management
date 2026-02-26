const express = require('express');
const router = express.Router();
const {
  getAllCustomPackages,
  getCustomPackage,
  setFinalPrice,
  approveCustomPackage,
  rejectCustomPackage,
  bulkUpdate,
  getCustomPackageStats,
  exportPackages
} = require('../../controllers/admin/customPackageController');

const { protect } = require('../../middleware/auth');
const { authorize } = require('../../middleware/roleCheck');
const { validate, commonValidations } = require('../../middleware/validation');

// All routes require authentication and admin role
router.use(protect, authorize('admin'));

// Statistics and export routes
router.get('/stats', getCustomPackageStats);
router.get('/export', exportPackages);

// Bulk operations
router.post('/bulk-update', bulkUpdate);

// Main CRUD routes
router.route('/')
  .get(getAllCustomPackages);

router.route('/:id')
  .get(
    validate([commonValidations.id]),
    getCustomPackage
  );

// Custom package workflow routes
router.patch(
  '/:id/set-price',
  validate([commonValidations.id]),
  setFinalPrice
);

router.patch(
  '/:id/approve',
  validate([commonValidations.id]),
  approveCustomPackage
);

router.patch(
  '/:id/reject',
  validate([commonValidations.id]),
  rejectCustomPackage
);

module.exports = router;