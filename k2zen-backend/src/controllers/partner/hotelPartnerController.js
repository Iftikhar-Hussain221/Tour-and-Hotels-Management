// const Hotel = require('../../models/Hotel');
// const Booking = require('../../models/Booking');
// const User = require('../../models/User');
// const AppError = require('../../utils/AppError');
// const catchAsync = require('../../utils/catchAsync');
// const { uploadToCloudinary, deleteFromCloudinary } = require('../../config/cloudinary');

// // @desc    Get partner's hotels
// // @route   GET /api/partner/hotels
// // @access  Private/Hotel_Partner
// exports.getMyHotels = catchAsync(async (req, res, next) => {
//   const { page = 1, limit = 10, status } = req.query;
//   const skip = (page - 1) * limit;

//   const query = { partner: req.user.id };
//   if (status !== undefined) query.isActive = status === 'active';

//   const hotels = await Hotel.find(query)
//     .sort('-createdAt')
//     .skip(skip)
//     .limit(parseInt(limit));

//   const total = await Hotel.countDocuments(query);

//   // Get statistics for each hotel
//   const hotelsWithStats = await Promise.all(
//     hotels.map(async (hotel) => {
//       const bookings = await Booking.countDocuments({
//         hotel: hotel._id,
//         bookingType: 'hotel'
//       });

//       const revenue = await Booking.aggregate([
//         {
//           $match: {
//             hotel: hotel._id,
//             bookingType: 'hotel',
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
//         ...hotel.toObject(),
//         stats: {
//           totalBookings: bookings,
//           totalRevenue: revenue[0]?.total || 0
//         }
//       };
//     })
//   );

//   res.status(200).json({
//     success: true,
//     data: hotelsWithStats,
//     pagination: {
//       page: parseInt(page),
//       limit: parseInt(limit),
//       total,
//       pages: Math.ceil(total / limit)
//     }
//   });
// });

// // @desc    Get single partner hotel
// // @route   GET /api/partner/hotels/:id
// // @access  Private/Hotel_Partner
// exports.getMyHotel = catchAsync(async (req, res, next) => {
//   const hotel = await Hotel.findOne({
//     _id: req.params.id,
//     partner: req.user.id
//   });

//   if (!hotel) {
//     return next(new AppError('Hotel not found or you do not have permission', 404));
//   }

//   // Get recent bookings
//   const recentBookings = await Booking.find({
//     hotel: hotel._id,
//     bookingType: 'hotel'
//   })
//     .populate('user', 'name email phone')
//     .sort('-createdAt')
//     .limit(10);

//   // Get booking statistics
//   const bookingStats = await Booking.aggregate([
//     {
//       $match: {
//         hotel: hotel._id,
//         bookingType: 'hotel'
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

//   // Calculate occupancy rate
//   const today = new Date();
//   const totalRooms = hotel.rooms.reduce((sum, room) => sum + room.totalRooms, 0);
  
//   const activeBookings = await Booking.countDocuments({
//     hotel: hotel._id,
//     bookingType: 'hotel',
//     bookingStatus: { $in: ['confirmed', 'approved'] },
//     'bookingDetails.startDate': { $lte: today },
//     'bookingDetails.endDate': { $gte: today }
//   });

//   const occupancyRate = totalRooms > 0 ? (activeBookings / totalRooms) * 100 : 0;

//   res.status(200).json({
//     success: true,
//     data: {
//       hotel,
//       recentBookings,
//       bookingStats,
//       occupancyRate: occupancyRate.toFixed(2),
//       activeBookings,
//       totalRooms
//     }
//   });
// });

// // @desc    Update partner hotel
// // @route   PUT /api/partner/hotels/:id
// // @access  Private/Hotel_Partner
// exports.updateMyHotel = catchAsync(async (req, res, next) => {
//   const hotel = await Hotel.findOne({
//     _id: req.params.id,
//     partner: req.user.id
//   });

//   if (!hotel) {
//     return next(new AppError('Hotel not found or you do not have permission', 404));
//   }

//   // Fields partner can update
//   const allowedUpdates = [
//     'description',
//     'amenities',
//     'contactInfo',
//     'policies',
//     'images',
//     'featuredImage'
//   ];

//   const updates = {};
//   Object.keys(req.body).forEach(key => {
//     if (allowedUpdates.includes(key)) {
//       updates[key] = req.body[key];
//     }
//   });

