const User = require('../../models/User');
const AppError = require('../../utils/AppError');
const catchAsync = require('../../utils/catchAsync');
const emailService = require('../../utils/emailService');

// @desc    Create Hotel Partner (Admin only)
// @route   POST /api/admin/partners/create-hotel-partner
// @access  Private/Admin
exports.createHotelPartner = catchAsync(async (req, res, next) => {
  const { name, email, password, phone, partnerDetails } = req.body;

  // Check if user exists
  const existingUser = await User.findOne({ email });
  if (existingUser) {
    return next(new AppError('Email already registered', 400));
  }

  // Create hotel partner
  const user = await User.create({
    name,
    email,
    password,
    role: 'hotel_partner',
    phone,
    partnerDetails: {
      ...partnerDetails,
      verified: false
    },
    isActive: true,
    isBlocked: false
  });

  // Send email with credentials
  try {
    await emailService.sendEmail({
      email: user.email,
      subject: 'Your Hotel Partner Account Created',
      html: `
        <h1>Welcome to K2Zen Adventure!</h1>
        <p>Dear ${user.name},</p>
        <p>Your hotel partner account has been created by admin.</p>
        <p><strong>Login Credentials:</strong></p>
        <ul>
          <li>Email: ${user.email}</li>
          <li>Password: ${password}</li>
        </ul>
        <p>Please login and change your password immediately.</p>
        <p>You can now:</p>
        <ul>
          <li>Add and manage your hotels</li>
          <li>Manage room availability</li>
          <li>View bookings</li>
          <li>Upload hotel images</li>
        </ul>
        <br>
        <p>Best regards,</p>
        <p>K2Zen Adventure Team</p>
      `
    });
  } catch (error) {
    console.log('Email failed but partner created');
  }

  res.status(201).json({
    success: true,
    message: 'Hotel partner created successfully',
    data: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      temporaryPassword: password,
      status: 'active'
    }
  });
});

// @desc    Create Car Partner (Admin only)
// @route   POST /api/admin/partners/create-car-partner
// @access  Private/Admin
exports.createCarPartner = catchAsync(async (req, res, next) => {
  const { name, email, password, phone, partnerDetails } = req.body;

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    return next(new AppError('Email already registered', 400));
  }

  const user = await User.create({
    name,
    email,
    password,
    role: 'car_partner',
    phone,
    partnerDetails: {
      ...partnerDetails,
      verified: false
    },
    isActive: true,
    isBlocked: false
  });

  // Send email
  try {
    await emailService.sendEmail({
      email: user.email,
      subject: 'Your Car Partner Account Created',
      html: `
        <h1>Welcome to K2Zen Adventure!</h1>
        <p>Dear ${user.name},</p>
        <p>Your car partner account has been created by admin.</p>
        <p><strong>Login Credentials:</strong></p>
        <ul>
          <li>Email: ${user.email}</li>
          <li>Password: ${password}</li>
        </ul>
        <p>Please login and change your password immediately.</p>
        <p>You can now:</p>
        <ul>
          <li>Add and manage your cars</li>
          <li>Manage availability</li>
          <li>View bookings</li>
          <li>Upload car images</li>
        </ul>
        <br>
        <p>Best regards,</p>
        <p>K2Zen Adventure Team</p>
      `
    });
  } catch (error) {
    console.log('Email failed but partner created');
  }

  res.status(201).json({
    success: true,
    message: 'Car partner created successfully',
    data: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      temporaryPassword: password
    }
  });
});

// @desc    Get all partners
// @route   GET /api/admin/partners
// @access  Private/Admin
exports.getAllPartners = catchAsync(async (req, res, next) => {
  const { page = 1, limit = 10, type, verified } = req.query;
  const skip = (page - 1) * limit;

  const query = { role: { $in: ['hotel_partner', 'car_partner'] } };
  
  if (type === 'hotel') {
    query.role = 'hotel_partner';
  } else if (type === 'car') {
    query.role = 'car_partner';
  }
  
  if (verified !== undefined) {
    query['partnerDetails.verified'] = verified === 'true';
  }

  const partners = await User.find(query)
    .select('-password')
    .sort('-createdAt')
    .skip(skip)
    .limit(parseInt(limit));

  const total = await User.countDocuments(query);

  res.status(200).json({
    success: true,
    data: partners,
    pagination: {
      page: parseInt(page),
      limit: parseInt(limit),
      total,
      pages: Math.ceil(total / limit)
    }
  });
});

// @desc    Get single partner
// @route   GET /api/admin/partners/:id
// @access  Private/Admin
exports.getPartner = catchAsync(async (req, res, next) => {
  const partner = await User.findById(req.params.id)
    .select('-password');

  if (!partner || !['hotel_partner', 'car_partner'].includes(partner.role)) {
    return next(new AppError('Partner not found', 404));
  }

  res.status(200).json({
    success: true,
    data: partner
  });
});

// @desc    Verify partner
// @route   PATCH /api/admin/partners/:id/verify
// @access  Private/Admin
exports.verifyPartner = catchAsync(async (req, res, next) => {
  const partner = await User.findById(req.params.id);

  if (!partner || !['hotel_partner', 'car_partner'].includes(partner.role)) {
    return next(new AppError('Partner not found', 404));
  }

  partner.partnerDetails.verified = true;
  await partner.save();

  res.status(200).json({
    success: true,
    message: 'Partner verified successfully',
    data: { verified: true }
  });
});

// @desc    Toggle partner status
// @route   PATCH /api/admin/partners/:id/toggle-status
// @access  Private/Admin
exports.togglePartnerStatus = catchAsync(async (req, res, next) => {
  const { action, reason } = req.body;
  
  const partner = await User.findById(req.params.id);

  if (!partner || !['hotel_partner', 'car_partner'].includes(partner.role)) {
    return next(new AppError('Partner not found', 404));
  }

  if (action === 'block') {
    partner.isBlocked = true;
    message = 'Partner blocked successfully';
  } else if (action === 'unblock') {
    partner.isBlocked = false;
    message = 'Partner unblocked successfully';
  } else {
    return next(new AppError('Invalid action', 400));
  }

  await partner.save();

  res.status(200).json({
    success: true,
    message,
    data: { isBlocked: partner.isBlocked }
  });
});
