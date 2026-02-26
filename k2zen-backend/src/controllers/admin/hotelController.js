const Hotel = require('../../models/Hotel');
const User = require('../../models/User');
const Booking = require('../../models/Booking');
const AppError = require('../../utils/AppError');
const catchAsync = require('../../utils/catchAsync');
const { uploadToCloudinary, deleteFromCloudinary } = require('../../config/cloudinary');
const emailService = require('../../utils/emailService');

// @desc    Get all hotels with filters
// @route   GET /api/admin/hotels
// @access  Private/Admin
exports.getAllHotels = catchAsync(async (req, res, next) => {
  const {
    page = 1,
    limit = 10,
    search,
    status,
    verified,
    city,
    minPrice,
    maxPrice,
    starRating,
    amenities,
    sortBy = '-createdAt'
  } = req.query;
  
  const skip = (page - 1) * limit;
  const query = {};

  // Search
  if (search) {
    query.$or = [
      { name: { $regex: search, $options: 'i' } },
      { description: { $regex: search, $options: 'i' } },
      { 'location.city': { $regex: search, $options: 'i' } },
      { 'location.address': { $regex: search, $options: 'i' } }
    ];
  }

  // Filters
  if (status !== undefined) query.isActive = status === 'active';
  if (verified !== undefined) query.verified = verified === 'true';
  if (city) query['location.city'] = { $regex: city, $options: 'i' };
  if (starRating) query.starRating = Number(starRating);
  
  // Price range for rooms
  if (minPrice || maxPrice) {
    query['rooms.pricePerNight'] = {};
    if (minPrice) query['rooms.pricePerNight'].$gte = Number(minPrice);
    if (maxPrice) query['rooms.pricePerNight'].$lte = Number(maxPrice);
  }

  // Amenities filter
  if (amenities) {
    const amenitiesList = amenities.split(',');
    query.amenities = { $all: amenitiesList };
  }

  const hotels = await Hotel.find(query)
    .populate('partner', 'name email phone partnerDetails')
    .populate('createdBy', 'name email')
    .populate('updatedBy', 'name email')
    .sort(sortBy)
    .skip(skip)
    .limit(parseInt(limit));

  const total = await Hotel.countDocuments(query);

  // Get statistics
  const stats = await Hotel.aggregate([
    {
      $match: query
    },
    {
      $group: {
        _id: null,
        totalHotels: { $sum: 1 },
        verifiedHotels: { $sum: { $cond: ['$verified', 1, 0] } },
        avgRating: { $avg: '$rating' },
        totalBookings: { $sum: '$bookingCount' }
      }
    }
  ]);

  // Get cities list
  const cities = await Hotel.distinct('location.city');

  res.status(200).json({
    success: true,
    data: hotels,
    stats: stats[0] || {},
    filters: {
      cities,
      starRatings: [1, 2, 3, 4, 5]
    },
    pagination: {
      page: parseInt(page),
      limit: parseInt(limit),
      total,
      pages: Math.ceil(total / limit)
    }
  });
});

// @desc    Get single hotel
// @route   GET /api/admin/hotels/:id
// @access  Private/Admin
exports.getHotel = catchAsync(async (req, res, next) => {
  const hotel = await Hotel.findById(req.params.id)
    .populate('partner', 'name email phone partnerDetails')
    .populate('createdBy', 'name email')
    .populate('updatedBy', 'name email');

  if (!hotel) {
    return next(new AppError('Hotel not found', 404));
  }

  // Get recent bookings
  const recentBookings = await Booking.find({
    hotel: hotel._id,
    bookingType: 'hotel'
  })
    .populate('user', 'name email')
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
  const totalRooms = hotel.rooms.reduce((sum, room) => sum + room.totalRooms, 0);
  const today = new Date();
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
      totalRooms,
      activeBookings
    }
  });
});

// @desc    Create new hotel
// @route   POST /api/admin/hotels
// @access  Private/Admin
exports.createHotel = catchAsync(async (req, res, next) => {
  const hotelData = {
    ...req.body,
    createdBy: req.user.id
  };

  // Generate slug
  if (hotelData.name) {
    hotelData.slug = hotelData.name
      .toLowerCase()
      .replace(/[^a-zA-Z0-9]/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '');
  }

  // If partner is not provided, use the current user if they're a hotel partner
  if (!hotelData.partner && req.user.role === 'hotel_partner') {
    hotelData.partner = req.user.id;
  }

  const hotel = await Hotel.create(hotelData);

  // Update partner's verified status if applicable
  if (hotel.partner) {
    await User.findByIdAndUpdate(hotel.partner, {
      'partnerDetails.verified': true
    });
  }

  res.status(201).json({
    success: true,
    data: hotel,
    message: 'Hotel created successfully'
  });
});

