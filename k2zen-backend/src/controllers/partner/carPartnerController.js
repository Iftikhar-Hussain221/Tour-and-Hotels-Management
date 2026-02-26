// const Car = require('../../models/Car');
// const Booking = require('../../models/Booking');
// const User = require('../../models/User');
// const AppError = require('../../utils/AppError');
// const catchAsync = require('../../utils/catchAsync');
// const { uploadToCloudinary, deleteFromCloudinary } = require('../../config/cloudinary');

// // @desc    Get partner's cars
// // @route   GET /api/partner/cars
// // @access  Private/Car_Partner
// exports.getMyCars = catchAsync(async (req, res, next) => {
//   const { page = 1, limit = 10, status, category } = req.query;
//   const skip = (page - 1) * limit;

//   const query = { partner: req.user.id };
//   if (status !== undefined) query.isActive = status === 'active';
//   if (category) query.category = category;

//   const cars = await Car.find(query)
//     .sort('-createdAt')
//     .skip(skip)
//     .limit(parseInt(limit));

//   const total = await Car.countDocuments(query);

//   // Get statistics for each car
//   const carsWithStats = await Promise.all(
//     cars.map(async (car) => {
//       const bookings = await Booking.countDocuments({
//         car: car._id,
//         bookingType: 'car'
//       });

//       const revenue = await Booking.aggregate([
//         {
//           $match: {
//             car: car._id,
//             bookingType: 'car',
//             paymentStatus: 'paid'
//           }
//         },
//         {
//           $group: {
//             _id: null,
//             total: { $sum: '$finalAmount' }
//           }
//         }
//       ]);

//       return {
//         ...car.toObject(),
//         stats: {
//           totalBookings: bookings,
//           totalRevenue: revenue[0]?.total || 0
//         }
//       };
//     })
//   );

//   res.status(200).json({
//     success: true,
//     data: carsWithStats,
//     pagination: {
//       page: parseInt(page),
//       limit: parseInt(limit),
//       total,
//       pages: Math.ceil(total / limit)
//     }
//   });
// });

// // @desc    Get single partner car
// // @route   GET /api/partner/cars/:id
// // @access  Private/Car_Partner
// exports.getMyCar = catchAsync(async (req, res, next) => {
//   const car = await Car.findOne({
//     _id: req.params.id,
//     partner: req.user.id
//   });

//   if (!car) {
//     return next(new AppError('Car not found or you do not have permission', 404));
//   }

//   // Get recent bookings
//   const recentBookings = await Booking.find({
//     car: car._id,
//     bookingType: 'car'
//   })
//     .populate('user', 'name email phone')
//     .sort('-createdAt')
//     .limit(10);

//   // Get booking statistics
//   const bookingStats = await Booking.aggregate([
//     {
//       $match: {
//         car: car._id,
//         bookingType: 'car'
//       }
//     },
//     {
//       $group: {
//         _id: '$bookingStatus',
//         count: { $sum: 1 },
//         revenue: { $sum: '$finalAmount' }
//       }
//     }
//   ]);

//   // Get upcoming bookings
//   const upcomingBookings = await Booking.find({
//     car: car._id,
//     bookingType: 'car',
//     bookingStatus: { $in: ['confirmed', 'approved'] },
//     'bookingDetails.startDate': { $gte: new Date() }
//   })
//     .populate('user', 'name email')
//     .sort('bookingDetails.startDate')
//     .limit(5);

//   res.status(200).json({
//     success: true,
//     data: {
//       car,
//       recentBookings,
//       bookingStats,
//       upcomingBookings,
//       isAvailable: car.availability
//     }
//   });
// });

// // @desc    Update partner car
// // @route   PUT /api/partner/cars/:id
// // @access  Private/Car_Partner
// exports.updateMyCar = catchAsync(async (req, res, next) => {
//   const car = await Car.findOne({
//     _id: req.params.id,
//     partner: req.user.id
//   });

//   if (!car) {
//     return next(new AppError('Car not found or you do not have permission', 404));
//   }

//   // Fields partner can update
//   const allowedUpdates = [
//     'description',
//     'features',
//     'pricePerDay',
//     'priceWithDriver',
//     'priceWithoutDriver',
//     'availability',
//     'images',
//     'featuredImage',
//     'location'
//   ];

//   const updates = {};
//   Object.keys(req.body).forEach(key => {
//     if (allowedUpdates.includes(key)) {
//       updates[key] = req.body[key];
//     }
//   });

//   updates.updatedBy = req.user.id;

