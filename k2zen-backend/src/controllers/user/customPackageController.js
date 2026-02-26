const CustomPackage = require('../../models/CustomPackage');
const AppError = require('../../utils/AppError');
const catchAsync = require('../../utils/catchAsync');
const { calculateEstimatedPrice } = require('../../utils/priceCalculator');

// @desc    Create custom package request
// @route   POST /api/user/custom-packages
// @access  Private/User
exports.createCustomPackage = catchAsync(async (req, res, next) => {
  const {
    destination,
    customLocation,
    activities,
    accommodation,
    transport,
    carType,
    duration,
    numberOfPeople,
    specialRequests
  } = req.body;

  // Validate required fields
  if (!destination || !activities || !accommodation || !duration || !numberOfPeople) {
    return next(new AppError('Please provide all required fields', 400));
  }

  // Calculate estimated price
  const estimatedPrice = calculateEstimatedPrice({
    destination,
    activities,
    accommodation,
    transport,
    carType,
    duration: duration.totalDays,
    numberOfPeople
  });

  // Create custom package request
  const customPackage = await CustomPackage.create({
    user: req.user.id,
    destination,
    customLocation: destination === 'other' ? customLocation : undefined,
    activities,
    accommodation,
    transport,
    carType,
    duration: {
      startDate: duration.startDate,
      endDate: duration.endDate,
      totalDays: duration.totalDays
    },
    numberOfPeople,
    specialRequests,
    estimatedPrice,
    status: 'pending'
  });

  res.status(201).json({
    success: true,
    data: customPackage,
    message: 'Custom package request submitted successfully. Admin will review and contact you soon.'
  });
});

// @desc    Get user's custom packages
// @route   GET /api/user/custom-packages
// @access  Private/User
exports.getMyCustomPackages = catchAsync(async (req, res, next) => {
  const { page = 1, limit = 10, status } = req.query;
  const skip = (page - 1) * limit;

  const query = { user: req.user.id };
  if (status) query.status = status;

  const customPackages = await CustomPackage.find(query)
    .populate('booking')
    .sort('-createdAt')
    .skip(skip)
    .limit(parseInt(limit));

  const total = await CustomPackage.countDocuments(query);

  res.status(200).json({
    success: true,
    data: customPackages,
    pagination: {
      page: parseInt(page),
      limit: parseInt(limit),
      total,
      pages: Math.ceil(total / limit)
    }
  });
});

// @desc    Get single custom package
// @route   GET /api/user/custom-packages/:id
// @access  Private/User
exports.getCustomPackage = catchAsync(async (req, res, next) => {
  const customPackage = await CustomPackage.findOne({
    _id: req.params.id,
    user: req.user.id
  }).populate('booking');

  if (!customPackage) {
    return next(new AppError('Custom package not found', 404));
  }

  res.status(200).json({
    success: true,
    data: customPackage
  });
});

// @desc    Update custom package request
// @route   PUT /api/user/custom-packages/:id
// @access  Private/User
exports.updateCustomPackage = catchAsync(async (req, res, next) => {
  const customPackage = await CustomPackage.findOne({
    _id: req.params.id,
    user: req.user.id
  });

  if (!customPackage) {
    return next(new AppError('Custom package not found', 404));
  }

  // Only allow updates if still pending
  if (customPackage.status !== 'pending') {
    return next(new AppError('Cannot update package that is already under review', 400));
  }

  const {
    destination,
    customLocation,
    activities,
    accommodation,
    transport,
    carType,
    duration,
    numberOfPeople,
    specialRequests
  } = req.body;

  // Update fields
  if (destination) {
    customPackage.destination = destination;
    customPackage.customLocation = destination === 'other' ? customLocation : undefined;
  }
  if (activities) customPackage.activities = activities;
  if (accommodation) customPackage.accommodation = accommodation;
  if (transport) customPackage.transport = transport;
  if (carType) customPackage.carType = carType;
  if (duration) {
    customPackage.duration = {
      startDate: duration.startDate,
      endDate: duration.endDate,
      totalDays: duration.totalDays
    };
  }
  if (numberOfPeople) customPackage.numberOfPeople = numberOfPeople;
  if (specialRequests) customPackage.specialRequests = specialRequests;

  // Recalculate estimated price
  customPackage.estimatedPrice = calculateEstimatedPrice({
    destination: customPackage.destination,
    activities: customPackage.activities,
    accommodation: customPackage.accommodation,
    transport: customPackage.transport,
    carType: customPackage.carType,
    duration: customPackage.duration.totalDays,
    numberOfPeople: customPackage.numberOfPeople
  });

  await customPackage.save();

  res.status(200).json({
    success: true,
    data: customPackage,
    message: 'Custom package updated successfully'
  });
});

