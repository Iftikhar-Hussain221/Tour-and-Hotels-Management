const User = require('../../models/User');
const Partner = require('../../models/Partner');
const Hotel = require('../../models/Hotel');
const Car = require('../../models/Car');
const Booking = require('../../models/Booking');
const AppError = require('../../utils/AppError');
const catchAsync = require('../../utils/catchAsync');
const emailService = require('../../utils/emailService');

// @desc    Get all partners
// @route   GET /api/admin/partners
// @access  Private/Admin
exports.getAllPartners = catchAsync(async (req, res, next) => {
  const {
    page = 1,
    limit = 10,
    search,
    type,
    verified,
    status,
    sortBy = '-createdAt'
  } = req.query;
  
  const skip = (page - 1) * limit;
  const query = {};

  // Filter by role
  if (type === 'hotel') {
    query.role = 'hotel_partner';
  } else if (type === 'car') {
    query.role = 'car_partner';
  } else if (type === 'both') {
    query.role = { $in: ['hotel_partner', 'car_partner'] };
  }

  // Search
  if (search) {
    query.$or = [
      { name: { $regex: search, $options: 'i' } },
      { email: { $regex: search, $options: 'i' } },
      { phone: { $regex: search, $options: 'i' } },
      { 'partnerDetails.companyName': { $regex: search, $options: 'i' } }
    ];
  }

  // Status filters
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

  const partners = await User.find(query)
    .select('-password')
    .sort(sortBy)
    .skip(skip)
    .limit(parseInt(limit));

  const total = await User.countDocuments(query);

  // Get additional stats for each partner
  const partnersWithStats = await Promise.all(
    partners.map(async (partner) => {
      const hotels = await Hotel.countDocuments({ partner: partner._id });
      const cars = await Car.countDocuments({ partner: partner._id });
      
      const bookings = await Booking.countDocuments({
        $or: [
          { hotel: { $in: await Hotel.find({ partner: partner._id }).distinct('_id') } },
          { car: { $in: await Car.find({ partner: partner._id }).distinct('_id') } }
        ]
      });

      const revenue = await Booking.aggregate([
        {
          $match: {
            $or: [
              { hotel: { $in: await Hotel.find({ partner: partner._id }).distinct('_id') } },
              { car: { $in: await Car.find({ partner: partner._id }).distinct('_id') } }
            ],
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
          totalHotels: hotels,
          totalCars: cars,
          totalBookings: bookings,
          totalRevenue: revenue[0]?.total || 0
        }
      };
    })
  );

  // Get overall statistics
  const overallStats = await User.aggregate([
    {
      $match: { role: { $in: ['hotel_partner', 'car_partner'] } }
    },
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
  ]);

  res.status(200).json({
    success: true,
    data: partnersWithStats,
    overallStats: overallStats[0] || {},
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

  // Get partner's hotels
  const hotels = await Hotel.find({ partner: partner._id })
    .select('name location starRating isActive verified bookingCount rating');

  // Get partner's cars
  const cars = await Car.find({ partner: partner._id })
    .select('make model category pricePerDay isActive verified bookingCount');

  // Get booking statistics
  const hotelIds = hotels.map(h => h._id);
  const carIds = cars.map(c => c._id);

  const bookings = await Booking.find({
    $or: [
      { hotel: { $in: hotelIds } },
      { car: { $in: carIds } }
    ]
  })
    .populate('user', 'name email')
    .sort('-createdAt')
    .limit(20);

  // Get revenue statistics
  const revenue = await Booking.aggregate([
    {
      $match: {
        $or: [
          { hotel: { $in: hotelIds } },
          { car: { $in: carIds } }
        ],
        paymentStatus: 'paid'
      }
    },
    {
      $group: {
        _id: {
          year: { $year: '$createdAt' },
          month: { $month: '$createdAt' }
        },
        total: { $sum: '$finalAmount' },
        count: { $sum: 1 }
      }
    },
    { $sort: { '_id.year': -1, '_id.month': -1 } },
    { $limit: 12 }
  ]);

  // Get performance metrics
  const performance = {
    totalHotels: hotels.length,
    totalCars: cars.length,
    activeHotels: hotels.filter(h => h.isActive).length,
    activeCars: cars.filter(c => c.isActive).length,
    verifiedHotels: hotels.filter(h => h.verified).length,
    verifiedCars: cars.filter(c => c.verified).length,
    totalBookings: bookings.length,
    recentRevenue: revenue.reduce((sum, r) => sum + r.total, 0),
    monthlyRevenue: revenue
  };

  res.status(200).json({
    success: true,
    data: {
      partner,
      hotels,
      cars,
      recentBookings: bookings,
      performance
    }
  });
});

// @desc    Update partner
// @route   PUT /api/admin/partners/:id
// @access  Private/Admin
exports.updatePartner = catchAsync(async (req, res, next) => {
  const partner = await User.findById(req.params.id);

  if (!partner || !['hotel_partner', 'car_partner'].includes(partner.role)) {
    return next(new AppError('Partner not found', 404));
  }

  const allowedUpdates = [
    'name',
    'phone',
    'address',
    'city',
    'country',
    'partnerDetails'
  ];

  const updates = {};
  Object.keys(req.body).forEach(key => {
    if (allowedUpdates.includes(key)) {
      updates[key] = req.body[key];
    }
  });

  const updatedPartner = await User.findByIdAndUpdate(
    req.params.id,
    updates,
    { new: true, runValidators: true }
  ).select('-password');

  res.status(200).json({
    success: true,
    data: updatedPartner,
    message: 'Partner updated successfully'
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

  // Verify all their hotels/cars
  await Hotel.updateMany(
    { partner: partner._id },
    { verified: true, verifiedBy: req.user.id, verifiedAt: Date.now() }
  );

  await Car.updateMany(
    { partner: partner._id },
    { verified: true, verifiedBy: req.user.id, verifiedAt: Date.now() }
  );

  // Send notification email
  try {
    await emailService.sendEmail({
      email: partner.email,
      subject: 'Your Partner Account Has Been Verified!',
      html: `
        <h1>Partner Account Verified</h1>
        <p>Dear ${partner.name},</p>
        <p>Congratulations! Your partner account has been verified by our admin team.</p>
        <p>All your hotels and cars are now live and can be booked by customers.</p>
        <br>
        <p>Best regards,</p>
        <p>K2Zen Adventure Team</p>
      `
    });
  } catch (error) {
    console.log('Email notification failed');
  }

  res.status(200).json({
    success: true,
    data: { verified: true },
    message: 'Partner verified successfully'
  });
});

// @desc    Toggle partner status (Block/Unblock)
// @route   PATCH /api/admin/partners/:id/toggle-status
// @access  Private/Admin
exports.togglePartnerStatus = catchAsync(async (req, res, next) => {
  const { action, reason } = req.body; // action: 'block' or 'unblock'
  
  const partner = await User.findById(req.params.id);

  if (!partner || !['hotel_partner', 'car_partner'].includes(partner.role)) {
    return next(new AppError('Partner not found', 404));
  }

  if (action === 'block') {
    partner.isBlocked = true;
    
    // Block all their hotels/cars
    await Hotel.updateMany(
      { partner: partner._id },
      { isActive: false }
    );
    await Car.updateMany(
      { partner: partner._id },
      { isActive: false }
    );

    // Send notification email
    try {
      await emailService.sendEmail({
        email: partner.email,
        subject: 'Account Status Update',
        html: `
          <h1>Account Blocked</h1>
          <p>Dear ${partner.name},</p>
          <p>Your partner account has been blocked.</p>
          ${reason ? `<p><strong>Reason:</strong> ${reason}</p>` : ''}
          <p>Please contact admin for more information.</p>
          <br>
          <p>Best regards,</p>
          <p>K2Zen Adventure Team</p>
        `
      });
    } catch (error) {
      console.log('Email notification failed');
    }

    message = 'Partner blocked successfully';
  } else if (action === 'unblock') {
    partner.isBlocked = false;
    
    // Restore their hotels/cars
    await Hotel.updateMany(
      { partner: partner._id },
      { isActive: true }
    );
    await Car.updateMany(
      { partner: partner._id },
      { isActive: true }
    );

    message = 'Partner unblocked successfully';
  } else {
    return next(new AppError('Invalid action', 400));
  }

  await partner.save();

  res.status(200).json({
    success: true,
    data: { isBlocked: partner.isBlocked },
    message
  });
});

// @desc    Get partner's hotels
// @route   GET /api/admin/partners/:id/hotels
// @access  Private/Admin
exports.getPartnerHotels = catchAsync(async (req, res, next) => {
  const { page = 1, limit = 10 } = req.query;
  
  const partner = await User.findById(req.params.id);

  if (!partner) {
    return next(new AppError('Partner not found', 404));
  }

  const hotels = await Hotel.find({ partner: partner._id })
    .sort('-createdAt')
    .skip((page - 1) * limit)
    .limit(parseInt(limit));

  const total = await Hotel.countDocuments({ partner: partner._id });

  res.status(200).json({
    success: true,
    data: hotels,
    pagination: {
      page: parseInt(page),
      limit: parseInt(limit),
      total,
      pages: Math.ceil(total / limit)
    }
  });
});

// @desc    Get partner's cars
// @route   GET /api/admin/partners/:id/cars
// @access  Private/Admin
exports.getPartnerCars = catchAsync(async (req, res, next) => {
  const { page = 1, limit = 10 } = req.query;
  
  const partner = await User.findById(req.params.id);

  if (!partner) {
    return next(new AppError('Partner not found', 404));
  }

  const cars = await Car.find({ partner: partner._id })
    .sort('-createdAt')
    .skip((page - 1) * limit)
    .limit(parseInt(limit));

  const total = await Car.countDocuments({ partner: partner._id });

  res.status(200).json({
    success: true,
    data: cars,
    pagination: {
      page: parseInt(page),
      limit: parseInt(limit),
      total,
      pages: Math.ceil(total / limit)
    }
  });
});

// @desc    Get partner's bookings
// @route   GET /api/admin/partners/:id/bookings
// @access  Private/Admin
exports.getPartnerBookings = catchAsync(async (req, res, next) => {
  const { page = 1, limit = 10, status, type } = req.query;
  
  const partner = await User.findById(req.params.id);

  if (!partner) {
    return next(new AppError('Partner not found', 404));
  }

  const hotelIds = await Hotel.find({ partner: partner._id }).distinct('_id');
  const carIds = await Car.find({ partner: partner._id }).distinct('_id');

  const query = {
    $or: [
      { hotel: { $in: hotelIds } },
      { car: { $in: carIds } }
    ]
  };

  if (status) query.bookingStatus = status;
  if (type === 'hotel') {
    query.hotel = { $in: hotelIds };
    query.car = { $exists: false };
  } else if (type === 'car') {
    query.car = { $in: carIds };
    query.hotel = { $exists: false };
  }

  const bookings = await Booking.find(query)
    .populate('user', 'name email')
    .populate('hotel', 'name')
    .populate('car', 'make model')
    .sort('-createdAt')
    .skip((page - 1) * limit)
    .limit(parseInt(limit));

  const total = await Booking.countDocuments(query);

  res.status(200).json({
    success: true,
    data: bookings,
    pagination: {
      page: parseInt(page),
      limit: parseInt(limit),
      total,
      pages: Math.ceil(total / limit)
    }
  });
});

// @desc    Get partner statistics
// @route   GET /api/admin/partners/stats
// @access  Private/Admin
exports.getPartnerStats = catchAsync(async (req, res, next) => {
  const stats = await User.aggregate([
    {
      $match: { role: { $in: ['hotel_partner', 'car_partner'] } }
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
        byRole: [
          {
            $group: {
              _id: '$role',
              count: { $sum: 1 },
              verified: {
                $sum: { $cond: ['$partnerDetails.verified', 1, 0] }
              }
            }
          }
        ],
        topPartners: [
          {
            $lookup: {
              from: 'hotels',
              localField: '_id',
              foreignField: 'partner',
              as: 'hotels'
            }
          },
          {
            $lookup: {
              from: 'cars',
              localField: '_id',
              foreignField: 'partner',
              as: 'cars'
            }
          },
          {
            $addFields: {
              totalHotels: { $size: '$hotels' },
              totalCars: { $size: '$cars' },
              totalItems: { $add: [{ $size: '$hotels' }, { $size: '$cars' }] }
            }
          },
          {
            $sort: { totalItems: -1 }
          },
          {
            $limit: 10
          },
          {
            $project: {
              name: 1,
              email: 1,
              role: 1,
              totalHotels: 1,
              totalCars: 1,
              'partnerDetails.verified': 1
            }
          }
        ]
      }
    }
  ]);

  res.status(200).json({
    success: true,
    data: stats[0]
  });
});