//   const updatedCar = await Car.findByIdAndUpdate(
//     req.params.id,
//     updates,
//     { new: true, runValidators: true }
//   );

//   res.status(200).json({
//     success: true,
//     data: updatedCar,
//     message: 'Car updated successfully'
//   });
// });

// // @desc    Upload car images (Partner)
// // @route   POST /api/partner/cars/:id/images
// // @access  Private/Car_Partner
// exports.uploadImages = catchAsync(async (req, res, next) => {
//   const car = await Car.findOne({
//     _id: req.params.id,
//     partner: req.user.id
//   });

//   if (!car) {
//     return next(new AppError('Car not found or you do not have permission', 404));
//   }

//   const uploadedImages = [];

//   // Handle featured image
//   if (req.files && req.files.featuredImage) {
//     const file = req.files.featuredImage[0];
//     const result = await uploadToCloudinary(file.path, 'cars/featured');
//     car.featuredImage = {
//       url: result.url,
//       publicId: result.publicId
//     };
//     uploadedImages.push({ type: 'featured', ...result });
//   }

//   // Handle gallery images
//   if (req.files && req.files.galleryImages) {
//     const galleryImages = [];
//     for (const file of req.files.galleryImages) {
//       const result = await uploadToCloudinary(file.path, 'cars/gallery');
//       galleryImages.push({
//         url: result.url,
//         publicId: result.publicId
//       });
//       uploadedImages.push({ type: 'gallery', ...result });
//     }
//     car.images = [...(car.images || []), ...galleryImages];
//   }

//   await car.save();

//   res.status(200).json({
//     success: true,
//     data: {
//       featuredImage: car.featuredImage,
//       images: car.images
//     },
//     uploaded: uploadedImages,
//     message: 'Images uploaded successfully'
//   });
// });

// // @desc    Delete car image (Partner)
// // @route   DELETE /api/partner/cars/:id/images/:imageId
// // @access  Private/Car_Partner
// exports.deleteImage = catchAsync(async (req, res, next) => {
//   const car = await Car.findOne({
//     _id: req.params.id,
//     partner: req.user.id
//   });

//   if (!car) {
//     return next(new AppError('Car not found or you do not have permission', 404));
//   }

//   const imageId = req.params.imageId;
  
//   const imageIndex = car.images.findIndex(img => img._id.toString() === imageId);
  
//   if (imageIndex === -1) {
//     return next(new AppError('Image not found', 404));
//   }

//   const image = car.images[imageIndex];
  
//   if (image.publicId) {
//     await deleteFromCloudinary(image.publicId);
//   }

//   car.images.splice(imageIndex, 1);
//   await car.save();

//   res.status(200).json({
//     success: true,
//     message: 'Image deleted successfully'
//   });
// });

// // @desc    Update car availability (Partner)
// // @route   PATCH /api/partner/cars/:id/availability
// // @access  Private/Car_Partner
// exports.updateAvailability = catchAsync(async (req, res, next) => {
//   const { availability, unavailableDates } = req.body;
  
//   const car = await Car.findOne({
//     _id: req.params.id,
//     partner: req.user.id
//   });

//   if (!car) {
//     return next(new AppError('Car not found or you do not have permission', 404));
//   }

//   // Check for active bookings if disabling availability
//   if (availability === false) {
//     const activeBookings = await Booking.findOne({
//       car: car._id,
//       bookingStatus: { $in: ['confirmed', 'approved'] },
//       'bookingDetails.endDate': { $gte: new Date() }
//     });

//     if (activeBookings) {
//       return next(new AppError('Cannot disable car with active bookings', 400));
//     }
//   }

//   if (availability !== undefined) car.availability = availability;
  
//   // Add unavailable dates
//   if (unavailableDates && unavailableDates.length > 0) {
//     car.unavailableDates = [...(car.unavailableDates || []), ...unavailableDates];
//   }
  
//   car.updatedBy = req.user.id;
//   await car.save();

//   res.status(200).json({
//     success: true,
//     data: {
//       availability: car.availability,
//       unavailableDates: car.unavailableDates
//     },
//     message: 'Car availability updated successfully'
//   });
// });

// // @desc    Remove unavailable date (Partner)
// // @route   DELETE /api/partner/cars/:id/unavailable-dates/:dateId
// // @access  Private/Car_Partner
// exports.removeUnavailableDate = catchAsync(async (req, res, next) => {
//   const car = await Car.findOne({
//     _id: req.params.id,
//     partner: req.user.id
//   });

