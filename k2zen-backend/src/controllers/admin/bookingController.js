const Booking = require('../../models/Booking');
const Package = require('../../models/Package');
const Hotel = require('../../models/Hotel');
const Car = require('../../models/Car');
const User = require('../../models/User');
const AppError = require('../../utils/AppError');
const catchAsync = require('../../utils/catchAsync');
const emailService = require('../../utils/emailService');
const { BOOKING_STATUS, PAYMENT_STATUS } = require('../../constants/status');

// @desc    Get all bookings
// @route   GET /api/admin/bookings
// @access  Private/Admin
exports.getAllBookings = catchAsync(async (req, res, next) => {
  const {
    page = 1,
    limit = 10,
    status,
    paymentStatus,
    type,
    startDate,
    endDate,
    search,
    sortBy = '-createdAt'
  } = req.query;

  const skip = (page - 1) * limit;
  const query = {};

  // Filters
  if (status) query.bookingStatus = status;
  if (paymentStatus) query.paymentStatus = paymentStatus;
  if (type) query.bookingType = type;
  
  // Date range
  if (startDate || endDate) {
    query.createdAt = {};
    if (startDate) query.createdAt.$gte = new Date(startDate);
    if (endDate) query.createdAt.$lte = new Date(endDate);
  }

  // Search
  if (search) {
    const users = await User.find({
      $or: [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } }
      ]
    }).select('_id');
    
    const userIds = users.map(u => u._id);

    query.$or = [
      { bookingId: { $regex: search, $options: 'i' } },
      { user: { $in: userIds } },
      { 'contactInfo.fullName': { $regex: search, $options: 'i' } },
      { 'contactInfo.email': { $regex: search, $options: 'i' } },
      { 'contactInfo.phone': { $regex: search, $options: 'i' } }
    ];
  }

  const bookings = await Booking.find(query)
    .populate('user', 'name email phone')
    .populate({
      path: 'package',
      select: 'title price duration'
    })
    .populate({
      path: 'customPackage',
      select: 'destination activities status'
    })
    .populate({
      path: 'hotel',
      select: 'name location starRating'
    })
    .populate({
      path: 'car',
      select: 'model make registrationNumber'
    })
    .populate('cancellationBy', 'name email')
    .sort(sortBy)
    .skip(skip)
    .limit(parseInt(limit));

  const total = await Booking.countDocuments(query);

  // Get summary statistics
  const summary = await Booking.aggregate([
    {
      $match: query
    },
    {
      $group: {
        _id: null,
        totalAmount: { $sum: '$totalAmount' },
        finalAmount: { $sum: '$finalAmount' },
        avgAmount: { $avg: '$finalAmount' },
        paidAmount: {
          $sum: {
            $cond: [{ $eq: ['$paymentStatus', 'paid'] }, '$finalAmount', 0]
          }
        },
        pendingAmount: {
          $sum: {
            $cond: [{ $eq: ['$paymentStatus', 'unpaid'] }, '$finalAmount', 0]
          }
        }
      }
    }
  ]);

  res.status(200).json({
    success: true,
    data: bookings,
    summary: summary[0] || {},
    pagination: {
      page: parseInt(page),
      limit: parseInt(limit),
      total,
      pages: Math.ceil(total / limit)
    }
  });
});

// @desc    Get single booking
// @route   GET /api/admin/bookings/:id
// @access  Private/Admin
exports.getBooking = catchAsync(async (req, res, next) => {
  const booking = await Booking.findById(req.params.id)
    .populate('user', 'name email phone address')
    .populate('package')
    .populate('customPackage')
    .populate('hotel')
    .populate('car')
    .populate('cancellationBy', 'name email')
    .populate('review');

  if (!booking) {
    return next(new AppError('Booking not found', 404));
  }

  // Get user's booking history
  const userBookings = await Booking.find({ 
    user: booking.user._id,
    _id: { $ne: booking._id }
  })
    .limit(5)
    .sort('-createdAt');

  res.status(200).json({
    success: true,
    data: {
      booking,
      userHistory: userBookings
    }
  });
});

