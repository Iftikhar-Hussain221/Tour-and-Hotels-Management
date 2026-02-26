const Setting = require('../../models/Setting');
const AppError = require('../../utils/AppError');
const catchAsync = require('../../utils/catchAsync');

// @desc    Get all settings
// @route   GET /api/admin/settings
// @access  Private/Admin
exports.getAllSettings = catchAsync(async (req, res, next) => {
  const { group } = req.query;

  const query = {};
  if (group) query.group = group;

  const settings = await Setting.find(query)
    .populate('updatedBy', 'name email')
    .sort('group key');

  // Group settings by group
  const groupedSettings = settings.reduce((acc, setting) => {
    if (!acc[setting.group]) {
      acc[setting.group] = [];
    }
    acc[setting.group].push(setting);
    return acc;
  }, {});

  res.status(200).json({
    success: true,
    data: groupedSettings
  });
});

// @desc    Get setting by key
// @route   GET /api/admin/settings/:key
// @access  Private/Admin
exports.getSetting = catchAsync(async (req, res, next) => {
  const setting = await Setting.findOne({ key: req.params.key });

  if (!setting) {
    return next(new AppError('Setting not found', 404));
  }

  res.status(200).json({
    success: true,
    data: setting
  });
});

// @desc    Update setting
// @route   PUT /api/admin/settings/:key
// @access  Private/Admin
exports.updateSetting = catchAsync(async (req, res, next) => {
  const { value } = req.body;

  let setting = await Setting.findOne({ key: req.params.key });

  if (!setting) {
    return next(new AppError('Setting not found', 404));
  }

  // Validate value based on type
  if (setting.type === 'number' && isNaN(Number(value))) {
    return next(new AppError('Value must be a number', 400));
  }

  if (setting.type === 'boolean' && typeof value !== 'boolean') {
    return next(new AppError('Value must be a boolean', 400));
  }

  if (setting.type === 'array' && !Array.isArray(value)) {
    return next(new AppError('Value must be an array', 400));
  }

  setting.value = value;
  setting.updatedBy = req.user.id;
  await setting.save();

  res.status(200).json({
    success: true,
    data: setting,
    message: 'Setting updated successfully'
  });
});

// @desc    Update multiple settings
// @route   POST /api/admin/settings/bulk-update
// @access  Private/Admin
exports.bulkUpdate = catchAsync(async (req, res, next) => {
  const { settings } = req.body;

  if (!settings || !Array.isArray(settings)) {
    return next(new AppError('Please provide an array of settings', 400));
  }

  const results = [];
  const errors = [];

  for (const item of settings) {
    try {
      const setting = await Setting.findOne({ key: item.key });
      
      if (!setting) {
        errors.push({ key: item.key, error: 'Setting not found' });
        continue;
      }

      // Validate value
      if (setting.type === 'number' && isNaN(Number(item.value))) {
        errors.push({ key: item.key, error: 'Value must be a number' });
        continue;
      }

      if (setting.type === 'boolean' && typeof item.value !== 'boolean') {
        errors.push({ key: item.key, error: 'Value must be a boolean' });
        continue;
      }

      setting.value = item.value;
      setting.updatedBy = req.user.id;
      await setting.save();
      
      results.push(setting);
    } catch (error) {
      errors.push({ key: item.key, error: error.message });
    }
  }

  res.status(200).json({
    success: true,
    data: {
      updated: results,
      errors: errors
    },
    message: `Updated ${results.length} settings, ${errors.length} failed`
  });
});

// @desc    Reset setting to default
// @route   POST /api/admin/settings/:key/reset
// @access  Private/Admin
exports.resetToDefault = catchAsync(async (req, res, next) => {
  const defaults = Setting.getDefaults();
  const defaultSetting = defaults[req.params.key];

  if (!defaultSetting) {
    return next(new AppError('No default value found for this setting', 404));
  }

  let setting = await Setting.findOne({ key: req.params.key });

  if (!setting) {
    // Create setting with default value
    setting = await Setting.create({
      key: req.params.key,
      value: defaultSetting.value,
      group: defaultSetting.group,
      label: defaultSetting.label,
      type: defaultSetting.type || 'string',
      updatedBy: req.user.id
    });
  } else {
    setting.value = defaultSetting.value;
    setting.updatedBy = req.user.id;
    await setting.save();
  }

  res.status(200).json({
    success: true,
    data: setting,
    message: 'Setting reset to default'
  });
});

// @desc    Get payment settings
// @route   GET /api/admin/settings/payment
// @access  Private/Admin
exports.getPaymentSettings = catchAsync(async (req, res, next) => {
  const settings = await Setting.find({ group: 'payment' });

  const paymentSettings = settings.reduce((acc, setting) => {
    acc[setting.key.replace('payment.', '')] = {
      value: setting.value,
      label: setting.label,
      type: setting.type
    };
    return acc;
  }, {});

  res.status(200).json({
    success: true,
    data: paymentSettings
  });
});

