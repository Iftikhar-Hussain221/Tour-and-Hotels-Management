const express = require('express');
const router = express.Router();
const {
  getAllSettings,
  getSetting,
  updateSetting,
  bulkUpdate,
  resetToDefault,
  getPaymentSettings,
  getBookingSettings,
  getEmailSettings,
  getGeneralSettings,
  getSEOSettings,
  createSetting,
  deleteSetting,
  initDefaultSettings,
  getSettingGroups
} = require('../../controllers/admin/settingController');

const { protect } = require('../../middleware/auth');
const { authorize } = require('../../middleware/roleCheck');
const { validate } = require('../../middleware/validation');

// All routes require authentication and admin role
router.use(protect, authorize('admin'));

// Initialize default settings
router.post('/init', initDefaultSettings);

// Get setting groups
router.get('/groups', getSettingGroups);

// Group specific settings
router.get('/payment', getPaymentSettings);
router.get('/booking', getBookingSettings);
router.get('/email', getEmailSettings);
router.get('/general', getGeneralSettings);
router.get('/seo', getSEOSettings);

// Bulk update
router.post('/bulk-update', bulkUpdate);

// Main CRUD routes
router.route('/')
  .get(getAllSettings)
  .post(createSetting);

router.route('/:key')
  .get(getSetting)
  .put(updateSetting)
  .delete(deleteSetting);

// Reset to default
router.post('/:key/reset', resetToDefault);

module.exports = router;