// @desc    Update hotel
// @route   PUT /api/admin/hotels/:id
// @access  Private/Admin
exports.updateHotel = catchAsync(async (req, res, next) => {
  const hotel = await Hotel.findById(req.params.id);

  if (!hotel) {
    return next(new AppError('Hotel not found', 404));
  }

  // Update slug if name changed
  if (req.body.name && req.body.name !== hotel.name) {
    req.body.slug = req.body.name
      .toLowerCase()
      .replace(/[^a-zA-Z0-9]/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '');
  }

  req.body.updatedBy = req.user.id;

  const updatedHotel = await Hotel.findByIdAndUpdate(
    req.params.id,
    req.body,
    {
      new: true,
      runValidators: true
    }
  );

  res.status(200).json({
    success: true,
    data: updatedHotel,
    message: 'Hotel updated successfully'
  });
});

// @desc    Delete hotel
// @route   DELETE /api/admin/hotels/:id
// @access  Private/Admin
exports.deleteHotel = catchAsync(async (req, res, next) => {
  const hotel = await Hotel.findById(req.params.id);

  if (!hotel) {
    return next(new AppError('Hotel not found', 404));
  }

  // Check for active bookings
  const activeBookings = await Booking.findOne({
    hotel: hotel._id,
    bookingStatus: { $in: ['pending', 'confirmed', 'approved'] }
  });

  if (activeBookings) {
    return next(new AppError('Cannot delete hotel with active bookings', 400));
  }

  // Delete images from cloudinary
  if (hotel.images && hotel.images.length > 0) {
    for (const image of hotel.images) {
      if (image.publicId) {
        await deleteFromCloudinary(image.publicId).catch(console.error);
      }
    }
  }

  await hotel.deleteOne();

  res.status(200).json({
    success: true,
    message: 'Hotel deleted successfully'
  });
});

