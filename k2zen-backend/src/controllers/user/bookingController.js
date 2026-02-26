const Booking = require('../../models/Booking');
const Package = require('../../models/Package');
const Hotel = require('../../models/Hotel');
const Car = require('../../models/Car');
const CustomPackage = require('../../models/CustomPackage');
const AppError = require('../../utils/AppError');
const catchAsync = require('../../utils/catchAsync');
const emailService = require('../../utils/emailService');

// @desc    Create new booking
// @route   POST /api/user/bookings
// @access  Private/User
exports.createBooking = catchAsync(async (req, res, next) => {
  const {
    bookingType,
    itemId,
    bookingDetails,
    contactInfo,
    specialRequests,
    paymentMethod
  } = req.body;

  // Validate required fields
  if (!bookingType || !itemId || !bookingDetails) {
    return next(new AppError('Please provide all required fields', 400));
  }

  // Validate booking type
  if (!['package', 'hotel', 'car'].includes(bookingType)) {
    return next(new AppError('Invalid booking type. Must be package, hotel, or car', 400));
  }

  // Get item details based on type with better error handling
  let item;
  let price = 0;
  let title = '';
  let itemName = '';

  try {
    switch (bookingType) {
      case 'package':
        item = await Package.findById(itemId);
        if (!item) {
          return next(new AppError(`Package not found with ID: ${itemId}`, 404));
        }
        price = item.price;
        title = item.title;
        itemName = 'Package';
        break;

      case 'hotel':
        item = await Hotel.findById(itemId);
        if (!item) {
          return next(new AppError(`Hotel not found with ID: ${itemId}`, 404));
        }
        // Validate room type if provided
        if (bookingDetails.roomType) {
          const room = item.rooms.find(r => r.type === bookingDetails.roomType);
          if (!room) {
            return next(new AppError(`Room type ${bookingDetails.roomType} not found in this hotel`, 400));
          }
          price = room.pricePerNight * (bookingDetails.numberOfNights || 1);
        } else {
          // Default to first room if no room type specified
          const defaultRoom = item.rooms[0];
          if (!defaultRoom) {
            return next(new AppError('No rooms available in this hotel', 400));
          }
          price = defaultRoom.pricePerNight * (bookingDetails.numberOfNights || 1);
        }
        title = item.name;
        itemName = 'Hotel';
        break;

      case 'car':
        item = await Car.findById(itemId);
        if (!item) {
          return next(new AppError(`Car not found with ID: ${itemId}`, 404));
        }
        price = item.pricePerDay * (bookingDetails.numberOfDays || 1);
        title = `${item.make} ${item.model}`;
        itemName = 'Car';
        break;

      default:
        return next(new AppError('Invalid booking type', 400));
    }
  } catch (error) {
    // Handle invalid ObjectId format
    if (error.name === 'CastError') {
      return next(new AppError(`Invalid ${bookingType} ID format: ${itemId}`, 400));
    }
    throw error;
  }

  // Check availability
  const isAvailable = await checkAvailability(bookingType, itemId, bookingDetails);
  if (!isAvailable) {
    return next(new AppError(`${itemName} is not available for the selected dates`, 400));
  }

  // Calculate total amount
  const totalAmount = price * (bookingDetails.numberOfPeople || 1);
  const taxAmount = totalAmount * 0.05; // 5% tax
  const finalAmount = totalAmount + taxAmount;

  // Prepare contact info with defaults from user
  const bookingContactInfo = {
    fullName: contactInfo?.fullName || req.user.name,
    email: contactInfo?.email || req.user.email,
    phone: contactInfo?.phone || req.user.phone,
    address: contactInfo?.address || req.user.address || '',
    emergencyContact: contactInfo?.emergencyContact || ''
  };

  // Create booking
  const bookingData = {
    user: req.user.id,
    bookingType,
    [bookingType]: itemId,
    bookingDetails,
    contactInfo: bookingContactInfo,
    specialRequests: specialRequests || '',
    totalAmount,
    taxAmount,
    finalAmount,
    paymentMethod: paymentMethod || 'pending',
    paymentStatus: 'unpaid',
    bookingStatus: 'pending'
  };

  const booking = await Booking.create(bookingData);

  // Send confirmation email
  try {
    await emailService.sendBookingConfirmation(booking, req.user);
  } catch (error) {
    console.log('Email failed but booking created:', error.message);
  }

  res.status(201).json({
    success: true,
    data: {
      _id: booking._id,
      bookingId: booking.bookingId,
      bookingType: booking.bookingType,
      itemName: title,
      totalAmount: booking.totalAmount,
      finalAmount: booking.finalAmount,
      bookingStatus: booking.bookingStatus,
      paymentStatus: booking.paymentStatus,
      bookingDetails: booking.bookingDetails,
      createdAt: booking.createdAt
    },
    message: `${itemName} booking created successfully. Please complete payment.`
  });
});