// @desc    Cancel custom package request
// @route   DELETE /api/user/custom-packages/:id
// @access  Private/User
exports.cancelCustomPackage = catchAsync(async (req, res, next) => {
  const customPackage = await CustomPackage.findOne({
    _id: req.params.id,
    user: req.user.id
  });

  if (!customPackage) {
    return next(new AppError('Custom package not found', 404));
  }

  // Only allow cancellation if pending or reviewing
  if (!['pending', 'reviewing'].includes(customPackage.status)) {
    return next(new AppError('Cannot cancel package at this stage', 400));
  }

  customPackage.status = 'cancelled';
  await customPackage.save();

  res.status(200).json({
    success: true,
    message: 'Custom package request cancelled successfully'
  });
});

// @desc    Get available options for custom package
// @route   GET /api/user/custom-packages/options
// @access  Private/User
exports.getCustomPackageOptions = catchAsync(async (req, res, next) => {
  const options = {
    destinations: [
      { value: 'skardu', label: 'Skardu', basePrice: 15000 },
      { value: 'hunza', label: 'Hunza', basePrice: 12000 },
      { value: 'naran', label: 'Naran', basePrice: 8000 },
      { value: 'fairy_meadows', label: 'Fairy Meadows', basePrice: 20000 },
      { value: 'kashmir', label: 'Kashmir', basePrice: 18000 },
      { value: 'other', label: 'Other (Custom Location)', basePrice: 10000 }
    ],
    activities: [
      { value: 'hiking', label: 'Hiking', price: 2000 },
      { value: 'camping', label: 'Camping', price: 3000 },
      { value: 'jeep_safari', label: 'Jeep Safari', price: 5000 },
      { value: 'river_rafting', label: 'River Rafting', price: 4000 },
      { value: 'snow_trekking', label: 'Snow Trekking', price: 6000 },
      { value: 'sightseeing', label: 'Sightseeing', price: 1500 },
      { value: 'fishing', label: 'Fishing', price: 2000 },
      { value: 'photography', label: 'Photography Tour', price: 1000 }
    ],
    accommodation: [
      { value: 'standard_hotel', label: 'Standard Hotel', price: 3000 },
      { value: 'deluxe_hotel', label: 'Deluxe Hotel', price: 6000 },
      { value: 'luxury_resort', label: 'Luxury Resort', price: 12000 },
      { value: 'camping', label: 'Camping', price: 1500 },
      { value: 'budget_hotel', label: 'Budget Hotel', price: 2000 }
    ],
    transport: [
      { value: 'with_car', label: 'With Car', price: 'variable' },
      { value: 'without_car', label: 'Without Car', price: 0 }
    ],
    carTypes: [
      { value: 'jeep', label: 'Jeep', pricePerDay: 5000 },
      { value: 'sedan', label: 'Sedan', pricePerDay: 3000 },
      { value: 'suv', label: 'SUV', pricePerDay: 4000 },
      { value: 'minibus', label: 'Minibus', pricePerDay: 7000 },
      { value: 'coaster', label: 'Coaster', pricePerDay: 10000 },
      { value: 'luxury_suv', label: 'Luxury SUV', pricePerDay: 8000 }
    ]
  };

  res.status(200).json({
    success: true,
    data: options
  });
});

// @desc    Calculate estimated price (preview)
// @route   POST /api/user/custom-packages/calculate-price
// @access  Private/User
exports.calculatePrice = catchAsync(async (req, res, next) => {
  const {
    destination,
    activities,
    accommodation,
    transport,
    carType,
    duration,
    numberOfPeople
  } = req.body;

  const estimatedPrice = calculateEstimatedPrice({
    destination,
    activities,
    accommodation,
    transport,
    carType,
    duration,
    numberOfPeople
  });

  res.status(200).json({
    success: true,
    data: {
      estimatedPrice,
      breakdown: {
        destination,
        activities: activities?.length || 0,
        accommodation,
        transport,
        duration,
        numberOfPeople
      }
    }
  });
});