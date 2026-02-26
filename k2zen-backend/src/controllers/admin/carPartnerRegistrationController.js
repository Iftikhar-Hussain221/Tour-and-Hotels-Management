const User = require('../../models/User');
const Car = require('../../models/Car');
const Booking = require('../../models/Booking');
const AppError = require('../../utils/AppError');
const catchAsync = require('../../utils/catchAsync');
const emailService = require('../../utils/emailService');

// @desc    Create Car Partner (Admin only)
// @route   POST /api/admin/partners/create-car-partner
// @access  Private/Admin
exports.createCarPartner = catchAsync(async (req, res, next) => {
  const { name, email, password, phone, partnerDetails } = req.body;

  // Check if user exists
  const existingUser = await User.findOne({ email });
  if (existingUser) {
    return next(new AppError('Email already registered', 400));
  }

  // Create car partner
  const user = await User.create({
    name,
    email,
    password,
    role: 'car_partner',
    phone,
    partnerDetails: {
      companyName: partnerDetails?.companyName || name,
      licenseNumber: partnerDetails?.licenseNumber,
      gstNumber: partnerDetails?.gstNumber,
      verified: false
    },
    isActive: true,
    isBlocked: false
  });

  // Send email with credentials
  try {
    await emailService.sendEmail({
      email: user.email,
      subject: '🚗 Your Car Partner Account Created - K2Zen Adventure',
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 20px; text-align: center; border-radius: 10px 10px 0 0; }
            .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
            .credentials { background: white; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #667eea; }
            .footer { text-align: center; margin-top: 30px; color: #666; font-size: 14px; }
            .btn { display: inline-block; padding: 12px 24px; background: #667eea; color: white; text-decoration: none; border-radius: 6px; margin-top: 20px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>🎉 Welcome to K2Zen Adventure!</h1>
            </div>
            <div class="content">
              <h2>Dear ${user.name},</h2>
              <p>Your car partner account has been successfully created by our admin team. We're excited to have you on board!</p>
              
              <div class="credentials">
                <h3 style="margin-top: 0;">🔑 Login Credentials:</h3>
                <p><strong>Email:</strong> ${user.email}</p>
                <p><strong>Temporary Password:</strong> ${password}</p>
                <p style="color: #e53e3e; font-size: 14px;"><em>⚠️ Please change your password after first login</em></p>
              </div>

              <h3>🚀 What You Can Do Now:</h3>
              <ul>
                <li>✅ Add and manage your cars</li>
                <li>✅ Set prices and availability</li>
                <li>✅ Upload car images</li>
                <li>✅ View and manage bookings</li>
                <li>✅ Track your earnings</li>
                <li>✅ Update car features and details</li>
              </ul>

              <a href="${process.env.FRONTEND_URL || 'http://localhost:3000'}/partner/login" class="btn">Login to Dashboard</a>

              <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd;">
                <p><strong>Need Help?</strong></p>
                <p>Contact our support team at support@k2zen.com or call +92 300 1234567</p>
              </div>
            </div>
            <div class="footer">
              <p>© 2024 K2Zen Adventure. All rights reserved.</p>
            </div>
          </div>
        </body>
        </html>
      `
    });
  } catch (error) {
    console.log('Email failed but partner created:', error);
  }

  res.status(201).json({
    success: true,
    message: 'Car partner created successfully',
    data: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      temporaryPassword: password,
      status: 'active',
      verified: false
    }
  });
});

// @desc    Get all car partners
// @route   GET /api/admin/partners/car
// @access  Private/Admin
exports.getAllCarPartners = catchAsync(async (req, res, next) => {
  const { page = 1, limit = 10, verified, status, search } = req.query;
  const skip = (page - 1) * limit;

  const query = { role: 'car_partner' };
  
  if (verified !== undefined) {
    query['partnerDetails.verified'] = verified === 'true';
  }
  
  if (status === 'active') {
    query.isActive = true;
    query.isBlocked = false;
  } else if (status === 'blocked') {
    query.isBlocked = true;
  } else if (status === 'inactive') {
    query.isActive = false;
  }

  if (search) {
    query.$or = [
      { name: { $regex: search, $options: 'i' } },
      { email: { $regex: search, $options: 'i' } },
      { 'partnerDetails.companyName': { $regex: search, $options: 'i' } }
    ];
  }

  const partners = await User.find(query)
    .select('-password -resetPasswordToken -resetPasswordExpire')
    .sort('-createdAt')
    .skip(skip)
    .limit(parseInt(limit));

  // Get stats for each partner
  const partnersWithStats = await Promise.all(
    partners.map(async (partner) => {
      const cars = await Car.find({ partner: partner._id });
      const carIds = cars.map(c => c._id);

      const bookings = await Booking.countDocuments({
        car: { $in: carIds },
        bookingType: 'car'
      });

      const revenue = await Booking.aggregate([
        {
          $match: {
            car: { $in: carIds },
            bookingType: 'car',
            paymentStatus: 'paid'
          }
        },
        {
          $group: {
            _id: null,
            total: { $sum: '$finalAmount' }
          }
        }
      ]);

      return {
        ...partner.toObject(),
        stats: {
          totalCars: cars.length,
          activeCars: cars.filter(c => c.isActive).length,
          availableCars: cars.filter(c => c.availability).length,
          verifiedCars: cars.filter(c => c.verified).length,
          totalBookings: bookings,
          totalRevenue: revenue[0]?.total || 0
        }
      };
    })
  );

  const total = await User.countDocuments(query);

  res.status(200).json({
    success: true,
    data: partnersWithStats,
    pagination: {
      page: parseInt(page),
      limit: parseInt(limit),
      total,
      pages: Math.ceil(total / limit)
    }
  });
});

// @desc    Get single car partner
// @route   GET /api/admin/partners/car/:id
// @access  Private/Admin
exports.getCarPartner = catchAsync(async (req, res, next) => {
  const partner = await User.findById(req.params.id)
    .select('-password -resetPasswordToken -resetPasswordExpire');

  if (!partner || partner.role !== 'car_partner') {
    return next(new AppError('Car partner not found', 404));
  }

  // Get partner's cars
  const cars = await Car.find({ partner: partner._id })
    .sort('-createdAt');

  // Get booking statistics
  const carIds = cars.map(c => c._id);

  const bookings = await Booking.find({
    car: { $in: carIds },
    bookingType: 'car'
  })
    .populate('user', 'name email phone')
    .sort('-createdAt')
    .limit(20);

  const bookingStats = await Booking.aggregate([
    {
      $match: {
        car: { $in: carIds },
        bookingType: 'car'
      }
    },
    {
      $group: {
        _id: '$bookingStatus',
        count: { $sum: 1 },
        revenue: { $sum: '$finalAmount' }
      }
    }
  ]);

  const revenue = await Booking.aggregate([
    {
      $match: {
        car: { $in: carIds },
        bookingType: 'car',
        paymentStatus: 'paid'
      }
    },
    {
      $group: {
        _id: {
          year: { $year: '$createdAt' },
          month: { $month: '$createdAt' }
        },
        total: { $sum: '$finalAmount' }
      }
    },
    { $sort: { '_id.year': -1, '_id.month': -1 } },
    { $limit: 12 }
  ]);

  const performance = {
    totalCars: cars.length,
    activeCars: cars.filter(c => c.isActive).length,
    availableCars: cars.filter(c => c.availability).length,
    verifiedCars: cars.filter(c => c.verified).length,
    totalBookings: bookings.length,
    totalRevenue: revenue.reduce((sum, r) => sum + r.total, 0),
    monthlyRevenue: revenue,
    bookingStats
  };

  res.status(200).json({
    success: true,
    data: {
      partner,
      cars,
      recentBookings: bookings,
      performance
    }
  });
});

// @desc    Verify car partner
// @route   PATCH /api/admin/partners/car/:id/verify
// @access  Private/Admin
exports.verifyCarPartner = catchAsync(async (req, res, next) => {
  const partner = await User.findById(req.params.id);

  if (!partner || partner.role !== 'car_partner') {
    return next(new AppError('Car partner not found', 404));
  }

  partner.partnerDetails.verified = true;
  await partner.save();

  // Verify all their cars
  await Car.updateMany(
    { partner: partner._id },
    { verified: true, verifiedBy: req.user.id, verifiedAt: Date.now() }
  );

  // Send verification email
  try {
    await emailService.sendEmail({
      email: partner.email,
      subject: '✅ Your Car Partner Account Has Been Verified!',
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(135deg, #48bb78 0%, #38a169 100%); color: white; padding: 20px; text-align: center; border-radius: 10px 10px 0 0; }
            .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
            .footer { text-align: center; margin-top: 30px; color: #666; font-size: 14px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>✅ Verification Successful!</h1>
            </div>
            <div class="content">
              <h2>Dear ${partner.name},</h2>
              <p>Congratulations! Your car partner account has been verified by our admin team.</p>
              <p>All your cars are now live and can be booked by customers.</p>
              <p>You can now:</p>
              <ul>
                <li>🚗 List unlimited cars</li>
                <li>📅 Manage availability calendar</li>
                <li>💰 Track earnings</li>
                <li>⭐ Get verified badge</li>
              </ul>
            </div>
            <div class="footer">
              <p>© 2024 K2Zen Adventure. All rights reserved.</p>
            </div>
          </div>
        </body>
        </html>
      `
    });
  } catch (error) {
    console.log('Email failed but partner verified');
  }

  res.status(200).json({
    success: true,
    message: 'Car partner verified successfully',
    data: { verified: true }
  });
});

// @desc    Toggle car partner status
// @route   PATCH /api/admin/partners/car/:id/toggle-status
// @access  Private/Admin
exports.toggleCarPartnerStatus = catchAsync(async (req, res, next) => {
  const { action, reason } = req.body;
  
  const partner = await User.findById(req.params.id);

  if (!partner || partner.role !== 'car_partner') {
    return next(new AppError('Car partner not found', 404));
  }

  let message;
  if (action === 'block') {
    partner.isBlocked = true;
    partner.blockedReason = reason;
    partner.blockedAt = Date.now();
    partner.blockedBy = req.user.id;
    message = 'Car partner blocked successfully';

    // Block all their cars
    await Car.updateMany(
      { partner: partner._id },
      { isActive: false }
    );

    // Send block email
    try {
      await emailService.sendEmail({
        email: partner.email,
        subject: '⚠️ Account Status Update - K2Zen Adventure',
        html: `
          <h1>Account Blocked</h1>
          <p>Dear ${partner.name},</p>
          <p>Your car partner account has been blocked.</p>
          ${reason ? `<p><strong>Reason:</strong> ${reason}</p>` : ''}
          <p>Please contact admin for more information.</p>
        `
      });
    } catch (error) {
      console.log('Email failed');
    }

  } else if (action === 'unblock') {
    partner.isBlocked = false;
    partner.blockedReason = undefined;
    partner.blockedAt = undefined;
    partner.blockedBy = undefined;
    message = 'Car partner unblocked successfully';

    // Restore their cars
    await Car.updateMany(
      { partner: partner._id },
      { isActive: true }
    );

  } else {
    return next(new AppError('Invalid action. Use "block" or "unblock"', 400));
  }

  await partner.save();

  res.status(200).json({
    success: true,
    message,
    data: { isBlocked: partner.isBlocked }
  });
});

// @desc    Get car partner statistics
// @route   GET /api/admin/partners/car/stats
// @access  Private/Admin
exports.getCarPartnerStats = catchAsync(async (req, res, next) => {
  const stats = await User.aggregate([
    {
      $match: { role: 'car_partner' }
    },
    {
      $facet: {
        overview: [
          {
            $group: {
              _id: null,
              totalPartners: { $sum: 1 },
              verifiedPartners: {
                $sum: { $cond: ['$partnerDetails.verified', 1, 0] }
              },
              activePartners: {
                $sum: { $cond: [{ $and: ['$isActive', { $not: '$isBlocked' }] }, 1, 0] }
              },
              blockedPartners: {
                $sum: { $cond: ['$isBlocked', 1, 0] }
              }
            }
          }
        ],
        recentPartners: [
          { $sort: { createdAt: -1 } },
          { $limit: 5 },
          { $project: { name: 1, email: 1, createdAt: 1 } }
        ]
      }
    }
  ]);

  res.status(200).json({
    success: true,
    data: stats[0]
  });
});