// @desc    Get booking settings
// @route   GET /api/admin/settings/booking
// @access  Private/Admin
exports.getBookingSettings = catchAsync(async (req, res, next) => {
  const settings = await Setting.find({ group: 'booking' });

  const bookingSettings = settings.reduce((acc, setting) => {
    acc[setting.key.replace('booking.', '')] = {
      value: setting.value,
      label: setting.label,
      type: setting.type
    };
    return acc;
  }, {});

  res.status(200).json({
    success: true,
    data: bookingSettings
  });
});

// @desc    Get email settings
// @route   GET /api/admin/settings/email
// @access  Private/Admin
exports.getEmailSettings = catchAsync(async (req, res, next) => {
  const settings = await Setting.find({ group: 'email' });

  const emailSettings = settings.reduce((acc, setting) => {
    acc[setting.key.replace('email.', '')] = {
      value: setting.value,
      label: setting.label,
      type: setting.type
    };
    return acc;
  }, {});

  res.status(200).json({
    success: true,
    data: emailSettings
  });
});

// @desc    Get general settings
// @route   GET /api/admin/settings/general
// @access  Private/Admin
exports.getGeneralSettings = catchAsync(async (req, res, next) => {
  const settings = await Setting.find({ group: 'general' });

  const generalSettings = settings.reduce((acc, setting) => {
    acc[setting.key.replace('general.', '')] = {
      value: setting.value,
      label: setting.label,
      type: setting.type
    };
    return acc;
  }, {});

  res.status(200).json({
    success: true,
    data: generalSettings
  });
});

// @desc    Get SEO settings
// @route   GET /api/admin/settings/seo
// @access  Private/Admin
exports.getSEOSettings = catchAsync(async (req, res, next) => {
  const settings = await Setting.find({ group: 'seo' });

  const seoSettings = settings.reduce((acc, setting) => {
    acc[setting.key.replace('seo.', '')] = {
      value: setting.value,
      label: setting.label,
      type: setting.type
    };
    return acc;
  }, {});

  res.status(200).json({
    success: true,
    data: seoSettings
  });
});

// @desc    Create new setting
// @route   POST /api/admin/settings
// @access  Private/Admin
exports.createSetting = catchAsync(async (req, res, next) => {
  const { key, value, group, label, type, options, isPublic, description } = req.body;

  // Check if setting already exists
  const existingSetting = await Setting.findOne({ key });
  if (existingSetting) {
    return next(new AppError('Setting with this key already exists', 400));
  }

  const setting = await Setting.create({
    key,
    value,
    group,
    label,
    type: type || 'string',
    options,
    isPublic: isPublic || false,
    description,
    updatedBy: req.user.id
  });

  res.status(201).json({
    success: true,
    data: setting,
    message: 'Setting created successfully'
  });
});

// @desc    Delete setting
// @route   DELETE /api/admin/settings/:key
// @access  Private/Admin
exports.deleteSetting = catchAsync(async (req, res, next) => {
  const setting = await Setting.findOne({ key: req.params.key });

  if (!setting) {
    return next(new AppError('Setting not found', 404));
  }

  await setting.deleteOne();

  res.status(200).json({
    success: true,
    message: 'Setting deleted successfully'
  });
});

// @desc    Initialize default settings
// @route   POST /api/admin/settings/init
// @access  Private/Admin
exports.initDefaultSettings = catchAsync(async (req, res, next) => {
  const defaults = Setting.getDefaults();
  const created = [];
  const skipped = [];

  for (const [key, setting] of Object.entries(defaults)) {
    const existing = await Setting.findOne({ key });
    
    if (!existing) {
      await Setting.create({
        key,
        value: setting.value,
        group: setting.group,
        label: setting.label,
        type: setting.type || 'string',
        isPublic: setting.isPublic || false,
        updatedBy: req.user.id
      });
      created.push(key);
    } else {
      skipped.push(key);
    }
  }

  res.status(200).json({
    success: true,
    data: {
      created,
      skipped
    },
    message: `Created ${created.length} settings, skipped ${skipped.length}`
  });
});

// @desc    Get setting groups
// @route   GET /api/admin/settings/groups
// @access  Private/Admin
exports.getSettingGroups = catchAsync(async (req, res, next) => {
  const groups = await Setting.distinct('group');

  const groupInfo = await Promise.all(
    groups.map(async (group) => {
      const count = await Setting.countDocuments({ group });
      return {
        name: group,
        count,
        label: group.charAt(0).toUpperCase() + group.slice(1)
      };
    })
  );

  res.status(200).json({
    success: true,
    data: groupInfo
  });
});