//   updates.updatedBy = req.user.id;

//   const updatedHotel = await Hotel.findByIdAndUpdate(
//     req.params.id,
//     updates,
//     { new: true, runValidators: true }
//   );

//   res.status(200).json({
//     success: true,
//     data: updatedHotel,
//     message: 'Hotel updated successfully'
//   });
// });

// // @desc    Upload hotel images (Partner)
// // @route   POST /api/partner/hotels/:id/images
// // @access  Private/Hotel_Partner
// exports.uploadImages = catchAsync(async (req, res, next) => {
//   const hotel = await Hotel.findOne({
//     _id: req.params.id,
//     partner: req.user.id
//   });

//   if (!hotel) {
//     return next(new AppError('Hotel not found or you do not have permission', 404));
//   }

//   const uploadedImages = [];

//   // Handle featured image
//   if (req.files && req.files.featuredImage) {
//     const file = req.files.featuredImage[0];
//     const result = await uploadToCloudinary(file.path, 'hotels/featured');
//     hotel.featuredImage = {
//       url: result.url,
//       publicId: result.publicId
//     };
//     uploadedImages.push({ type: 'featured', ...result });
//   }

//   // Handle gallery images
//   if (req.files && req.files.galleryImages) {
//     const galleryImages = [];
//     for (const file of req.files.galleryImages) {
//       const result = await uploadToCloudinary(file.path, 'hotels/gallery');
//       galleryImages.push({
//         url: result.url,
//         publicId: result.publicId
//       });
//       uploadedImages.push({ type: 'gallery', ...result });
//     }
//     hotel.images = [...(hotel.images || []), ...galleryImages];
//   }

//   await hotel.save();

//   res.status(200).json({
//     success: true,
//     data: {
//       featuredImage: hotel.featuredImage,
//       images: hotel.images
//     },
//     uploaded: uploadedImages,
//     message: 'Images uploaded successfully'
//   });
// });

// // @desc    Delete hotel image (Partner)
// // @route   DELETE /api/partner/hotels/:id/images/:imageId
// // @access  Private/Hotel_Partner
// exports.deleteImage = catchAsync(async (req, res, next) => {
//   const hotel = await Hotel.findOne({
//     _id: req.params.id,
//     partner: req.user.id
//   });

//   if (!hotel) {
//     return next(new AppError('Hotel not found or you do not have permission', 404));
//   }

//   const imageId = req.params.imageId;
  
//   const imageIndex = hotel.images.findIndex(img => img._id.toString() === imageId);
  
//   if (imageIndex === -1) {
//     return next(new AppError('Image not found', 404));
//   }

//   const image = hotel.images[imageIndex];
  
//   if (image.publicId) {
//     await deleteFromCloudinary(image.publicId);
//   }

//   hotel.images.splice(imageIndex, 1);
//   await hotel.save();

//   res.status(200).json({
//     success: true,
//     message: 'Image deleted successfully'
//   });
// });

// // @desc    Manage rooms (Partner)
// // @route   POST /api/partner/hotels/:id/rooms
// // @access  Private/Hotel_Partner
// exports.addRoom = catchAsync(async (req, res, next) => {
//   const hotel = await Hotel.findOne({
//     _id: req.params.id,
//     partner: req.user.id
//   });

//   if (!hotel) {
//     return next(new AppError('Hotel not found or you do not have permission', 404));
//   }

//   const { type, name, pricePerNight, capacity, totalRooms, amenities, description } = req.body;
  
//   if (!type || !name || !pricePerNight || !capacity || !totalRooms) {
//     return next(new AppError('Please provide all required room fields', 400));
//   }

//   const newRoom = {
//     type,
//     name,
//     description,
//     pricePerNight,
//     capacity,
//     amenities: amenities || [],
//     totalRooms,
//     availableRooms: totalRooms,
//     isActive: true
//   };

//   hotel.rooms.push(newRoom);
//   await hotel.save();

//   const addedRoom = hotel.rooms[hotel.rooms.length - 1];

//   res.status(201).json({
//     success: true,
//     data: addedRoom,
//     message: 'Room added successfully'
//   });
// });

// // @desc    Update room (Partner)
// // @route   PUT /api/partner/hotels/:id/rooms/:roomId
// // @access  Private/Hotel_Partner
// exports.updateRoom = catchAsync(async (req, res, next) => {
//   const hotel = await Hotel.findOne({
//     _id: req.params.id,
//     partner: req.user.id
//   });