// @desc    Upload hotel images
// @route   POST /api/admin/hotels/:id/images
// @access  Private/Admin
exports.uploadImages = catchAsync(async (req, res, next) => {
  const hotel = await Hotel.findById(req.params.id);

  if (!hotel) {
    return next(new AppError('Hotel not found', 404));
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

// @desc    Delete hotel image
// @route   DELETE /api/admin/hotels/:id/images/:imageId
// @access  Private/Admin
exports.deleteImage = catchAsync(async (req, res, next) => {
  const hotel = await Hotel.findById(req.params.id);

  if (!hotel) {
    return next(new AppError('Hotel not found', 404));
  }

  const imageId = req.params.imageId;
  
  // Find and remove image
  const imageIndex = hotel.images.findIndex(img => img._id.toString() === imageId);
  
  if (imageIndex === -1) {
    return next(new AppError('Image not found', 404));
  }

  const image = hotel.images[imageIndex];
  
  // Delete from cloudinary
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

// @desc    Add room to hotel
// @route   POST /api/admin/hotels/:id/rooms
// @access  Private/Admin
exports.addRoom = catchAsync(async (req, res, next) => {
  const hotel = await Hotel.findById(req.params.id);

  if (!hotel) {
    return next(new AppError('Hotel not found', 404));
  }

  // Validate room data
  const { type, name, pricePerNight, capacity, totalRooms } = req.body;
  
  if (!type || !name || !pricePerNight || !capacity || !totalRooms) {
    return next(new AppError('Please provide all required room fields', 400));
  }

  const newRoom = {
    ...req.body,
    availableRooms: totalRooms // Initially all rooms are available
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

// @desc    Update room
// @route   PUT /api/admin/hotels/:id/rooms/:roomId
// @access  Private/Admin
exports.updateRoom = catchAsync(async (req, res, next) => {
  const hotel = await Hotel.findById(req.params.id);

  if (!hotel) {
    return next(new AppError('Hotel not found', 404));
  }

  const room = hotel.rooms.id(req.params.roomId);
  if (!room) {
    return next(new AppError('Room not found', 404));
  }

  // Check if room has active bookings before updating availability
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

    // Update available rooms
    const bookedRooms = room.totalRooms - room.availableRooms;
    room.availableRooms = req.body.totalRooms - bookedRooms;
  }

  Object.assign(room, req.body);
  await hotel.save();

  res.status(200).json({
    success: true,
    data: room,
    message: 'Room updated successfully'
  });
});

// @desc    Delete room
// @route   DELETE /api/admin/hotels/:id/rooms/:roomId
// @access  Private/Admin
exports.deleteRoom = catchAsync(async (req, res, next) => {
  const hotel = await Hotel.findById(req.params.id);

  if (!hotel) {
    return next(new AppError('Hotel not found', 404));
  }

  const room = hotel.rooms.id(req.params.roomId);
  if (!room) {
    return next(new AppError('Room not found', 404));
  }

  // Check for active bookings for this room type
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

// @desc    Get room availability
// @route   GET /api/admin/hotels/:id/rooms/availability
// @access  Private/Admin
exports.getRoomAvailability = catchAsync(async (req, res, next) => {
  const { startDate, endDate } = req.query;
  
  const hotel = await Hotel.findById(req.params.id);

  if (!hotel) {
    return next(new AppError('Hotel not found', 404));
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

// @desc    Monitor hotel bookings
// @route   GET /api/admin/hotels/:id/bookings
// @access  Private/Admin
exports.getHotelBookings = catchAsync(async (req, res, next) => {
  const { page = 1, limit = 10, status, startDate, endDate } = req.query;
  
  const hotel = await Hotel.findById(req.params.id);

  if (!hotel) {
    return next(new AppError('Hotel not found', 404));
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

  // Get booking statistics
  const stats = await Booking.aggregate([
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

// @desc    Verify hotel
// @route   PATCH /api/admin/hotels/:id/verify
// @access  Private/Admin
exports.verifyHotel = catchAsync(async (req, res, next) => {
  const hotel = await Hotel.findById(req.params.id).populate('partner');

  if (!hotel) {
    return next(new AppError('Hotel not found', 404));
  }

  hotel.verified = true;
  hotel.verifiedBy = req.user.id;
  hotel.verifiedAt = Date.now();
  await hotel.save();

  // Update partner status
  if (hotel.partner) {
    await User.findByIdAndUpdate(hotel.partner._id, {
      'partnerDetails.verified': true
    });

    // Send notification email
    try {
      await emailService.sendEmail({
        email: hotel.partner.email,
        subject: 'Your Hotel Has Been Verified!',
        html: `
          <h1>Hotel Verified Successfully</h1>
          <p>Dear ${hotel.partner.name},</p>
          <p>Congratulations! Your hotel "${hotel.name}" has been verified by our admin team.</p>
          <p>Your hotel is now live and can be booked by customers.</p>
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
    message: 'Hotel verified successfully'
  });
});

// @desc    Get hotel statistics
// @route   GET /api/admin/hotels/stats
// @access  Private/Admin
exports.getHotelStats = catchAsync(async (req, res, next) => {
  const stats = await Hotel.aggregate([
    {
      $facet: {
        overview: [
          {
            $group: {
              _id: null,
              totalHotels: { $sum: 1 },
              verifiedHotels: { $sum: { $cond: ['$verified', 1, 0] } },
              activeHotels: { $sum: { $cond: ['$isActive', 1, 0] } },
              avgRating: { $avg: '$rating' },
              totalBookings: { $sum: '$bookingCount' }
            }
          }
        ],
        byCity: [
          {
            $group: {
              _id: '$location.city',
              count: { $sum: 1 },
              avgRating: { $avg: '$rating' },
              totalBookings: { $sum: '$bookingCount' }
            }
          },
          { $sort: { count: -1 } }
        ],
        byStarRating: [
          {
            $group: {
              _id: '$starRating',
              count: { $sum: 1 },
              avgPrice: { $avg: { $avg: '$rooms.pricePerNight' } }
            }
          },
          { $sort: { _id: 1 } }
        ],
        topHotels: [
          {
            $match: { bookingCount: { $gt: 0 } }
          },
          {
            $sort: { bookingCount: -1, rating: -1 }
          },
          {
            $limit: 10
          },
          {
            $project: {
              name: 1,
              location: 1,
              starRating: 1,
              bookingCount: 1,
              rating: 1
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
        bookingType: 'hotel',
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