const express = require('express');
const router = express.Router();
const {
  getProfile,
  updateProfile,
  uploadProfileImage,
  deleteProfileImage,
  changePassword,
  getUserStats,
  getWishlist,
  addToWishlist,
  removeFromWishlist
} = require('../../controllers/user/profileController');
const { protect } = require('../../middleware/auth');
const { authorize } = require('../../middleware/roleCheck');
const { uploadUserImage } = require('../../middleware/upload');

router.use(protect, authorize('user'));

router.get('/', getProfile);
router.put('/', updateProfile);
router.post('/image', uploadUserImage, uploadProfileImage);
router.delete('/image', deleteProfileImage);
router.post('/change-password', changePassword);
router.get('/stats', getUserStats);

// Wishlist routes (optional)
router.get('/wishlist', getWishlist);
router.post('/wishlist', addToWishlist);
router.delete('/wishlist/:type/:itemId', removeFromWishlist);

module.exports = router;