//   if (!hotel) {
//     return next(new AppError('Hotel not found or you do not have permission', 404));
//   }

//   const room = hotel.rooms.id(req.params.roomId);
//   if (!room) {
//     return next(new AppError('Room not found', 404));
//   }

//   // Check if room has active bookings before updating availability
//   if (req.body.totalRooms !== undefined) {
//     const activeBookings = await Booking.countDocuments({
//       hotel: hotel._id,
//       roomType: room.type,
//       bookingStatus: { $in: ['confirmed', 'approved'] },
//       'bookingDetails.startDate': { $lte: new Date() },
//       'bookingDetails.endDate': { $gte: new Date() }
//     });

//     if (activeBookings > req.body.totalRooms) {
//       return next(new AppError('Cannot reduce room count below active bookings', 400));
//     }

//     const bookedRooms = room.totalRooms - room.availableRooms;
//     room.availableRooms = req.body.totalRooms - bookedRooms;
//   }

//   const allowedUpdates = ['name', 'description', 'pricePerNight', 'amenities', 'isActive'];
  
//   Object.keys(req.body).forEach(key => {
//     if (allowedUpdates.includes(key)) {
//       room[key] = req.body[key];
//     }
//   });

//   await hotel.save();

//   res.status(200).json({
//     success: true,
//     data: room,
//     message: 'Room updated successfully'
//   });
// });

// // @desc    Delete room (Partner)
// // @route   DELETE /api/partner/hotels/:id/rooms/:roomId
// // @access  Private/Hotel_Partner
// exports.deleteRoom = catchAsync(async (req, res, next) => {
//   const hotel = await Hotel.findOne({
//     _id: req.params.id,
//     partner: req.user.id
//   });

//   if (!hotel) {
//     return next(new AppError('Hotel not found or you do not have permission', 404));
//   }

//   const room = hotel.rooms.id(req.params.roomId);
//   if (!room) {
//     return next(new AppError('Room not found', 404));
//   }

//   // Check for active bookings
//   const activeBookings = await Booking.findOne({
//     hotel: hotel._id,
//     roomType: room.type,
//     bookingStatus: { $in: ['confirmed', 'approved'] }
//   });

//   if (activeBookings) {
//     return next(new AppError('Cannot delete room with active bookings', 400));
//   }

//   hotel.rooms.pull(req.params.roomId);
//   await hotel.save();

//   res.status(200).json({
//     success: true,
//     message: 'Room deleted successfully'
//   });
// });

// // @desc    Get room availability (Partner)
// // @route   GET /api/partner/hotels/:id/rooms/availability
// // @access  Private/Hotel_Partner
// exports.getRoomAvailability = catchAsync(async (req, res, next) => {
//   const { startDate, endDate } = req.query;
  
//   const hotel = await Hotel.findOne({
//     _id: req.params.id,
//     partner: req.user.id
//   });

//   if (!hotel) {
//     return next(new AppError('Hotel not found or you do not have permission', 404));
//   }

//   if (!startDate || !endDate) {
//     return next(new AppError('Please provide start and end dates', 400));
//   }

//   const start = new Date(startDate);
//   const end = new Date(endDate);

//   // Get all bookings for this period
//   const bookings = await Booking.find({
//     hotel: hotel._id,
//     bookingType: 'hotel',
//     bookingStatus: { $in: ['confirmed', 'approved'] },
//     $or: [
//       {
//         'bookingDetails.startDate': { $lte: end },
//         'bookingDetails.endDate': { $gte: start }
//       }
//     ]
//   });

//   // Calculate availability for each room type
//   const availability = hotel.rooms.map(room => {
//     const bookedRooms = bookings.filter(b => b.roomType === room.type).length;
//     return {
//       roomType: room.type,
//       roomName: room.name,
//       totalRooms: room.totalRooms,
//       availableRooms: room.totalRooms - bookedRooms,
//       pricePerNight: room.pricePerNight,
//       isAvailable: (room.totalRooms - bookedRooms) > 0
//     };
//   });

//   res.status(200).json({
//     success: true,
//     data: {
//       hotel: hotel.name,
//       period: { start, end },
//       availability
//     }
//   });
// });

// // @desc    Get partner's hotel bookings
// // @route   GET /api/partner/hotels/:id/bookings
// // @access  Private/Hotel_Partner
// exports.getMyHotelBookings = catchAsync(async (req, res, next) => {
//   const { page = 1, limit = 10, status, startDate, endDate } = req.query;
  