//   if (!car) {
//     return next(new AppError('Car not found or you do not have permission', 404));
//   }

//   const dateId = req.params.dateId;
  
//   const dateIndex = car.unavailableDates.findIndex(d => d._id.toString() === dateId);
  
//   if (dateIndex === -1) {
//     return next(new AppError('Date not found', 404));
//   }

//   car.unavailableDates.splice(dateIndex, 1);
//   await car.save();

//   res.status(200).json({
//     success: true,
//     message: 'Unavailable date removed successfully'
//   });
// });

// // @desc    Check car availability (Partner)
// // @route   POST /api/partner/cars/:id/check-availability
// // @access  Private/Car_Partner
// exports.checkAvailability = catchAsync(async (req, res, next) => {
//   const { startDate, endDate } = req.body;
  
//   const car = await Car.findOne({
//     _id: req.params.id,
//     partner: req.user.id
//   });

//   if (!car) {
//     return next(new AppError('Car not found or you do not have permission', 404));
//   }

//   const start = new Date(startDate);
//   const end = new Date(endDate);

//   // Check if car is active
//   if (!car.isActive) {
//     return res.status(200).json({
//       success: true,
//       data: {
//         available: false,
//         reason: 'Car is not active'
//       }
//     });
//   }

//   // Check overall availability
//   if (!car.availability) {
//     return res.status(200).json({
//       success: true,
//       data: {
//         available: false,
//         reason: 'Car is not available for booking'
//       }
//     });
//   }

//   // Check unavailable dates
//   const isUnavailable = car.unavailableDates.some(date => {
//     const dateStart = new Date(date.startDate);
//     const dateEnd = new Date(date.endDate);
//     return (start <= dateEnd && end >= dateStart);
//   });

//   if (isUnavailable) {
//     return res.status(200).json({
//       success: true,
//       data: {
//         available: false,
//         reason: 'Car is unavailable for selected dates'
//       }
//     });
//   }

//   // Check existing bookings
//   const conflictingBooking = await Booking.findOne({
//     car: car._id,
//     bookingType: 'car',
//     bookingStatus: { $in: ['confirmed', 'approved'] },
//     $or: [
//       {
//         'bookingDetails.startDate': { $lte: end },
//         'bookingDetails.endDate': { $gte: start }
//       }
//     ]
//   });

//   if (conflictingBooking) {
//     return res.status(200).json({
//       success: true,
//       data: {
//         available: false,
//         reason: 'Car is already booked for selected dates'
//       }
//     });
//   }

//   res.status(200).json({
//     success: true,
//     data: {
//       available: true,
//       pricePerDay: car.pricePerDay,
//       totalPrice: car.pricePerDay * Math.ceil((end - start) / (1000 * 60 * 60 * 24))
//     }
//   });
// });

// // @desc    Get partner's car bookings
// // @route   GET /api/partner/cars/:id/bookings
// // @access  Private/Car_Partner
// exports.getMyCarBookings = catchAsync(async (req, res, next) => {
//   const { page = 1, limit = 10, status, startDate, endDate } = req.query;
  
//   const car = await Car.findOne({
//     _id: req.params.id,
//     partner: req.user.id
//   });

//   if (!car) {
//     return next(new AppError('Car not found or you do not have permission', 404));
//   }

//   const query = {
//     car: car._id,
//     bookingType: 'car'
//   };

//   if (status) query.bookingStatus = status;
//   if (startDate || endDate) {
//     query.createdAt = {};
//     if (startDate) query.createdAt.$gte = new Date(startDate);
//     if (endDate) query.createdAt.$lte = new Date(endDate);
//   }

//   const bookings = await Booking.find(query)
//     .populate('user', 'name email phone')
//     .sort('-createdAt')
//     .skip((page - 1) * limit)
//     .limit(parseInt(limit));

//   const total = await Booking.countDocuments(query);

//   // Get upcoming bookings
//   const upcomingBookings = await Booking.find({
//     car: car._id,
//     bookingType: 'car',
//     bookingStatus: { $in: ['confirmed', 'approved'] },
//     'bookingDetails.startDate': { $gte: new Date() }
//   })
//     .populate('user', 'name email')
//     .sort('bookingDetails.startDate')
//     .limit(5);

//   res.status(200).json({
//     success: true,
//     data: bookings,
//     upcomingBookings,
//     pagination: {
//       page: parseInt(page),
//       limit: parseInt(limit),
//       total,
//       pages: Math.ceil(total / limit)
//     }
//   });
// });

