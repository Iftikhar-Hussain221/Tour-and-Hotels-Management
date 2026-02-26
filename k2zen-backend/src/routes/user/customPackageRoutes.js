const express = require('express');
const router = express.Router();
const {
  createCustomPackage,
  getMyCustomPackages,
  getCustomPackage,
  updateCustomPackage,
  cancelCustomPackage,
  getCustomPackageOptions,
  calculatePrice
} = require('../../controllers/user/customPackageController');
const { protect } = require('../../middleware/auth');
const { authorize } = require('../../middleware/roleCheck');

router.use(protect, authorize('user'));

router.get('/options', getCustomPackageOptions);
router.post('/calculate-price', calculatePrice);
router.post('/', createCustomPackage);
router.get('/', getMyCustomPackages);
router.get('/:id', getCustomPackage);
router.put('/:id', updateCustomPackage);
router.delete('/:id', cancelCustomPackage);

module.exports = router;