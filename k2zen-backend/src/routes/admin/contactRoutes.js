const express = require('express');
const router = express.Router();
const {
  getAllContacts,
  getContact,
  updateStatus,
  updatePriority,
  assignContact,
  replyToContact,
  deleteContact,
  getContactStats,
  exportContacts
} = require('../../controllers/admin/contactController');

const { protect } = require('../../middleware/auth');
const { authorize } = require('../../middleware/roleCheck');
const { validate, commonValidations } = require('../../middleware/validation');

// All routes require authentication and admin role
router.use(protect, authorize('admin'));

// Statistics and export routes
router.get('/stats', getContactStats);
router.get('/export', exportContacts);

// Main CRUD routes
router.route('/')
  .get(getAllContacts);

router.route('/:id')
  .get(
    validate([commonValidations.id]),
    getContact
  )
  .delete(
    validate([commonValidations.id]),
    deleteContact
  );

// Contact status update
router.patch(
  '/:id/status',
  validate([commonValidations.id]),
  updateStatus
);

// Contact priority update
router.patch(
  '/:id/priority',
  validate([commonValidations.id]),
  updatePriority
);

// Assign contact to admin
router.patch(
  '/:id/assign',
  validate([commonValidations.id]),
  assignContact
);

// Reply to contact
router.post(
  '/:id/reply',
  validate([commonValidations.id]),
  replyToContact
);

module.exports = router;