// // @desc    Update booking status (Partner - limited)
// // @route   PATCH /api/partner/cars/:carId/bookings/:bookingId/status
// // @access  Private/Car_Partner
// exports.updateBookingStatus = catchAsync(async (req, res, next) => {
//   const { status } = req.body;
  
//   const car = await Car.findOne({
//     _id: req.params.carId,
//     partner: req.user.id
//   });

//   if (!car) {
//     return next(new AppError('Car not found or you do not have permission', 404));
//   }

//   const booking = await Booking.findOne({
//     _id: req.params.bookingId,
//     car: car._id,
//     bookingType: 'car'
//   });

//   if (!booking) {
//     return next(new AppError('Booking not found', 404));
//   }

//   // Partners can only update to these statuses
//   const allowedStatuses = ['confirmed', 'cancelled'];
//   if (!allowedStatuses.includes(status)) {
//     return next(new AppError('You can only confirm or cancel bookings', 400));
//   }

//   booking.bookingStatus = status;
  
//   if (status === 'cancelled') {
//     booking.cancellationReason = 'Cancelled by car partner';
//     booking.cancellationDate = Date.now();
//     booking.cancellationBy = req.user.id;
//   }

//   await booking.save();

//   res.status(200).json({
//     success: true,
//     data: booking,
//     message: `Booking ${status} successfully`
//   });
// });

// // @desc    Get partner dashboard stats
// // @route   GET /api/partner/cars/dashboard/stats
// // @access  Private/Car_Partner
// exports.getDashboardStats = catchAsync(async (req, res, next) => {
//   const cars = await Car.find({ partner: req.user.id });
//   const carIds = cars.map(c => c._id);

//   const today = new Date();
//   const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
//   const startOfYear = new Date(today.getFullYear(), 0, 1);

//   const stats = await Booking.aggregate([
//     {
//       $match: {
//         car: { $in: carIds },
//         bookingType: 'car'
//       }
//     },
//     {
//       $facet: {
//         overview: [
//           {
//             $group: {
//               _id: null,
//               totalBookings: { $sum: 1 },
//               totalRevenue: {
//                 $sum: { $cond: [{ $eq: ['$paymentStatus', 'paid'] }, '$finalAmount', 0] }
//               },
//               pendingBookings: {
//                 $sum: { $cond: [{ $eq: ['$bookingStatus', 'pending'] }, 1, 0] }
//               },
//               confirmedBookings: {
//                 $sum: { $cond: [{ $eq: ['$bookingStatus', 'confirmed'] }, 1, 0] }
//               }
//             }
//           }
//         ],
//         monthlyRevenue: [
//           {
//             $match: {
//               paymentStatus: 'paid',
//               createdAt: { $gte: startOfMonth }
//             }
//           },
//           {
//             $group: {
//               _id: null,
//               revenue: { $sum: '$finalAmount' }
//             }
//           }
//         ],
//         yearlyRevenue: [
//           {
//             $match: {
//               paymentStatus: 'paid',
//               createdAt: { $gte: startOfYear }
//             }
//           },
//           {
//             $group: {
//               _id: null,
//               revenue: { $sum: '$finalAmount' }
//             }
//           }
//         ],
//         popularCars: [
//           {
//             $group: {
//               _id: '$car',
//               bookings: { $sum: 1 },
//               revenue: { $sum: '$finalAmount' }
//             }
//           },
//           {
//             $lookup: {
//               from: 'cars',
//               localField: '_id',
//               foreignField: '_id',
//               as: 'carInfo'
//             }
//           },
//           { $unwind: '$carInfo' },
//           {
//             $project: {
//               'carInfo.model': 1,
//               'carInfo.make': 1,
//               bookings: 1,
//               revenue: 1
//             }
//           },
//           { $sort: { bookings: -1 } },
//           { $limit: 5 }
//         ],
//         recentActivity: [
//           {
//             $sort: { createdAt: -1 }
//           },
//           {
//             $limit: 10
//           },
//           {
//             $project: {
//               bookingId: 1,
//               bookingStatus: 1,
//               finalAmount: 1,
//               createdAt: 1
//             }
//           }
//         ]
//       }
//     }
//   ]);

