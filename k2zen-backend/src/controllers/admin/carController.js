const Car = require('../../models/Car');
const User = require('../../models/User');
const Booking = require('../../models/Booking');
const AppError = require('../../utils/AppError');
const catchAsync = require('../../utils/catchAsync');
const { uploadToCloudinary, deleteFromCloudinary } = require('../../config/cloudinary');
const emailService = require('../../utils/emailService');

// @desc    Get all cars with filters
// @route   GET /api/admin/cars
// @access  Private/Admin
exports.getAllCars = catchAsync(async (req, res, next) => {
  const {
    page = 1,
    limit = 10,
    search,
    status,
    verified,
    category,
    minPrice,
    maxPrice,
    transmission,
    fuelType,
    sortBy = '-createdAt'
  } = req.query;
  
  const skip = (page - 1) * limit;
  const query = {};

  // Search
  if (search) {
    query.$or = [
      { model: { $regex: search, $options: 'i' } },
      { make: { $regex: search, $options: 'i' } },
      { registrationNumber: { $regex: search, $options: 'i' } },
      { 'location.city': { $regex: search, $options: 'i' } }
    ];
  }

  // Filters
  if (status !== undefined) query.isActive = status === 'active';
  if (verified !== undefined) query.verified = verified === 'true';
  if (category) query.category = category;
  if (transmission) query.transmission = transmission;
  if (fuelType) query.fuelType = fuelType;
  
  // Price range
  if (minPrice || maxPrice) {
    query.pricePerDay = {};
    if (minPrice) query.pricePerDay.$gte = Number(minPrice);
    if (maxPrice) query.pricePerDay.$lte = Number(maxPrice);
  }

  const cars = await Car.find(query)
    .populate('partner', 'name email phone partnerDetails')
    .populate('createdBy', 'name email')
    .populate('updatedBy', 'name email')
    .sort(sortBy)
    .skip(skip)
    .limit(parseInt(limit));

  const total = await Car.countDocuments(query);

  // Get statistics
  const stats = await Car.aggregate([
    {
      $match: query
    },
    {
      $group: {
        _id: null,
        totalCars: { $sum: 1 },
        verifiedCars: { $sum: { $cond: ['$verified', 1, 0] } },
        availableCars: { $sum: { $cond: ['$availability', 1, 0] } },
        avgPrice: { $avg: '$pricePerDay' },
        totalBookings: { $sum: '$bookingCount' }
      }
    }
  ]);

  // Get unique categories
  const categories = await Car.distinct('category');

  res.status(200).json({
    success: true,
    data: cars,
    stats: stats[0] || {},
    filters: {
      categories,
      transmissions: ['manual', 'automatic'],
      fuelTypes: ['petrol', 'diesel', 'electric', 'hybrid']
    },
    pagination: {
      page: parseInt(page),
      limit: parseInt(limit),
      total,
      pages: Math.ceil(total / limit)
    }
  });
});