// @desc    Update booking status
// @route   PATCH /api/admin/bookings/:id/status
// @access  Private/Admin
exports.updateBookingStatus = catchAsync(async (req, res, next) => {
  const { status, reason } = req.body;
  
  const booking = await Booking.findById(req.params.id)
    .populate('user')
    .populate('package')
    .populate('hotel')
    .populate('car');

  if (!booking) {
    return next(new AppError('Booking not found', 404));
  }

  // Define valid status transitions
  const validTransitions = {
    pending: ['confirmed', 'rejected', 'cancelled'],
    confirmed: ['approved', 'cancelled', 'completed'],
    approved: ['cancelled', 'completed', 'refunded'],
    rejected: ['pending'],
    cancelled: ['pending', 'refunded'],
    completed: [],
    refunded: []
  };

  if (!validTransitions[booking.bookingStatus]?.includes(status)) {
    return next(new AppError(`Cannot transition from ${booking.bookingStatus} to ${status}`, 400));
  }

  // Update status
  booking.bookingStatus = status;
  
  if (status === 'cancelled' || status === 'rejected') {
    booking.cancellationReason = reason;
    booking.cancellationDate = Date.now();
    booking.cancellationBy = req.user.id;
  }

  await booking.save();

  // Update inventory based on status change
  if (status === 'cancelled' || status === 'rejected') {
    // Update package availability
    if (booking.bookingType === 'package' && booking.package) {
      const pkg = await Package.findById(booking.package._id);
      if (pkg && pkg.availableDates) {
        // Logic to update available seats
        console.log('Update package availability');
      }
    }

    // Update hotel room availability
    if (booking.bookingType === 'hotel' && booking.hotel) {
      const hotel = await Hotel.findById(booking.hotel._id);
      if (hotel && hotel.rooms) {
        // Logic to update room availability
        console.log('Update hotel room availability');
      }
    }

    // Update car availability
    if (booking.bookingType === 'car' && booking.car) {
      const car = await Car.findById(booking.car._id);
      if (car) {
        car.availability = true;
        await car.save();
      }
    }
  }

  // Send email notification
  try {
    const statusMessages = {
      confirmed: 'Your booking has been confirmed!',
      approved: 'Your booking has been approved!',
      rejected: 'Your booking has been rejected',
      cancelled: 'Your booking has been cancelled',
      completed: 'Your booking is completed',
      refunded: 'Your booking has been refunded'
    };

    await emailService.sendEmail({
      email: booking.user.email,
      subject: `Booking ${status.toUpperCase()} - ${booking.bookingId}`,
      html: `
        <h1>Booking Status Update</h1>
        <p>Dear ${booking.user.name},</p>
        <p>${statusMessages[status] || `Your booking status has been updated to ${status}`}</p>
        <p><strong>Booking ID:</strong> ${booking.bookingId}</p>
        ${reason ? `<p><strong>Reason:</strong> ${reason}</p>` : ''}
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
    data: booking,
    message: `Booking ${status} successfully`
  });
});

// @desc    Update payment status
// @route   PATCH /api/admin/bookings/:id/payment
// @access  Private/Admin
exports.updatePaymentStatus = catchAsync(async (req, res, next) => {
  const { paymentStatus, transactionId, paymentMethod, notes } = req.body;
  
  const booking = await Booking.findById(req.params.id)
    .populate('user');

  if (!booking) {
    return next(new AppError('Booking not found', 404));
  }

  // Validate transition
  const validPaymentTransitions = {
    unpaid: ['paid', 'partially_paid', 'failed'],
    partially_paid: ['paid', 'refunded', 'failed'],
    paid: ['refunded'],
    failed: ['unpaid', 'paid'],
    refunded: []
  };

  if (!validPaymentTransitions[booking.paymentStatus]?.includes(paymentStatus)) {
    return next(new AppError(`Cannot transition from ${booking.paymentStatus} to ${paymentStatus}`, 400));
  }

  booking.paymentStatus = paymentStatus;
  booking.paymentDetails = {
    ...booking.paymentDetails,
    transactionId,
    paymentMethod,
    paymentDate: Date.now(),
    notes
  };

  await booking.save();

  // Send payment confirmation email
  if (paymentStatus === 'paid') {
    try {
      await emailService.sendEmail({
        email: booking.user.email,
        subject: `Payment Confirmed - ${booking.bookingId}`,
        html: `
          <h1>Payment Confirmed!</h1>
          <p>Dear ${booking.user.name},</p>
          <p>Your payment has been successfully processed.</p>
          <p><strong>Booking ID:</strong> ${booking.bookingId}</p>
          <p><strong>Amount:</strong> PKR ${booking.finalAmount}</p>
          <p><strong>Transaction ID:</strong> ${transactionId}</p>
          <br>
          <p>Thank you for choosing K2Zen Adventure!</p>
        `
      });
    } catch (error) {
      console.log('Email notification failed');
    }
  }

  res.status(200).json({
    success: true,
    data: booking,
    message: `Payment status updated to ${paymentStatus}`
  });
});

// @desc    Get package bookings
// @route   GET /api/admin/bookings/package
// @access  Private/Admin
exports.getPackageBookings = catchAsync(async (req, res, next) => {
  const { page = 1, limit = 10, status, packageId } = req.query;
  
  const query = { bookingType: 'package' };
  if (status) query.bookingStatus = status;
  if (packageId) query.package = packageId;

  const bookings = await Booking.find(query)
    .populate('user', 'name email')
    .populate('package', 'title price')
    .sort('-createdAt')
    .skip((page - 1) * limit)
    .limit(parseInt(limit));

  const total = await Booking.countDocuments(query);

  // Get package statistics
  const stats = await Booking.aggregate([
    { $match: { bookingType: 'package' } },
    {
      $group: {
        _id: '$bookingStatus',
        count: { $sum: 1 },
        totalRevenue: { $sum: '$finalAmount' }
      }
    }
  ]);

  res.status(200).json({
    success: true,
    data: bookings,
    stats,
    pagination: {
      page: parseInt(page),
      limit: parseInt(limit),
      total,
      pages: Math.ceil(total / limit)
    }
  });
});

// @desc    Get custom package bookings
// @route   GET /api/admin/bookings/custom-package
// @access  Private/Admin
exports.getCustomPackageBookings = catchAsync(async (req, res, next) => {
  const { page = 1, limit = 10, status } = req.query;
  
  const query = { bookingType: 'custom_package' };
  if (status) query.bookingStatus = status;

  const bookings = await Booking.find(query)
    .populate('user', 'name email')
    .populate({
      path: 'customPackage',
      select: 'destination activities status finalPrice',
      populate: { path: 'user', select: 'name' }
    })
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

// @desc    Get hotel bookings
// @route   GET /api/admin/bookings/hotel
// @access  Private/Admin
exports.getHotelBookings = catchAsync(async (req, res, next) => {
  const { page = 1, limit = 10, status, hotelId } = req.query;
  
  const query = { bookingType: 'hotel' };
  if (status) query.bookingStatus = status;
  if (hotelId) query.hotel = hotelId;

  const bookings = await Booking.find(query)
    .populate('user', 'name email')
    .populate('hotel', 'name location starRating')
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

// @desc    Get car bookings
// @route   GET /api/admin/bookings/car
// @access  Private/Admin
exports.getCarBookings = catchAsync(async (req, res, next) => {
  const { page = 1, limit = 10, status, carId } = req.query;
  
  const query = { bookingType: 'car' };
  if (status) query.bookingStatus = status;
  if (carId) query.car = carId;

  const bookings = await Booking.find(query)
    .populate('user', 'name email')
    .populate('car', 'model make registrationNumber')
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

// @desc    Get booking statistics
// @route   GET /api/admin/bookings/stats
// @access  Private/Admin
exports.getBookingStats = catchAsync(async (req, res, next) => {
  const { startDate, endDate, period = 'month' } = req.query;
  
  const dateFilter = {};
  if (startDate || endDate) {
    dateFilter.createdAt = {};
    if (startDate) dateFilter.createdAt.$gte = new Date(startDate);
    if (endDate) dateFilter.createdAt.$lte = new Date(endDate);
  }

  const stats = await Booking.aggregate([
    { $match: dateFilter },
    {
      $facet: {
        overview: [
          {
            $group: {
              _id: null,
              totalBookings: { $sum: 1 },
              totalRevenue: { $sum: '$finalAmount' },
              avgBookingValue: { $avg: '$finalAmount' },
              confirmedBookings: {
                $sum: { $cond: [{ $eq: ['$bookingStatus', 'confirmed'] }, 1, 0] }
              },
              completedBookings: {
                $sum: { $cond: [{ $eq: ['$bookingStatus', 'completed'] }, 1, 0] }
              },
              cancelledBookings: {
                $sum: { $cond: [{ $eq: ['$bookingStatus', 'cancelled'] }, 1, 0] }
              },
              paidAmount: {
                $sum: {
                  $cond: [{ $eq: ['$paymentStatus', 'paid'] }, '$finalAmount', 0]
                }
              },
              unpaidAmount: {
                $sum: {
                  $cond: [{ $eq: ['$paymentStatus', 'unpaid'] }, '$finalAmount', 0]
                }
              }
            }
          }
        ],
        byStatus: [
          {
            $group: {
              _id: '$bookingStatus',
              count: { $sum: 1 },
              revenue: { $sum: '$finalAmount' }
            }
          }
        ],
        byPaymentStatus: [
          {
            $group: {
              _id: '$paymentStatus',
              count: { $sum: 1 },
              amount: { $sum: '$finalAmount' }
            }
          }
        ],
        byType: [
          {
            $group: {
              _id: '$bookingType',
              count: { $sum: 1 },
              total: { $sum: '$finalAmount' }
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
              bookings: { $sum: 1 },
              revenue: { $sum: '$finalAmount' }
            }
          },
          { $sort: { '_id.year': -1, '_id.month': -1 } },
          { $limit: 12 }
        ],
        popularPackages: [
          {
            $match: { bookingType: 'package', package: { $ne: null } }
          },
          {
            $group: {
              _id: '$package',
              bookings: { $sum: 1 },
              revenue: { $sum: '$finalAmount' }
            }
          },
          {
            $lookup: {
              from: 'packages',
              localField: '_id',
              foreignField: '_id',
              as: 'packageInfo'
            }
          },
          { $unwind: '$packageInfo' },
          {
            $project: {
              _id: 1,
              bookings: 1,
              revenue: 1,
              'packageInfo.title': 1
            }
          },
          { $sort: { bookings: -1 } },
          { $limit: 5 }
        ],
        popularHotels: [
          {
            $match: { bookingType: 'hotel', hotel: { $ne: null } }
          },
          {
            $group: {
              _id: '$hotel',
              bookings: { $sum: 1 },
              revenue: { $sum: '$finalAmount' }
            }
          },
          {
            $lookup: {
              from: 'hotels',
              localField: '_id',
              foreignField: '_id',
              as: 'hotelInfo'
            }
          },
          { $unwind: '$hotelInfo' },
          {
            $project: {
              _id: 1,
              bookings: 1,
              revenue: 1,
              'hotelInfo.name': 1
            }
          },
          { $sort: { bookings: -1 } },
          { $limit: 5 }
        ],
        popularCars: [
          {
            $match: { bookingType: 'car', car: { $ne: null } }
          },
          {
            $group: {
              _id: '$car',
              bookings: { $sum: 1 },
              revenue: { $sum: '$finalAmount' }
            }
          },
          {
            $lookup: {
              from: 'cars',
              localField: '_id',
              foreignField: '_id',
              as: 'carInfo'
            }
          },
          { $unwind: '$carInfo' },
          {
            $project: {
              _id: 1,
              bookings: 1,
              revenue: 1,
              'carInfo.model': 1,
              'carInfo.make': 1
            }
          },
          { $sort: { bookings: -1 } },
          { $limit: 5 }
        ]
      }
    }
  ]);

  // Calculate conversion rates
  const overview = stats[0].overview[0] || {};
  const conversionRate = overview.totalBookings 
    ? ((overview.completedBookings / overview.totalBookings) * 100).toFixed(2)
    : 0;

  res.status(200).json({
    success: true,
    data: {
      ...stats[0],
      conversionRate,
      overview: {
        ...overview,
        conversionRate
      }
    }
  });
});

// @desc    Export bookings to CSV
// @route   GET /api/admin/bookings/export
// @access  Private/Admin
exports.exportBookings = catchAsync(async (req, res, next) => {
  const { startDate, endDate, status, type } = req.query;

  const query = {};
  if (status) query.bookingStatus = status;
  if (type) query.bookingType = type;
  if (startDate || endDate) {
    query.createdAt = {};
    if (startDate) query.createdAt.$gte = new Date(startDate);
    if (endDate) query.createdAt.$lte = new Date(endDate);
  }

  const bookings = await Booking.find(query)
    .populate('user', 'name email phone')
    .populate('package', 'title')
    .populate('hotel', 'name')
    .populate('car', 'model make')
    .sort('-createdAt');

  // Format for CSV
  const csvData = bookings.map(booking => ({
    'Booking ID': booking.bookingId,
    'User Name': booking.user?.name,
    'User Email': booking.user?.email,
    'User Phone': booking.user?.phone,
    'Booking Type': booking.bookingType,
    'Item': booking.package?.title || booking.hotel?.name || `${booking.car?.make} ${booking.car?.model}`,
    'Start Date': booking.bookingDetails?.startDate?.toLocaleDateString(),
    'End Date': booking.bookingDetails?.endDate?.toLocaleDateString(),
    'Total Amount': booking.totalAmount,
    'Final Amount': booking.finalAmount,
    'Booking Status': booking.bookingStatus,
    'Payment Status': booking.paymentStatus,
    'Created At': booking.createdAt?.toLocaleDateString()
  }));

  res.status(200).json({
    success: true,
    data: csvData
  });
});