// Helper function to check availability
const checkAvailability = async (type, itemId, details) => {
  try {
    const { startDate, endDate, roomType, numberOfRooms = 1 } = details;

    switch (type) {
      case 'package': {
        const package_item = await Package.findById(itemId);
        if (!package_item) return false;
        
        // Check if dates are within available dates
        const dateAvailable = package_item.availableDates?.some(date => 
          new Date(date.startDate) <= new Date(startDate) &&
          new Date(date.endDate) >= new Date(endDate) &&
          date.seatsAvailable >= (details.numberOfPeople || 1)
        );
        
        return dateAvailable || true; // Default to true if no availability set
      }

      case 'hotel': {
        const hotel = await Hotel.findById(itemId);
        if (!hotel) return false;

        // Find the room type
        const room = hotel.rooms.find(r => r.type === roomType);
        if (!room) return false;

        // Check if enough rooms available
        if (room.availableRooms < (numberOfRooms || 1)) {
          return false;
        }

        // Check existing bookings for these dates
        const conflictingBookings = await Booking.countDocuments({
          hotel: itemId,
          roomType,
          bookingStatus: { $in: ['confirmed', 'approved'] },
          $or: [
            {
              'bookingDetails.startDate': { $lte: new Date(endDate) },
              'bookingDetails.endDate': { $gte: new Date(startDate) }
            }
          ]
        });

        return (room.totalRooms - conflictingBookings) >= (numberOfRooms || 1);
      }

      case 'car': {
        const car = await Car.findById(itemId);
        if (!car) return false;
        
        if (!car.availability) return false;

        // Check unavailable dates
        const isUnavailable = car.unavailableDates?.some(date => 
          new Date(date.startDate) <= new Date(endDate) &&
          new Date(date.endDate) >= new Date(startDate)
        );

        if (isUnavailable) return false;

        // Check existing bookings
        const conflictingBookings = await Booking.countDocuments({
          car: itemId,
          bookingStatus: { $in: ['confirmed', 'approved'] },
          $or: [
            {
              'bookingDetails.startDate': { $lte: new Date(endDate) },
              'bookingDetails.endDate': { $gte: new Date(startDate) }
            }
          ]
        });

        return conflictingBookings === 0;
      }

      default:
        return false;
    }
  } catch (error) {
    console.log('Error checking availability:', error);
    return false;
  }
};

