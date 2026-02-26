const express = require('express');
const router = express.Router();
const {
  getAllReviews,
  getReview,
  updateReviewStatus,
  respondToReview,
  deleteReview,
  bulkUpdate,
  getReviewStats
} = require('../../controllers/admin/reviewController');

const { protect } = require('../../middleware/auth');
const { authorize } = require('../../middleware/roleCheck');
const { validate, commonValidations } = require('../../middleware/validation');

// All routes require authentication and admin role
router.use(protect, authorize('admin'));

// Statistics route
router.get('/stats', getReviewStats);

// Bulk operations
router.post('/bulk-update', bulkUpdate);

// Main CRUD routes
router.route('/')
  .get(getAllReviews);

router.route('/:id')
  .get(
    validate([commonValidations.id]),
    getReview
  )
  .delete(
    validate([commonValidations.id]),
    deleteReview
  );

// Review status update
router.patch(
  '/:id/status',
  validate([commonValidations.id]),
  updateReviewStatus
);

// Respond to review
router.post(
  '/:id/respond',
  validate([commonValidations.id]),
  respondToReview
);

module.exports = router;