// @desc    Get single car
// @route   GET /api/admin/cars/:id
// @access  Private/Admin
exports.getCar = catchAsync(async (req, res, next) => {
  const car = await Car.findById(req.params.id)
    .populate('partner', 'name email phone partnerDetails')
    .populate('createdBy', 'name email')
    .populate('updatedBy', 'name email');

  if (!car) {
    return next(new AppError('Car not found', 404));
  }

  // Get recent bookings
  const recentBookings = await Booking.find({
    car: car._id,
    bookingType: 'car'
  })
    .populate('user', 'name email')
    .sort('-createdAt')
    .limit(10);

  // Get booking statistics
  const bookingStats = await Booking.aggregate([
    {
      $match: {
        car: car._id,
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

  // Calculate availability
  const today = new Date();
  const upcomingBookings = await Booking.countDocuments({
    car: car._id,
    bookingType: 'car',
    bookingStatus: { $in: ['confirmed', 'approved'] },
    'bookingDetails.startDate': { $gte: today }
  });

  res.status(200).json({
    success: true,
    data: {
      car,
      recentBookings,
      bookingStats,
      upcomingBookings,
      isAvailable: car.availability
    }
  });
});

// @desc    Create new car
// @route   POST /api/admin/cars
// @access  Private/Admin
exports.createCar = catchAsync(async (req, res, next) => {
  const carData = {
    ...req.body,
    createdBy: req.user.id
  };

  // If partner is not provided, use the current user if they're a car partner
  if (!carData.partner && req.user.role === 'car_partner') {
    carData.partner = req.user.id;
  }

  const car = await Car.create(carData);

  // Update partner's verified status if applicable
  if (car.partner) {
    await User.findByIdAndUpdate(car.partner, {
      'partnerDetails.verified': true
    });
  }

  res.status(201).json({
    success: true,
    data: car,
    message: 'Car created successfully'
  });
});

// @desc    Update car
// @route   PUT /api/admin/cars/:id
// @access  Private/Admin
exports.updateCar = catchAsync(async (req, res, next) => {
  const car = await Car.findById(req.params.id);

  if (!car) {
    return next(new AppError('Car not found', 404));
  }

  req.body.updatedBy = req.user.id;

  const updatedCar = await Car.findByIdAndUpdate(
    req.params.id,
    req.body,
    {
      new: true,
      runValidators: true
    }
  );

  res.status(200).json({
    success: true,
    data: updatedCar,
    message: 'Car updated successfully'
  });
});

// @desc    Delete car
// @route   DELETE /api/admin/cars/:id
// @access  Private/Admin
exports.deleteCar = catchAsync(async (req, res, next) => {
  const car = await Car.findById(req.params.id);

  if (!car) {
    return next(new AppError('Car not found', 404));
  }

  // Check for active bookings
  const activeBookings = await Booking.findOne({
    car: car._id,
    bookingStatus: { $in: ['pending', 'confirmed', 'approved'] }
  });

  if (activeBookings) {
    return next(new AppError('Cannot delete car with active bookings', 400));
  }

  // Delete images from cloudinary
  if (car.images && car.images.length > 0) {
    for (const image of car.images) {
      if (image.publicId) {
        await deleteFromCloudinary(image.publicId).catch(console.error);
      }
    }
  }

  await car.deleteOne();

  res.status(200).json({
    success: true,
    message: 'Car deleted successfully'
  });
});

// @desc    Upload car images
// @route   POST /api/admin/cars/:id/images
// @access  Private/Admin
exports.uploadImages = catchAsync(async (req, res, next) => {
  const car = await Car.findById(req.params.id);

  if (!car) {
    return next(new AppError('Car not found', 404));
  }

  const uploadedImages = [];

  // Handle featured image
  if (req.files && req.files.featuredImage) {
    const file = req.files.featuredImage[0];
    const result = await uploadToCloudinary(file.path, 'cars/featured');
    car.featuredImage = {
      url: result.url,
      publicId: result.publicId
    };
    uploadedImages.push({ type: 'featured', ...result });
  }

  // Handle gallery images
  if (req.files && req.files.galleryImages) {
    const galleryImages = [];
    for (const file of req.files.galleryImages) {
      const result = await uploadToCloudinary(file.path, 'cars/gallery');
      galleryImages.push({
        url: result.url,
        publicId: result.publicId
      });
      uploadedImages.push({ type: 'gallery', ...result });
    }
    car.images = [...(car.images || []), ...galleryImages];
  }

  await car.save();

  res.status(200).json({
    success: true,
    data: {
      featuredImage: car.featuredImage,
      images: car.images
    },
    uploaded: uploadedImages,
    message: 'Images uploaded successfully'
  });
});

// @desc    Delete car image
// @route   DELETE /api/admin/cars/:id/images/:imageId
// @access  Private/Admin
exports.deleteImage = catchAsync(async (req, res, next) => {
  const car = await Car.findById(req.params.id);

  if (!car) {
    return next(new AppError('Car not found', 404));
  }

  const imageId = req.params.imageId;
  
  // Find and remove image
  const imageIndex = car.images.findIndex(img => img._id.toString() === imageId);
  
  if (imageIndex === -1) {
    return next(new AppError('Image not found', 404));
  }

  const image = car.images[imageIndex];
  
  // Delete from cloudinary
  if (image.publicId) {
    await deleteFromCloudinary(image.publicId);
  }

  car.images.splice(imageIndex, 1);
  await car.save();

  res.status(200).json({
    success: true,
    message: 'Image deleted successfully'
  });
});

// @desc    Update car availability
// @route   PATCH /api/admin/cars/:id/availability
// @access  Private/Admin
exports.updateAvailability = catchAsync(async (req, res, next) => {
  const { availability, unavailableDates } = req.body;
  
  const car = await Car.findById(req.params.id);

  if (!car) {
    return next(new AppError('Car not found', 404));
  }

  // Check for active bookings if disabling availability
  if (availability === false) {
    const activeBookings = await Booking.findOne({
      car: car._id,
      bookingStatus: { $in: ['confirmed', 'approved'] },
      'bookingDetails.endDate': { $gte: new Date() }
    });

    if (activeBookings) {
      return next(new AppError('Cannot disable car with active bookings', 400));
    }
  }

  if (availability !== undefined) car.availability = availability;
  
  // Merge unavailable dates
  if (unavailableDates) {
    car.unavailableDates = [...(car.unavailableDates || []), ...unavailableDates];
  }
  
  car.updatedBy = req.user.id;
  await car.save();

  res.status(200).json({
    success: true,
    data: {
      availability: car.availability,
      unavailableDates: car.unavailableDates
    },
    message: 'Car availability updated successfully'
  });
});

// @desc    Remove unavailable date
// @route   DELETE /api/admin/cars/:id/unavailable-dates/:dateId
// @access  Private/Admin
exports.removeUnavailableDate = catchAsync(async (req, res, next) => {
  const car = await Car.findById(req.params.id);

  if (!car) {
    return next(new AppError('Car not found', 404));
  }

  const dateId = req.params.dateId;
  
  const dateIndex = car.unavailableDates.findIndex(d => d._id.toString() === dateId);
  
  if (dateIndex === -1) {
    return next(new AppError('Date not found', 404));
  }

  car.unavailableDates.splice(dateIndex, 1);
  await car.save();

  res.status(200).json({
    success: true,
    message: 'Unavailable date removed successfully'
  });
});

// @desc    Check car availability for dates
// @route   POST /api/admin/cars/:id/check-availability
// @access  Private/Admin
exports.checkAvailability = catchAsync(async (req, res, next) => {
  const { startDate, endDate } = req.body;
  
  const car = await Car.findById(req.params.id);

  if (!car) {
    return next(new AppError('Car not found', 404));
  }

  const start = new Date(startDate);
  const end = new Date(endDate);

  // Check if car is active
  if (!car.isActive) {
    return res.status(200).json({
      success: true,
      data: {
        available: false,
        reason: 'Car is not active'
      }
    });
  }

  // Check overall availability
  if (!car.availability) {
    return res.status(200).json({
      success: true,
      data: {
        available: false,
        reason: 'Car is not available for booking'
      }
    });
  }

  // Check unavailable dates
  const isUnavailable = car.unavailableDates.some(date => {
    const dateStart = new Date(date.startDate);
    const dateEnd = new Date(date.endDate);
    return (start <= dateEnd && end >= dateStart);
  });

  if (isUnavailable) {
    return res.status(200).json({
      success: true,
      data: {
        available: false,
        reason: 'Car is unavailable for selected dates'
      }
    });
  }

  // Check existing bookings
  const conflictingBooking = await Booking.findOne({
    car: car._id,
    bookingType: 'car',
    bookingStatus: { $in: ['confirmed', 'approved'] },
    $or: [
      {
        'bookingDetails.startDate': { $lte: end },
        'bookingDetails.endDate': { $gte: start }
      }
    ]
  });

  if (conflictingBooking) {
    return res.status(200).json({
      success: true,
      data: {
        available: false,
        reason: 'Car is already booked for selected dates'
      }
    });
  }

  res.status(200).json({
    success: true,
    data: {
      available: true,
      pricePerDay: car.pricePerDay,
      totalPrice: car.pricePerDay * Math.ceil((end - start) / (1000 * 60 * 60 * 24))
    }
  });
});

// @desc    Monitor car bookings
// @route   GET /api/admin/cars/:id/bookings
// @access  Private/Admin
exports.getCarBookings = catchAsync(async (req, res, next) => {
  const { page = 1, limit = 10, status, startDate, endDate } = req.query;
  
  const car = await Car.findById(req.params.id);

  if (!car) {
    return next(new AppError('Car not found', 404));
  }

  const query = {
    car: car._id,
    bookingType: 'car'
  };

  if (status) query.bookingStatus = status;
  if (startDate || endDate) {
    query.createdAt = {};
    if (startDate) query.createdAt.$gte = new Date(startDate);
    if (endDate) query.createdAt.$lte = new Date(endDate);
  }

  const bookings = await Booking.find(query)
    .populate('user', 'name email phone')
    .sort('-createdAt')
    .skip((page - 1) * limit)
    .limit(parseInt(limit));

  const total = await Booking.countDocuments(query);

  // Get upcoming bookings
  const upcomingBookings = await Booking.find({
    car: car._id,
    bookingType: 'car',
    bookingStatus: { $in: ['confirmed', 'approved'] },
    'bookingDetails.startDate': { $gte: new Date() }
  })
    .populate('user', 'name email phone')
    .sort('bookingDetails.startDate')
    .limit(5);

  res.status(200).json({
    success: true,
    data: bookings,
    upcomingBookings,
    pagination: {
      page: parseInt(page),
      limit: parseInt(limit),
      total,
      pages: Math.ceil(total / limit)
    }
  });
});

// @desc    Verify car
// @route   PATCH /api/admin/cars/:id/verify
// @access  Private/Admin
exports.verifyCar = catchAsync(async (req, res, next) => {
  const car = await Car.findById(req.params.id).populate('partner');

  if (!car) {
    return next(new AppError('Car not found', 404));
  }

  car.verified = true;
  car.verifiedBy = req.user.id;
  car.verifiedAt = Date.now();
  await car.save();

  // Update partner status
  if (car.partner) {
    await User.findByIdAndUpdate(car.partner._id, {
      'partnerDetails.verified': true
    });

    // Send notification email
    try {
      await emailService.sendEmail({
        email: car.partner.email,
        subject: 'Your Car Has Been Verified!',
        html: `
          <h1>Car Verified Successfully</h1>
          <p>Dear ${car.partner.name},</p>
          <p>Congratulations! Your car "${car.make} ${car.model}" has been verified by our admin team.</p>
          <p>Your car is now live and can be booked by customers.</p>
          <br>
          <p>Best regards,</p>
          <p>K2Zen Adventure Team</p>
        `
      });
    } catch (error) {
      console.log('Email notification failed');
    }
  }

  res.status(200).json({
    success: true,
    data: { verified: true },
    message: 'Car verified successfully'
  });
});

// @desc    Get car statistics
// @route   GET /api/admin/cars/stats
// @access  Private/Admin
exports.getCarStats = catchAsync(async (req, res, next) => {
  const stats = await Car.aggregate([
    {
      $facet: {
        overview: [
          {
            $group: {
              _id: null,
              totalCars: { $sum: 1 },
              verifiedCars: { $sum: { $cond: ['$verified', 1, 0] } },
              activeCars: { $sum: { $cond: ['$isActive', 1, 0] } },
              availableCars: { $sum: { $cond: ['$availability', 1, 0] } },
              avgPrice: { $avg: '$pricePerDay' },
              totalBookings: { $sum: '$bookingCount' }
            }
          }
        ],
        byCategory: [
          {
            $group: {
              _id: '$category',
              count: { $sum: 1 },
              avgPrice: { $avg: '$pricePerDay' },
              totalBookings: { $sum: '$bookingCount' }
            }
          },
          { $sort: { count: -1 } }
        ],
        byTransmission: [
          {
            $group: {
              _id: '$transmission',
              count: { $sum: 1 }
            }
          }
        ],
        byFuelType: [
          {
            $group: {
              _id: '$fuelType',
              count: { $sum: 1 }
            }
          }
        ],
        byDriverOption: [
          {
            $group: {
              _id: '$driverOption',
              count: { $sum: 1 }
            }
          }
        ],
        topCars: [
          {
            $match: { bookingCount: { $gt: 0 } }
          },
          {
            $sort: { bookingCount: -1 }
          },
          {
            $limit: 10
          },
          {
            $project: {
              make: 1,
              model: 1,
              category: 1,
              bookingCount: 1,
              pricePerDay: 1
            }
          }
        ]
      }
    }
  ]);

  // Get monthly trends
  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

  const monthlyTrends = await Booking.aggregate([
    {
      $match: {
        bookingType: 'car',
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
        revenue: { $sum: '$finalAmount' }
      }
    },
    { $sort: { '_id.year': 1, '_id.month': 1 } }
  ]);

  res.status(200).json({
    success: true,
    data: {
      ...stats[0],
      monthlyTrends
    }
  });
});