//   const hotel = await Hotel.findOne({
//     _id: req.params.id,
//     partner: req.user.id
//   });

//   if (!hotel) {
//     return next(new AppError('Hotel not found or you do not have permission', 404));
//   }

//   const query = {
//     hotel: hotel._id,
//     bookingType: 'hotel'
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
//     hotel: hotel._id,
//     bookingType: 'hotel',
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
// // @route   PATCH /api/partner/hotels/:hotelId/bookings/:bookingId/status
// // @access  Private/Hotel_Partner
// exports.updateBookingStatus = catchAsync(async (req, res, next) => {
//   const { status } = req.body;
  
//   const hotel = await Hotel.findOne({
//     _id: req.params.hotelId,
//     partner: req.user.id
//   });

//   if (!hotel) {
//     return next(new AppError('Hotel not found or you do not have permission', 404));
//   }

//   const booking = await Booking.findOne({
//     _id: req.params.bookingId,
//     hotel: hotel._id,
//     bookingType: 'hotel'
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
//     booking.cancellationReason = 'Cancelled by hotel partner';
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
// // @route   GET /api/partner/hotels/dashboard/stats
// // @access  Private/Hotel_Partner
// exports.getDashboardStats = catchAsync(async (req, res, next) => {
//   const hotels = await Hotel.find({ partner: req.user.id });
//   const hotelIds = hotels.map(h => h._id);

//   const today = new Date();
//   const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
//   const startOfYear = new Date(today.getFullYear(), 0, 1);

//   const stats = await Booking.aggregate([
//     {
//       $match: {
//         hotel: { $in: hotelIds },
//         bookingType: 'hotel'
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
//       totalHotels: hotels.length,
//       activeHotels: hotels.filter(h => h.isActive).length,
//       verifiedHotels: hotels.filter(h => h.verified).length,
//       ...stats[0].overview[0] || { totalBookings: 0, totalRevenue: 0 },
//       monthlyRevenue: stats[0].monthlyRevenue[0]?.revenue || 0,
//       yearlyRevenue: stats[0].yearlyRevenue[0]?.revenue || 0,
//       recentActivity: stats[0].recentActivity || []
//     }
//   });
// });
const Hotel = require('../../models/Hotel');
const Booking = require('../../models/Booking');
const User = require('../../models/User');
const AppError = require('../../utils/AppError');
const catchAsync = require('../../utils/catchAsync');
const { uploadToCloudinary, deleteFromCloudinary } = require('../../config/cloudinary');

