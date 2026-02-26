const express = require('express');
const router = express.Router();
const {
  getAllUsers,
  getUser,
  createUser,
  updateUser,
  toggleUserBlock,
  toggleUserActive,
  deleteUser,
  getUserBookings,
  getUserStats,
  exportUsers
} = require('../../controllers/admin/userManagementController');

const { protect } = require('../../middleware/auth');
const { authorize } = require('../../middleware/roleCheck');
const { validate, commonValidations } = require('../../middleware/validation');

// All routes require authentication and admin role
router.use(protect, authorize('admin'));

// Statistics and export routes
router.get('/stats', getUserStats);
router.get('/export', exportUsers);

// User bookings route
router.get('/:id/bookings',
  validate([commonValidations.id]),
  getUserBookings
);

// Main CRUD routes
router.route('/')
  .get(getAllUsers)
  .post(
    validate([
      commonValidations.name,
      commonValidations.email,
      commonValidations.password
    ]),
    createUser
  );

router.route('/:id')
  .get(
    validate([commonValidations.id]),
    getUser
  )
  .put(
    validate([commonValidations.id]),
    updateUser
  )
  .delete(
    validate([commonValidations.id]),
    deleteUser
  );

// User status toggles
router.patch(
  '/:id/toggle-block',
  validate([commonValidations.id]),
  toggleUserBlock
);

router.patch(
  '/:id/toggle-active',
  validate([commonValidations.id]),
  toggleUserActive
);

module.exports = router;