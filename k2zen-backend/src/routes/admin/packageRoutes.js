// const express = require('express');
// const router = express.Router();
// const {
//   getAllPackages,
//   getPackage,
//   createPackage,
//   updatePackage,
//   deletePackage,
//   togglePackageStatus,
//   uploadImages,
//   deleteImage,
//   updateCapacity,
//   getPackageStats,
//   getPackageBookings
// } = require('../../controllers/admin/packageController');

// const { protect } = require('../../middleware/auth');
// const { authorize } = require('../../middleware/roleCheck');
// const { uploadPackageImages } = require('../../middleware/upload');
// const { validate, commonValidations } = require('../../middleware/validation');

// // All routes require authentication and admin role
// router.use(protect, authorize('admin'));

// // Statistics route - must come before /:id routes
// router.get('/stats/overview', getPackageStats);

// // Package bookings route
// router.get('/:id/bookings', getPackageBookings);

// // Main CRUD routes
// router.route('/')
//   .get(getAllPackages)
//   .post(
//     uploadPackageImages,
//     validate([
//       commonValidations.packageTitle,
//       commonValidations.packagePrice
//     ]),
//     createPackage
//   );

// router.route('/:id')
//   .get(validate([commonValidations.id]), getPackage)
//   .put(
//     validate([commonValidations.id]),
//     updatePackage
//   )
//   .delete(
//     validate([commonValidations.id]),
//     deletePackage
//   );

// // Package status toggle
// router.patch(
//   '/:id/toggle-status',
//   validate([commonValidations.id]),
//   togglePackageStatus
// );

// // Package capacity update
// router.patch(
//   '/:id/capacity',
//   validate([commonValidations.id]),
//   updateCapacity
// );

// // Package images routes
// router.post(
//   '/:id/images',
//   validate([commonValidations.id]),
//   uploadPackageImages,
//   uploadImages
// );

// router.delete(
//   '/:id/images/:imageId',
//   validate([commonValidations.id]),
//   deleteImage
// );

// module.exports = router;


const express = require('express');
const router = express.Router();
const {
  getAllPackages,
  getPackage,
  createPackage,
  updatePackage,
  deletePackage,
  togglePackageStatus,
  uploadImages,
  deleteImage,
  updateCapacity,
  getPackageStats,
  getPackageBookings
} = require('../../controllers/admin/packageController');

const { protect } = require('../../middleware/auth');
const { authorize } = require('../../middleware/roleCheck');
let { uploadPackageImages } = require('../../middleware/upload');
let { validate, commonValidations } = require('../../middleware/validation');

// Add debug logging to check if middleware is properly imported
console.log('=== Package Routes Debug ===');
console.log('protect:', protect ? '✓ Loaded' : '✗ Missing');
console.log('authorize:', authorize ? '✓ Loaded' : '✗ Missing');
console.log('uploadPackageImages:', uploadPackageImages ? '✓ Loaded' : '✗ Missing');
console.log('validate:', validate ? '✓ Loaded' : '✗ Missing');
console.log('commonValidations:', commonValidations ? '✓ Loaded' : '✗ Missing');
console.log('==========================');

// All routes require authentication and admin role
router.use(protect, authorize('admin'));

// Statistics route - must come before /:id routes
router.get('/stats/overview', getPackageStats);

// Package bookings route
router.get('/:id/bookings', getPackageBookings);

// Main CRUD routes
router.route('/')
  .get(getAllPackages)
  .post(
    uploadPackageImages,
    validate([
      commonValidations.packageTitle,
      commonValidations.packagePrice
    ]),
    createPackage
  );

router.route('/:id')
  .get(validate([commonValidations.id]), getPackage)
  .put(
    validate([commonValidations.id]),
    updatePackage
  )
  .delete(
    validate([commonValidations.id]),
    deletePackage
  );

// Package status toggle
router.patch(
  '/:id/toggle-status',
  validate([commonValidations.id]),
  togglePackageStatus
);

// Package capacity update
router.patch(
  '/:id/capacity',
  validate([commonValidations.id]),
  updateCapacity
);

// Package images routes
router.post(
  '/:id/images',
  validate([commonValidations.id]),
  uploadPackageImages,
  uploadImages
);

router.delete(
  '/:id/images/:imageId',
  validate([commonValidations.id]),
  deleteImage
);

module.exports = router;