// @desc    Get user's bookings
// @route   GET /api/user/bookings
// @access  Private/User
exports.getMyBookings = catchAsync(async (req, res, next) => {
  const { page = 1, limit = 10, status, type } = req.query;
  const skip = (page - 1) * limit;

  const query = { user: req.user.id };
  if (status) query.bookingStatus = status;
  if (type) query.bookingType = type;

  const bookings = await Booking.find(query)
    .populate('package', 'title images price')
    .populate('hotel', 'name images location')
    .populate('car', 'make model images')
    .populate('customPackage', 'destination activities')
    .sort('-createdAt')
    .skip(skip)
    .limit(parseInt(limit));

  const total = await Booking.countDocuments(query);

  // Get statistics
  const stats = await Booking.aggregate([
    { $match: { user: req.user.id } },
    {
      $group: {
        _id: '$bookingStatus',
        count: { $sum: 1 },
        totalSpent: { $sum: '$finalAmount' }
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

// @desc    Get single booking
// @route   GET /api/user/bookings/:id
// @access  Private/User
exports.getBooking = catchAsync(async (req, res, next) => {
  const booking = await Booking.findOne({
    _id: req.params.id,
    user: req.user.id
  })
    .populate('package')
    .populate('hotel')
    .populate('car')
    .populate('customPackage');

  if (!booking) {
    return next(new AppError('Booking not found', 404));
  }

  res.status(200).json({
    success: true,
    data: booking
  });
});

// @desc    Cancel booking
// @route   PATCH /api/user/bookings/:id/cancel
// @access  Private/User
exports.cancelBooking = catchAsync(async (req, res, next) => {
  const { reason } = req.body;

  const booking = await Booking.findOne({
    _id: req.params.id,
    user: req.user.id
  });

  if (!booking) {
    return next(new AppError('Booking not found', 404));
  }

  // Check if booking can be cancelled
  const cancellableStatuses = ['pending', 'confirmed'];
  if (!cancellableStatuses.includes(booking.bookingStatus)) {
    return next(new AppError(`Cannot cancel booking with status: ${booking.bookingStatus}`, 400));
  }

  // Check cancellation policy (48 hours before start)
  const startDate = new Date(booking.bookingDetails.startDate);
  const now = new Date();
  const hoursUntilStart = (startDate - now) / (1000 * 60 * 60);

  let refundAmount = 0;
  let refundPercentage = 0;

  if (hoursUntilStart > 48) {
    refundAmount = booking.finalAmount; // Full refund
    refundPercentage = 100;
  } else if (hoursUntilStart > 24) {
    refundAmount = booking.finalAmount * 0.5; // 50% refund
    refundPercentage = 50;
  } else {
    refundAmount = 0; // No refund
    refundPercentage = 0;
  }

  booking.bookingStatus = 'cancelled';
  booking.cancellationReason = reason || 'Cancelled by user';
  booking.cancellationDate = Date.now();
  booking.cancellationBy = req.user.id;
  booking.refundAmount = refundAmount;

  await booking.save();

  res.status(200).json({
    success: true,
    data: {
      bookingId: booking.bookingId,
      bookingStatus: booking.bookingStatus,
      refundAmount,
      refundPercentage,
      cancellationDate: booking.cancellationDate
    },
    message: `Booking cancelled successfully. Refund amount: PKR ${refundAmount} (${refundPercentage}%)`
  });
});

// @desc    Make payment
// @route   POST /api/user/bookings/:id/payment
// @access  Private/User
exports.makePayment = catchAsync(async (req, res, next) => {
  const { paymentMethod, transactionId } = req.body;

  if (!paymentMethod || !transactionId) {
    return next(new AppError('Please provide payment method and transaction ID', 400));
  }

  const booking = await Booking.findOne({
    _id: req.params.id,
    user: req.user.id
  });

  if (!booking) {
    return next(new AppError('Booking not found', 404));
  }

  if (booking.paymentStatus === 'paid') {
    return next(new AppError('Booking already paid', 400));
  }

  if (booking.bookingStatus === 'cancelled') {
    return next(new AppError('Cannot pay for cancelled booking', 400));
  }

  booking.paymentStatus = 'paid';
  booking.paymentDetails = {
    transactionId,
    paymentMethod,
    paymentDate: Date.now()
  };
  booking.bookingStatus = 'confirmed';

  await booking.save();

  // Send payment confirmation email
  try {
    await emailService.sendEmail({
      email: req.user.email,
      subject: 'Payment Confirmed - K2Zen Adventure',
      html: `
        <h1>Payment Successful!</h1>
        <p>Dear ${req.user.name},</p>
        <p>Your payment of PKR ${booking.finalAmount} has been confirmed.</p>
        <p><strong>Booking ID:</strong> ${booking.bookingId}</p>
        <p>Thank you for choosing K2Zen Adventure!</p>
      `
    });
  } catch (error) {
    console.log('Email failed:', error.message);
  }

  res.status(200).json({
    success: true,
    data: {
      bookingId: booking.bookingId,
      paymentStatus: booking.paymentStatus,
      bookingStatus: booking.bookingStatus,
      finalAmount: booking.finalAmount
    },
    message: 'Payment successful. Booking confirmed!'
  });
});