//   res.status(200).json({
//     success: true,
//     data: {
//       totalCars: cars.length,
//       activeCars: cars.filter(c => c.isActive).length,
//       availableCars: cars.filter(c => c.availability).length,
//       verifiedCars: cars.filter(c => c.verified).length,
//       ...stats[0].overview[0] || { totalBookings: 0, totalRevenue: 0 },
//       monthlyRevenue: stats[0].monthlyRevenue[0]?.revenue || 0,
//       yearlyRevenue: stats[0].yearlyRevenue[0]?.revenue || 0,
//       popularCars: stats[0].popularCars || [],
//       recentActivity: stats[0].recentActivity || []
//     }
//   });
// });

// // @desc    Get earnings report
// // @route   GET /api/partner/cars/earnings
// // @access  Private/Car_Partner
// exports.getEarningsReport = catchAsync(async (req, res, next) => {
//   const { period = 'monthly' } = req.query;
  
//   const cars = await Car.find({ partner: req.user.id });
//   const carIds = cars.map(c => c._id);

//   let groupBy;
//   if (period === 'daily') {
//     groupBy = {
//       year: { $year: '$createdAt' },
//       month: { $month: '$createdAt' },
//       day: { $dayOfMonth: '$createdAt' }
//     };
//   } else if (period === 'monthly') {
//     groupBy = {
//       year: { $year: '$createdAt' },
//       month: { $month: '$createdAt' }
//     };
//   } else {
//     groupBy = {
//       year: { $year: '$createdAt' }
//     };
//   }

//   const earnings = await Booking.aggregate([
//     {
//       $match: {
//         car: { $in: carIds },
//         bookingType: 'car',
//         paymentStatus: 'paid'
//       }
//     },
//     {
//       $group: {
//         _id: groupBy,
//         totalBookings: { $sum: 1 },
//         totalRevenue: { $sum: '$finalAmount' },
//         averageBookingValue: { $avg: '$finalAmount' }
//       }
//     },
//     { $sort: { '_id.year': -1, '_id.month': -1, '_id.day': -1 } }
//   ]);

//   // Get total earnings
//   const totalEarnings = await Booking.aggregate([
//     {
//       $match: {
//         car: { $in: carIds },
//         bookingType: 'car',
//         paymentStatus: 'paid'
//       }
//     },
//     {
//       $group: {
//         _id: null,
//         total: { $sum: '$finalAmount' }
//       }
//     }
//   ]);

//   res.status(200).json({
//     success: true,
//     data: {
//       earnings,
//       totalEarnings: totalEarnings[0]?.total || 0,
//       period
//     }
//   });
// });
const Car = require('../../models/Car');
const Booking = require('../../models/Booking');
const User = require('../../models/User');
const AppError = require('../../utils/AppError');
const catchAsync = require('../../utils/catchAsync');
const { uploadToCloudinary, deleteFromCloudinary } = require('../../config/cloudinary');

