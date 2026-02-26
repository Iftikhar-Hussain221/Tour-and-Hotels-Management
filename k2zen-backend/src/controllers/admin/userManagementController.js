const User = require('../../models/User');
const Booking = require('../../models/Booking');
const Review = require('../../models/Review');
const AppError = require('../../utils/AppError');
const catchAsync = require('../../utils/catchAsync');
const emailService = require('../../utils/emailService');

// @desc    Get all users
// @route   GET /api/admin/users
// @access  Private/Admin
exports.getAllUsers = catchAsync(async (req, res, next) => {
  const {
    page = 1,
    limit = 10,
    search,
    role,
    status,
    sortBy = '-createdAt',
    startDate,
    endDate
  } = req.query;
  
  const skip = (page - 1) * limit;
  const query = {};

  // Filter by role
  if (role && role !== 'all') {
    query.role = role;
  }

  // Search
  if (search) {
    query.$or = [
      { name: { $regex: search, $options: 'i' } },
      { email: { $regex: search, $options: 'i' } },
      { phone: { $regex: search, $options: 'i' } }
    ];
  }

  // Status filters
  if (status === 'active') {
    query.isActive = true;
    query.isBlocked = false;
  } else if (status === 'blocked') {
    query.isBlocked = true;
  } else if (status === 'inactive') {
    query.isActive = false;
  }

  // Date range
  if (startDate || endDate) {
    query.createdAt = {};
    if (startDate) query.createdAt.$gte = new Date(startDate);
    if (endDate) query.createdAt.$lte = new Date(endDate);
  }

  const users = await User.find(query)
    .select('-password -resetPasswordToken -resetPasswordExpire')
    .sort(sortBy)
    .skip(skip)
    .limit(parseInt(limit));

  const total = await User.countDocuments(query);

  // Get user statistics with bookings
  const usersWithStats = await Promise.all(
    users.map(async (user) => {
      const bookings = await Booking.countDocuments({ user: user._id });
      const reviews = await Review.countDocuments({ user: user._id });
      const totalSpent = await Booking.aggregate([
        {
          $match: {
            user: user._id,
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
        ...user.toObject(),
        stats: {
          totalBookings: bookings,
          totalReviews: reviews,
          totalSpent: totalSpent[0]?.total || 0
        }
      };
    })
  );

  // Get overall statistics
  const overallStats = await User.aggregate([
    {
      $group: {
        _id: null,
        totalUsers: { $sum: 1 },
        activeUsers: {
          $sum: { $cond: [{ $and: ['$isActive', { $not: '$isBlocked' }] }, 1, 0] }
        },
        blockedUsers: { $sum: { $cond: ['$isBlocked', 1, 0] } },
        adminUsers: { $sum: { $cond: [{ $eq: ['$role', 'admin'] }, 1, 0] } },
        regularUsers: { $sum: { $cond: [{ $eq: ['$role', 'user'] }, 1, 0] } }
      }
    }
  ]);

  res.status(200).json({
    success: true,
    data: usersWithStats,
    overallStats: overallStats[0] || {},
    pagination: {
      page: parseInt(page),
      limit: parseInt(limit),
      total,
      pages: Math.ceil(total / limit)
    }
  });
});

// @desc    Get single user
// @route   GET /api/admin/users/:id
// @access  Private/Admin
exports.getUser = catchAsync(async (req, res, next) => {
  const user = await User.findById(req.params.id)
    .select('-password -resetPasswordToken -resetPasswordExpire');

  if (!user) {
    return next(new AppError('User not found', 404));
  }

  // Get user's bookings
  const bookings = await Booking.find({ user: user._id })
    .populate('package', 'title')
    .populate('hotel', 'name')
    .populate('car', 'make model')
    .sort('-createdAt')
    .limit(20);

  // Get user's reviews
  const reviews = await Review.find({ user: user._id })
    .populate('itemId')
    .sort('-createdAt')
    .limit(10);

  // Get booking statistics
  const bookingStats = await Booking.aggregate([
    {
      $match: { user: user._id }
    },
    {
      $group: {
        _id: '$bookingStatus',
        count: { $sum: 1 },
        totalAmount: { $sum: '$finalAmount' }
      }
    }
  ]);

  // Get total spent
  const totalSpent = await Booking.aggregate([
    {
      $match: {
        user: user._id,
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

  // Get monthly activity
  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

  const monthlyActivity = await Booking.aggregate([
    {
      $match: {
        user: user._id,
        createdAt: { $gte: sixMonthsAgo }
      }
    },
    {
      $group: {
        _id: {
          year: { $year: '$createdAt' },
          month: { $month: '$createdAt' }
        },
        bookings: { $sum: 1 },
        spent: { $sum: '$finalAmount' }
      }
    },
    { $sort: { '_id.year': 1, '_id.month': 1 } }
  ]);

  res.status(200).json({
    success: true,
    data: {
      user,
      recentBookings: bookings,
      recentReviews: reviews,
      bookingStats,
      totalSpent: totalSpent[0]?.total || 0,
      monthlyActivity,
      totalBookings: bookings.length,
      totalReviews: reviews.length
    }
  });
});

// @desc    Create new user (by admin)
// @route   POST /api/admin/users
// @access  Private/Admin
exports.createUser = catchAsync(async (req, res, next) => {
  const { name, email, password, role, phone, address } = req.body;

  // Check if user exists
  const existingUser = await User.findOne({ email });
  if (existingUser) {
    return next(new AppError('Email already registered', 400));
  }

  // Create user
  const user = await User.create({
    name,
    email,
    password,
    role: role || 'user',
    phone,
    address,
    isActive: true,
    isBlocked: false
  });

  // Send welcome email
  try {
    await emailService.sendWelcomeEmail(user);
  } catch (error) {
    console.log('Email failed but user created');
  }

  res.status(201).json({
    success: true,
    data: user.select('-password'),
    message: 'User created successfully'
  });
});

// @desc    Update user
// @route   PUT /api/admin/users/:id
// @access  Private/Admin
exports.updateUser = catchAsync(async (req, res, next) => {
  const user = await User.findById(req.params.id);

  if (!user) {
    return next(new AppError('User not found', 404));
  }

  const allowedUpdates = [
    'name',
    'email',
    'phone',
    'address',
    'city',
    'country',
    'role',
    'profileImage'
  ];

  const updates = {};
  Object.keys(req.body).forEach(key => {
    if (allowedUpdates.includes(key)) {
      updates[key] = req.body[key];
    }
  });

  // If email is being updated, check it's not taken
  if (updates.email && updates.email !== user.email) {
    const existingUser = await User.findOne({ email: updates.email });
    if (existingUser) {
      return next(new AppError('Email already in use', 400));
    }
  }

  const updatedUser = await User.findByIdAndUpdate(
    req.params.id,
    updates,
    { new: true, runValidators: true }
  ).select('-password');

  res.status(200).json({
    success: true,
    data: updatedUser,
    message: 'User updated successfully'
  });
});

// @desc    Block/Unblock user
// @route   PATCH /api/admin/users/:id/toggle-block
// @access  Private/Admin
exports.toggleUserBlock = catchAsync(async (req, res, next) => {
  const { reason } = req.body;
  
  const user = await User.findById(req.params.id);

  if (!user) {
    return next(new AppError('User not found', 404));
  }

  // Prevent blocking admin
  if (user.role === 'admin') {
    return next(new AppError('Cannot block admin user', 400));
  }

  user.isBlocked = !user.isBlocked;
  
  if (user.isBlocked) {
    user.blockedReason = reason;
    user.blockedAt = Date.now();
    user.blockedBy = req.user.id;
  } else {
    user.blockedReason = undefined;
    user.blockedAt = undefined;
    user.blockedBy = undefined;
  }

  await user.save();

  // Send notification email
  try {
    if (user.isBlocked) {
      await emailService.sendEmail({
        email: user.email,
        subject: 'Account Blocked',
        html: `
          <h1>Account Blocked</h1>
          <p>Dear ${user.name},</p>
          <p>Your account has been blocked by the administrator.</p>
          ${reason ? `<p><strong>Reason:</strong> ${reason}</p>` : ''}
          <p>If you believe this is a mistake, please contact support.</p>
          <br>
          <p>Best regards,</p>
          <p>K2Zen Adventure Team</p>
        `
      });
    } else {
      await emailService.sendEmail({
        email: user.email,
        subject: 'Account Unblocked',
        html: `
          <h1>Account Unblocked</h1>
          <p>Dear ${user.name},</p>
          <p>Good news! Your account has been unblocked.</p>
          <p>You can now log in and continue using our services.</p>
          <br>
          <p>Best regards,</p>
          <p>K2Zen Adventure Team</p>
        `
      });
    }
  } catch (error) {
    console.log('Email notification failed');
  }

  res.status(200).json({
    success: true,
    data: { isBlocked: user.isBlocked },
    message: `User ${user.isBlocked ? 'blocked' : 'unblocked'} successfully`
  });
});

// @desc    Activate/Deactivate user
// @route   PATCH /api/admin/users/:id/toggle-active
// @access  Private/Admin
exports.toggleUserActive = catchAsync(async (req, res, next) => {
  const user = await User.findById(req.params.id);

  if (!user) {
    return next(new AppError('User not found', 404));
  }

  user.isActive = !user.isActive;
  await user.save();

  res.status(200).json({
    success: true,
    data: { isActive: user.isActive },
    message: `User ${user.isActive ? 'activated' : 'deactivated'} successfully`
  });
});

// @desc    Delete user
// @route   DELETE /api/admin/users/:id
// @access  Private/Admin
exports.deleteUser = catchAsync(async (req, res, next) => {
  const user = await User.findById(req.params.id);

  if (!user) {
    return next(new AppError('User not found', 404));
  }

  // Prevent deleting admin
  if (user.role === 'admin') {
    return next(new AppError('Cannot delete admin user', 400));
  }

  // Check for active bookings
  const activeBookings = await Booking.findOne({
    user: user._id,
    bookingStatus: { $in: ['pending', 'confirmed', 'approved'] }
  });

  if (activeBookings) {
    return next(new AppError('Cannot delete user with active bookings', 400));
  }

  // Instead of deleting, we can anonymize or deactivate
  user.name = 'Deleted User';
  user.email = `deleted_${user._id}@deleted.com`;
  user.phone = undefined;
  user.isActive = false;
  user.isDeleted = true;
  user.deletedAt = Date.now();
  await user.save();

  res.status(200).json({
    success: true,
    message: 'User deleted successfully'
  });
});

// @desc    Get user's bookings
// @route   GET /api/admin/users/:id/bookings
// @access  Private/Admin
exports.getUserBookings = catchAsync(async (req, res, next) => {
  const { page = 1, limit = 10, status } = req.query;
  
  const user = await User.findById(req.params.id);

  if (!user) {
    return next(new AppError('User not found', 404));
  }

  const query = { user: user._id };
  if (status) query.bookingStatus = status;

  const bookings = await Booking.find(query)
    .populate('package', 'title price')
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

// @desc    Get user statistics
// @route   GET /api/admin/users/stats
// @access  Private/Admin
exports.getUserStats = catchAsync(async (req, res, next) => {
  const stats = await User.aggregate([
    {
      $facet: {
        overview: [
          {
            $group: {
              _id: null,
              totalUsers: { $sum: 1 },
              activeUsers: {
                $sum: { $cond: [{ $and: ['$isActive', { $not: '$isBlocked' }] }, 1, 0] }
              },
              blockedUsers: { $sum: { $cond: ['$isBlocked', 1, 0] } },
              newUsersToday: {
                $sum: {
                  $cond: [
                    { $gte: ['$createdAt', new Date(new Date().setHours(0, 0, 0, 0))] },
                    1,
                    0
                  ]
                }
              }
            }
          }
        ],
        byRole: [
          {
            $group: {
              _id: '$role',
              count: { $sum: 1 }
            }
          }
        ],
        byMonth: [
          {
            $group: {
              _id: {
                year: { $year: '$createdAt' },
                month: { $month: '$createdAt' }
              },
              count: { $sum: 1 }
            }
          },
          { $sort: { '_id.year': -1, '_id.month': -1 } },
          { $limit: 12 }
        ],
        topUsers: [
          {
            $lookup: {
              from: 'bookings',
              localField: '_id',
              foreignField: 'user',
              as: 'bookings'
            }
          },
          {
            $addFields: {
              bookingCount: { $size: '$bookings' },
              totalSpent: {
                $sum: {
                  $map: {
                    input: '$bookings',
                    as: 'booking',
                    in: { $cond: [{ $eq: ['$$booking.paymentStatus', 'paid'] }, '$$booking.finalAmount', 0] }
                  }
                }
              }
            }
          },
          {
            $match: { bookingCount: { $gt: 0 } }
          },
          {
            $sort: { totalSpent: -1 }
          },
          {
            $limit: 10
          },
          {
            $project: {
              name: 1,
              email: 1,
              bookingCount: 1,
              totalSpent: 1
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

// @desc    Export users to CSV
// @route   GET /api/admin/users/export
// @access  Private/Admin
exports.exportUsers = catchAsync(async (req, res, next) => {
  const { role, status, startDate, endDate } = req.query;

  const query = {};
  if (role && role !== 'all') query.role = role;
  if (status === 'active') {
    query.isActive = true;
    query.isBlocked = false;
  } else if (status === 'blocked') {
    query.isBlocked = true;
  }
  if (startDate || endDate) {
    query.createdAt = {};
    if (startDate) query.createdAt.$gte = new Date(startDate);
    if (endDate) query.createdAt.$lte = new Date(endDate);
  }

  const users = await User.find(query)
    .select('-password -resetPasswordToken -resetPasswordExpire')
    .sort('-createdAt');

  // Format for CSV
  const csvData = users.map(user => ({
    'User ID': user._id,
    'Name': user.name,
    'Email': user.email,
    'Phone': user.phone,
    'Role': user.role,
    'Status': user.isBlocked ? 'Blocked' : user.isActive ? 'Active' : 'Inactive',
    'Joined Date': user.createdAt?.toLocaleDateString(),
    'Last Login': user.lastLogin?.toLocaleDateString() || 'Never'
  }));

  res.status(200).json({
    success: true,
    data: csvData
  });
});