// @desc    Get partner's hotels (only their assigned hotels)
// @route   GET /api/partner/hotels
// @access  Private/Hotel_Partner
exports.getMyHotels = catchAsync(async (req, res, next) => {
  const { page = 1, limit = 10, status } = req.query;
  const skip = (page - 1) * limit;

  // Only show hotels assigned to this partner
  const query = { partner: req.user.id };
  if (status !== undefined) query.isActive = status === 'active';

  const hotels = await Hotel.find(query)
    .sort('-createdAt')
    .skip(skip)
    .limit(parseInt(limit));

  const total = await Hotel.countDocuments(query);

  // Get statistics for each hotel
  const hotelsWithStats = await Promise.all(
    hotels.map(async (hotel) => {
      const bookings = await Booking.countDocuments({
        hotel: hotel._id,
        bookingType: 'hotel'
      });

      const revenue = await Booking.aggregate([
        {
          $match: {
            hotel: hotel._id,
            bookingType: 'hotel',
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
        ...hotel.toObject(),
        stats: {
          totalBookings: bookings,
          totalRevenue: revenue[0]?.total || 0
        }
      };
    })
  );

  res.status(200).json({
    success: true,
    data: hotelsWithStats,
    pagination: {
      page: parseInt(page),
      limit: parseInt(limit),
      total,
      pages: Math.ceil(total / limit)
    }
  });
});

// @desc    Get single partner hotel (only if assigned to them)
// @route   GET /api/partner/hotels/:id
// @access  Private/Hotel_Partner
exports.getMyHotel = catchAsync(async (req, res, next) => {
  const hotel = await Hotel.findOne({
    _id: req.params.id,
    partner: req.user.id  // Critical: ensures partner only sees their hotel
  });

  if (!hotel) {
    return next(new AppError('Hotel not found or you do not have permission', 404));
  }

  // Get recent bookings for this hotel
  const recentBookings = await Booking.find({
    hotel: hotel._id,
    bookingType: 'hotel'
  })
    .populate('user', 'name email phone')
    .sort('-createdAt')
    .limit(10);

  // Get booking statistics
  const bookingStats = await Booking.aggregate([
    {
      $match: {
        hotel: hotel._id,
        bookingType: 'hotel'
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

  // Calculate occupancy rate
  const today = new Date();
  const totalRooms = hotel.rooms.reduce((sum, room) => sum + room.totalRooms, 0);
  
  const activeBookings = await Booking.countDocuments({
    hotel: hotel._id,
    bookingType: 'hotel',
    bookingStatus: { $in: ['confirmed', 'approved'] },
    'bookingDetails.startDate': { $lte: today },
    'bookingDetails.endDate': { $gte: today }
  });

  const occupancyRate = totalRooms > 0 ? (activeBookings / totalRooms) * 100 : 0;

  res.status(200).json({
    success: true,
    data: {
      hotel,
      recentBookings,
      bookingStats,
      occupancyRate: occupancyRate.toFixed(2),
      activeBookings,
      totalRooms
    }
  });
});

// @desc    Update partner hotel (only their assigned hotel)
// @route   PUT /api/partner/hotels/:id
// @access  Private/Hotel_Partner
exports.updateMyHotel = catchAsync(async (req, res, next) => {
  const hotel = await Hotel.findOne({
    _id: req.params.id,
    partner: req.user.id  // Critical: ensures partner only updates their hotel
  });

  if (!hotel) {
    return next(new AppError('Hotel not found or you do not have permission', 404));
  }

  // Fields partner can update (cannot change partner assignment)
  const allowedUpdates = [
    'description',
    'amenities',
    'contactInfo',
    'policies',
    'images',
    'featuredImage',
    'starRating',
    'location'
  ];

  const updates = {};
  Object.keys(req.body).forEach(key => {
    if (allowedUpdates.includes(key)) {
      updates[key] = req.body[key];
    }
  });

  updates.updatedBy = req.user.id;

  const updatedHotel = await Hotel.findByIdAndUpdate(
    req.params.id,
    updates,
    { new: true, runValidators: true }
  );

  res.status(200).json({
    success: true,
    data: updatedHotel,
    message: 'Hotel updated successfully'
  });
});

// @desc    Upload hotel images (Partner)
// @route   POST /api/partner/hotels/:id/images
// @access  Private/Hotel_Partner
exports.uploadImages = catchAsync(async (req, res, next) => {
  const hotel = await Hotel.findOne({
    _id: req.params.id,
    partner: req.user.id
  });

  if (!hotel) {
    return next(new AppError('Hotel not found or you do not have permission', 404));
  }

  const uploadedImages = [];

  // Handle featured image
  if (req.files && req.files.featuredImage) {
    const file = req.files.featuredImage[0];
    const result = await uploadToCloudinary(file.path, 'hotels/featured');
    hotel.featuredImage = {
      url: result.url,
      publicId: result.publicId
    };
    uploadedImages.push({ type: 'featured', ...result });
  }

  // Handle gallery images
  if (req.files && req.files.galleryImages) {
    const galleryImages = [];
    for (const file of req.files.galleryImages) {
      const result = await uploadToCloudinary(file.path, 'hotels/gallery');
      galleryImages.push({
        url: result.url,
        publicId: result.publicId
      });
      uploadedImages.push({ type: 'gallery', ...result });
    }
    hotel.images = [...(hotel.images || []), ...galleryImages];
  }

  await hotel.save();

  res.status(200).json({
    success: true,
    data: {
      featuredImage: hotel.featuredImage,
      images: hotel.images
    },
    uploaded: uploadedImages,
    message: 'Images uploaded successfully'
  });
});

// @desc    Delete hotel image (Partner)
// @route   DELETE /api/partner/hotels/:id/images/:imageId
// @access  Private/Hotel_Partner
exports.deleteImage = catchAsync(async (req, res, next) => {
  const hotel = await Hotel.findOne({
    _id: req.params.id,
    partner: req.user.id
  });

  if (!hotel) {
    return next(new AppError('Hotel not found or you do not have permission', 404));
  }

  const imageId = req.params.imageId;
  
  const imageIndex = hotel.images.findIndex(img => img._id.toString() === imageId);
  
  if (imageIndex === -1) {
    return next(new AppError('Image not found', 404));
  }

  const image = hotel.images[imageIndex];
  
  if (image.publicId) {
    await deleteFromCloudinary(image.publicId);
  }

  hotel.images.splice(imageIndex, 1);
  await hotel.save();

  res.status(200).json({
    success: true,
    message: 'Image deleted successfully'
  });
});

// @desc    Add room to hotel (Partner)
// @route   POST /api/partner/hotels/:id/rooms
// @access  Private/Hotel_Partner
exports.addRoom = catchAsync(async (req, res, next) => {
  const hotel = await Hotel.findOne({
    _id: req.params.id,
    partner: req.user.id
  });

  if (!hotel) {
    return next(new AppError('Hotel not found or you do not have permission', 404));
  }

  const { type, name, pricePerNight, capacity, totalRooms, amenities, description } = req.body;
  
  if (!type || !name || !pricePerNight || !capacity || !totalRooms) {
    return next(new AppError('Please provide all required room fields', 400));
  }

  const newRoom = {
    type,
    name,
    description,
    pricePerNight,
    capacity,
    amenities: amenities || [],
    totalRooms,
    availableRooms: totalRooms,
    isActive: true
  };

  hotel.rooms.push(newRoom);
  await hotel.save();

  const addedRoom = hotel.rooms[hotel.rooms.length - 1];

  res.status(201).json({
    success: true,
    data: addedRoom,
    message: 'Room added successfully'
  });
});

// @desc    Update room (Partner)
// @route   PUT /api/partner/hotels/:id/rooms/:roomId
// @access  Private/Hotel_Partner
exports.updateRoom = catchAsync(async (req, res, next) => {
  const hotel = await Hotel.findOne({
    _id: req.params.id,
    partner: req.user.id
  });

  if (!hotel) {
    return next(new AppError('Hotel not found or you do not have permission', 404));
  }

  const room = hotel.rooms.id(req.params.roomId);
  if (!room) {
    return next(new AppError('Room not found', 404));
  }

  // Check if room has active bookings before updating total rooms
  if (req.body.totalRooms !== undefined) {
    const activeBookings = await Booking.countDocuments({
      hotel: hotel._id,
      roomType: room.type,
      bookingStatus: { $in: ['confirmed', 'approved'] },
      'bookingDetails.startDate': { $lte: new Date() },
      'bookingDetails.endDate': { $gte: new Date() }
    });

    if (activeBookings > req.body.totalRooms) {
      return next(new AppError('Cannot reduce room count below active bookings', 400));
    }

    const bookedRooms = room.totalRooms - room.availableRooms;
    room.availableRooms = req.body.totalRooms - bookedRooms;
  }

  const allowedUpdates = ['name', 'description', 'pricePerNight', 'amenities', 'isActive'];
  
  Object.keys(req.body).forEach(key => {
    if (allowedUpdates.includes(key)) {
      room[key] = req.body[key];
    }
  });

  await hotel.save();

  res.status(200).json({
    success: true,
    data: room,
    message: 'Room updated successfully'
  });
});

// @desc    Delete room (Partner)
// @route   DELETE /api/partner/hotels/:id/rooms/:roomId
// @access  Private/Hotel_Partner
exports.deleteRoom = catchAsync(async (req, res, next) => {
  const hotel = await Hotel.findOne({
    _id: req.params.id,
    partner: req.user.id
  });

  if (!hotel) {
    return next(new AppError('Hotel not found or you do not have permission', 404));
  }

  const room = hotel.rooms.id(req.params.roomId);
  if (!room) {
    return next(new AppError('Room not found', 404));
  }

  // Check for active bookings
  const activeBookings = await Booking.findOne({
    hotel: hotel._id,
    roomType: room.type,
    bookingStatus: { $in: ['confirmed', 'approved'] }
  });

  if (activeBookings) {
    return next(new AppError('Cannot delete room with active bookings', 400));
  }

  hotel.rooms.pull(req.params.roomId);
  await hotel.save();

  res.status(200).json({
    success: true,
    message: 'Room deleted successfully'
  });
});

// @desc    Get room availability (Partner)
// @route   GET /api/partner/hotels/:id/rooms/availability
// @access  Private/Hotel_Partner
exports.getRoomAvailability = catchAsync(async (req, res, next) => {
  const { startDate, endDate } = req.query;
  
  const hotel = await Hotel.findOne({
    _id: req.params.id,
    partner: req.user.id
  });

  if (!hotel) {
    return next(new AppError('Hotel not found or you do not have permission', 404));
  }

  if (!startDate || !endDate) {
    return next(new AppError('Please provide start and end dates', 400));
  }

  const start = new Date(startDate);
  const end = new Date(endDate);

  // Get all bookings for this period
  const bookings = await Booking.find({
    hotel: hotel._id,
    bookingType: 'hotel',
    bookingStatus: { $in: ['confirmed', 'approved'] },
    $or: [
      {
        'bookingDetails.startDate': { $lte: end },
        'bookingDetails.endDate': { $gte: start }
      }
    ]
  });

  // Calculate availability for each room type
  const availability = hotel.rooms.map(room => {
    const bookedRooms = bookings.filter(b => b.roomType === room.type).length;
    return {
      roomType: room.type,
      roomName: room.name,
      totalRooms: room.totalRooms,
      availableRooms: room.totalRooms - bookedRooms,
      pricePerNight: room.pricePerNight,
      isAvailable: (room.totalRooms - bookedRooms) > 0
    };
  });

  res.status(200).json({
    success: true,
    data: {
      hotel: hotel.name,
      period: { start, end },
      availability
    }
  });
});

// @desc    Get partner's hotel bookings (only their hotel)
// @route   GET /api/partner/hotels/:id/bookings
// @access  Private/Hotel_Partner
exports.getMyHotelBookings = catchAsync(async (req, res, next) => {
  const { page = 1, limit = 10, status, startDate, endDate } = req.query;
  
  const hotel = await Hotel.findOne({
    _id: req.params.id,
    partner: req.user.id
  });

  if (!hotel) {
    return next(new AppError('Hotel not found or you do not have permission', 404));
  }

  const query = {
    hotel: hotel._id,
    bookingType: 'hotel'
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
    hotel: hotel._id,
    bookingType: 'hotel',
    bookingStatus: { $in: ['confirmed', 'approved'] },
    'bookingDetails.startDate': { $gte: new Date() }
  })
    .populate('user', 'name email')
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

// @desc    Update booking status (Partner - limited)
// @route   PATCH /api/partner/hotels/:hotelId/bookings/:bookingId/status
// @access  Private/Hotel_Partner
exports.updateBookingStatus = catchAsync(async (req, res, next) => {
  const { status } = req.body;
  
  const hotel = await Hotel.findOne({
    _id: req.params.hotelId,
    partner: req.user.id
  });

  if (!hotel) {
    return next(new AppError('Hotel not found or you do not have permission', 404));
  }

  const booking = await Booking.findOne({
    _id: req.params.bookingId,
    hotel: hotel._id,
    bookingType: 'hotel'
  });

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
    booking.cancellationReason = 'Cancelled by hotel partner';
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
// @route   GET /api/partner/hotels/dashboard/stats
// @access  Private/Hotel_Partner
exports.getDashboardStats = catchAsync(async (req, res, next) => {
  const hotels = await Hotel.find({ partner: req.user.id });
  const hotelIds = hotels.map(h => h._id);

  const today = new Date();
  const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
  const startOfYear = new Date(today.getFullYear(), 0, 1);

  const stats = await Booking.aggregate([
    {
      $match: {
        hotel: { $in: hotelIds },
        bookingType: 'hotel'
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
        recentActivity: [
          {
            $sort: { createdAt: -1 }
          },
          {
            $limit: 10
          },
          {
            $project: {
              bookingId: 1,
              bookingStatus: 1,
              finalAmount: 1,
              createdAt: 1
            }
          }
        ]
      }
    }
  ]);

  res.status(200).json({
    success: true,
    data: {
      totalHotels: hotels.length,
      activeHotels: hotels.filter(h => h.isActive).length,
      verifiedHotels: hotels.filter(h => h.verified).length,
      ...stats[0].overview[0] || { totalBookings: 0, totalRevenue: 0, pendingBookings: 0, confirmedBookings: 0, completedBookings: 0 },
      monthlyRevenue: stats[0].monthlyRevenue[0]?.revenue || 0,
      yearlyRevenue: stats[0].yearlyRevenue[0]?.revenue || 0,
      recentActivity: stats[0].recentActivity || []
    }
  });
});