// @desc    Get partner's cars (only their assigned cars)
// @route   GET /api/partner/cars
// @access  Private/Car_Partner
exports.getMyCars = catchAsync(async (req, res, next) => {
  const { page = 1, limit = 10, status, category } = req.query;
  const skip = (page - 1) * limit;

  // Only show cars assigned to this partner
  const query = { partner: req.user.id };
  if (status !== undefined) query.isActive = status === 'active';
  if (category) query.category = category;

  const cars = await Car.find(query)
    .sort('-createdAt')
    .skip(skip)
    .limit(parseInt(limit));

  const total = await Car.countDocuments(query);

  // Get statistics for each car
  const carsWithStats = await Promise.all(
    cars.map(async (car) => {
      const bookings = await Booking.countDocuments({
        car: car._id,
        bookingType: 'car'
      });

      const revenue = await Booking.aggregate([
        {
          $match: {
            car: car._id,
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
        ...car.toObject(),
        stats: {
          totalBookings: bookings,
          totalRevenue: revenue[0]?.total || 0
        }
      };
    })
  );

  res.status(200).json({
    success: true,
    data: carsWithStats,
    pagination: {
      page: parseInt(page),
      limit: parseInt(limit),
      total,
      pages: Math.ceil(total / limit)
    }
  });
});

// @desc    Get single partner car (only if assigned to them)
// @route   GET /api/partner/cars/:id
// @access  Private/Car_Partner
exports.getMyCar = catchAsync(async (req, res, next) => {
  const car = await Car.findOne({
    _id: req.params.id,
    partner: req.user.id  // Critical: ensures partner only sees their car
  });

  if (!car) {
    return next(new AppError('Car not found or you do not have permission', 404));
  }

  // Get recent bookings for this car
  const recentBookings = await Booking.find({
    car: car._id,
    bookingType: 'car'
  })
    .populate('user', 'name email phone')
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

  // Get upcoming bookings
  const upcomingBookings = await Booking.find({
    car: car._id,
    bookingType: 'car',
    bookingStatus: { $in: ['confirmed', 'approved'] },
    'bookingDetails.startDate': { $gte: new Date() }
  })
    .populate('user', 'name email')
    .sort('bookingDetails.startDate')
    .limit(5);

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

// @desc    Update partner car (only their assigned car)
// @route   PUT /api/partner/cars/:id
// @access  Private/Car_Partner
exports.updateMyCar = catchAsync(async (req, res, next) => {
  const car = await Car.findOne({
    _id: req.params.id,
    partner: req.user.id  // Critical: ensures partner only updates their car
  });

  if (!car) {
    return next(new AppError('Car not found or you do not have permission', 404));
  }

  // Fields partner can update (cannot change partner assignment)
  const allowedUpdates = [
    'description',
    'features',
    'pricePerDay',
    'priceWithDriver',
    'priceWithoutDriver',
    'availability',
    'images',
    'featuredImage',
    'location',
    'capacity',
    'insuranceInfo'
  ];

  const updates = {};
  Object.keys(req.body).forEach(key => {
    if (allowedUpdates.includes(key)) {
      updates[key] = req.body[key];
    }
  });

  updates.updatedBy = req.user.id;

  const updatedCar = await Car.findByIdAndUpdate(
    req.params.id,
    updates,
    { new: true, runValidators: true }
  );

  res.status(200).json({
    success: true,
    data: updatedCar,
    message: 'Car updated successfully'
  });
});

// @desc    Upload car images (Partner)
// @route   POST /api/partner/cars/:id/images
// @access  Private/Car_Partner
exports.uploadImages = catchAsync(async (req, res, next) => {
  const car = await Car.findOne({
    _id: req.params.id,
    partner: req.user.id
  });

  if (!car) {
    return next(new AppError('Car not found or you do not have permission', 404));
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

// @desc    Delete car image (Partner)
// @route   DELETE /api/partner/cars/:id/images/:imageId
// @access  Private/Car_Partner
exports.deleteImage = catchAsync(async (req, res, next) => {
  const car = await Car.findOne({
    _id: req.params.id,
    partner: req.user.id
  });

  if (!car) {
    return next(new AppError('Car not found or you do not have permission', 404));
  }

  const imageId = req.params.imageId;
  
  const imageIndex = car.images.findIndex(img => img._id.toString() === imageId);
  
  if (imageIndex === -1) {
    return next(new AppError('Image not found', 404));
  }

  const image = car.images[imageIndex];
  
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

// @desc    Update car availability (Partner)
// @route   PATCH /api/partner/cars/:id/availability
// @access  Private/Car_Partner
exports.updateAvailability = catchAsync(async (req, res, next) => {
  const { availability, unavailableDates } = req.body;
  
  const car = await Car.findOne({
    _id: req.params.id,
    partner: req.user.id
  });

  if (!car) {
    return next(new AppError('Car not found or you do not have permission', 404));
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
  
  // Add unavailable dates
  if (unavailableDates && unavailableDates.length > 0) {
    // Merge with existing unavailable dates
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

// @desc    Remove unavailable date (Partner)
// @route   DELETE /api/partner/cars/:id/unavailable-dates/:dateId
// @access  Private/Car_Partner
exports.removeUnavailableDate = catchAsync(async (req, res, next) => {
  const car = await Car.findOne({
    _id: req.params.id,
    partner: req.user.id
  });

  if (!car) {
    return next(new AppError('Car not found or you do not have permission', 404));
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

// @desc    Check car availability (Partner)
// @route   POST /api/partner/cars/:id/check-availability
// @access  Private/Car_Partner
exports.checkAvailability = catchAsync(async (req, res, next) => {
  const { startDate, endDate } = req.body;
  
  const car = await Car.findOne({
    _id: req.params.id,
    partner: req.user.id
  });

  if (!car) {
    return next(new AppError('Car not found or you do not have permission', 404));
  }

  const start = new Date(startDate);
  const end = new Date(endDate);

  // Check if dates are valid
  if (start >= end) {
    return next(new AppError('End date must be after start date', 400));
  }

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

  const numberOfDays = Math.ceil((end - start) / (1000 * 60 * 60 * 24));
  const totalPrice = car.pricePerDay * numberOfDays;

  res.status(200).json({
    success: true,
    data: {
      available: true,
      pricePerDay: car.pricePerDay,
      numberOfDays,
      totalPrice,
      withDriver: car.priceWithDriver ? car.priceWithDriver * numberOfDays : null,
      withoutDriver: car.priceWithoutDriver ? car.priceWithoutDriver * numberOfDays : null
    }
  });
});

// @desc    Get partner's car bookings (only their cars)
// @route   GET /api/partner/cars/:id/bookings
// @access  Private/Car_Partner
exports.getMyCarBookings = catchAsync(async (req, res, next) => {
  const { page = 1, limit = 10, status, startDate, endDate } = req.query;
  
  const car = await Car.findOne({
    _id: req.params.id,
    partner: req.user.id
  });

  if (!car) {
    return next(new AppError('Car not found or you do not have permission', 404));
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
    .populate('user', 'name email')
    .sort('bookingDetails.startDate')
    .limit(5);

  // Get revenue stats for this car
  const revenue = await Booking.aggregate([
    {
      $match: {
        car: car._id,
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

  res.status(200).json({
    success: true,
    data: {
      bookings,
      upcomingBookings,
      totalRevenue: revenue[0]?.total || 0
    },
    pagination: {
      page: parseInt(page),
      limit: parseInt(limit),
      total,
      pages: Math.ceil(total / limit)
    }
  });
});

// @desc    Update booking status (Partner - limited)
// @route   PATCH /api/partner/cars/:carId/bookings/:bookingId/status
// @access  Private/Car_Partner
exports.updateBookingStatus = catchAsync(async (req, res, next) => {
  const { status } = req.body;
  
  const car = await Car.findOne({
    _id: req.params.carId,
    partner: req.user.id
  });

  if (!car) {
    return next(new AppError('Car not found or you do not have permission', 404));
  }

  const booking = await Booking.findOne({
    _id: req.params.bookingId,
    car: car._id,
    bookingType: 'car'
  }).populate('user');

  if (!booking) {
    return next(new AppError('Booking not found', 404));
  }

  // Partners can only update to these statuses
  const allowedStatuses = ['confirmed', 'cancelled'];
  if (!allowedStatuses.includes(status)) {
    return next(new AppError('You can only confirm or cancel bookings', 400));
  }

  booking.bookingStatus = status;
  
  if (status === 'cancelled') {
    booking.cancellationReason = 'Cancelled by car partner';
    booking.cancellationDate = Date.now();
    booking.cancellationBy = req.user.id;
  }

  await booking.save();

  res.status(200).json({
    success: true,
    data: booking,
    message: `Booking ${status} successfully`
  });
});

// @desc    Get partner dashboard stats
// @route   GET /api/partner/cars/dashboard/stats
// @access  Private/Car_Partner
exports.getDashboardStats = catchAsync(async (req, res, next) => {
  const cars = await Car.find({ partner: req.user.id });
  const carIds = cars.map(c => c._id);

  const today = new Date();
  const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
  const startOfYear = new Date(today.getFullYear(), 0, 1);

  const stats = await Booking.aggregate([
    {
      $match: {
        car: { $in: carIds },
        bookingType: 'car'
      }
    },
    {
      $facet: {
        overview: [
          {
            $group: {
              _id: null,
              totalBookings: { $sum: 1 },
              totalRevenue: {
                $sum: { $cond: [{ $eq: ['$paymentStatus', 'paid'] }, '$finalAmount', 0] }
              },
              pendingBookings: {
                $sum: { $cond: [{ $eq: ['$bookingStatus', 'pending'] }, 1, 0] }
              },
              confirmedBookings: {
                $sum: { $cond: [{ $eq: ['$bookingStatus', 'confirmed'] }, 1, 0] }
              },
              completedBookings: {
                $sum: { $cond: [{ $eq: ['$bookingStatus', 'completed'] }, 1, 0] }
              },
              cancelledBookings: {
                $sum: { $cond: [{ $eq: ['$bookingStatus', 'cancelled'] }, 1, 0] }
              }
            }
          }
        ],
        monthlyRevenue: [
          {
            $match: {
              paymentStatus: 'paid',
              createdAt: { $gte: startOfMonth }
            }
          },
          {
            $group: {
              _id: null,
              revenue: { $sum: '$finalAmount' }
            }
          }
        ],
        yearlyRevenue: [
          {
            $match: {
              paymentStatus: 'paid',
              createdAt: { $gte: startOfYear }
            }
          },
          {
            $group: {
              _id: null,
              revenue: { $sum: '$finalAmount' }
            }
          }
        ],
        popularCars: [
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
            $match: {
              'carInfo.partner': req.user.id  // Only show partner's own cars
            }
          },
          {
            $project: {
              'carInfo.model': 1,
              'carInfo.make': 1,
              'carInfo.registrationNumber': 1,
              bookings: 1,
              revenue: 1
            }
          },
          { $sort: { bookings: -1 } },
          { $limit: 5 }
        ],
        recentActivity: [
          {
            $sort: { createdAt: -1 }
          },
          {
            $limit: 10
          },
          {
            $lookup: {
              from: 'cars',
              localField: 'car',
              foreignField: '_id',
              as: 'carInfo'
            }
          },
          { $unwind: '$carInfo' },
          {
            $match: {
              'carInfo.partner': req.user.id  // Only show partner's own bookings
            }
          },
          {
            $project: {
              bookingId: 1,
              bookingStatus: 1,
              finalAmount: 1,
              createdAt: 1,
              carModel: '$carInfo.model'
            }
          }
        ]
      }
    }
  ]);

  // Get total available cars count
  const availableCars = cars.filter(c => c.availability).length;
  const activeCars = cars.filter(c => c.isActive).length;
  const verifiedCars = cars.filter(c => c.verified).length;

  res.status(200).json({
    success: true,
    data: {
      totalCars: cars.length,
      activeCars,
      availableCars,
      verifiedCars,
      ...stats[0].overview[0] || { 
        totalBookings: 0, 
        totalRevenue: 0, 
        pendingBookings: 0, 
        confirmedBookings: 0, 
        completedBookings: 0,
        cancelledBookings: 0 
      },
      monthlyRevenue: stats[0].monthlyRevenue[0]?.revenue || 0,
      yearlyRevenue: stats[0].yearlyRevenue[0]?.revenue || 0,
      popularCars: stats[0].popularCars || [],
      recentActivity: stats[0].recentActivity || []
    }
  });
});

// @desc    Get earnings report
// @route   GET /api/partner/cars/earnings
// @access  Private/Car_Partner
exports.getEarningsReport = catchAsync(async (req, res, next) => {
  const { period = 'monthly' } = req.query;
  
  const cars = await Car.find({ partner: req.user.id });
  const carIds = cars.map(c => c._id);

  let groupBy;
  let dateFormat;
  
  if (period === 'daily') {
    groupBy = {
      year: { $year: '$createdAt' },
      month: { $month: '$createdAt' },
      day: { $dayOfMonth: '$createdAt' }
    };
    dateFormat = '%Y-%m-%d';
  } else if (period === 'monthly') {
    groupBy = {
      year: { $year: '$createdAt' },
      month: { $month: '$createdAt' }
    };
    dateFormat = '%Y-%m';
  } else {
    groupBy = {
      year: { $year: '$createdAt' }
    };
    dateFormat = '%Y';
  }

  const earnings = await Booking.aggregate([
    {
      $match: {
        car: { $in: carIds },
        bookingType: 'car',
        paymentStatus: 'paid'
      }
    },
    {
      $group: {
        _id: groupBy,
        totalBookings: { $sum: 1 },
        totalRevenue: { $sum: '$finalAmount' },
        averageBookingValue: { $avg: '$finalAmount' }
      }
    },
    { $sort: { '_id.year': -1, '_id.month': -1, '_id.day': -1 } }
  ]);

  // Get total earnings all time
  const totalEarnings = await Booking.aggregate([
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
        total: { $sum: '$finalAmount' },
        totalBookings: { $sum: 1 }
      }
    }
  ]);

  // Get earnings by car
  const earningsByCar = await Booking.aggregate([
    {
      $match: {
        car: { $in: carIds },
        bookingType: 'car',
        paymentStatus: 'paid'
      }
    },
    {
      $group: {
        _id: '$car',
        revenue: { $sum: '$finalAmount' },
        bookings: { $sum: 1 }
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
        carModel: { $concat: ['$carInfo.make', ' ', '$carInfo.model'] },
        registrationNumber: '$carInfo.registrationNumber',
        revenue: 1,
        bookings: 1
      }
    },
    { $sort: { revenue: -1 } }
  ]);

  res.status(200).json({
    success: true,
    data: {
      earnings,
      earningsByCar,
      summary: {
        totalEarnings: totalEarnings[0]?.total || 0,
        totalBookings: totalEarnings[0]?.totalBookings || 0,
        averagePerBooking: totalEarnings[0]?.total 
          ? (totalEarnings[0].total / totalEarnings[0].totalBookings).toFixed(2) 
          : 0
      },
      period
    }
  });
});