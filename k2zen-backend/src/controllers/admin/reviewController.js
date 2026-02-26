const Review = require('../../models/Review');
const User = require('../../models/User');
const Package = require('../../models/Package');
const Hotel = require('../../models/Hotel');
const Car = require('../../models/Car');
const AppError = require('../../utils/AppError');
const catchAsync = require('../../utils/catchAsync');
const emailService = require('../../utils/emailService');

// @desc    Get all reviews
// @route   GET /api/admin/reviews
// @access  Private/Admin
exports.getAllReviews = catchAsync(async (req, res, next) => {
  const {
    page = 1,
    limit = 10,
    status,
    type,
    rating,
    search,
    sortBy = '-createdAt'
  } = req.query;
  
  const skip = (page - 1) * limit;
  const query = {};

  // Filters
  if (status) query.status = status;
  if (type) query.reviewType = type;
  if (rating) query.rating = Number(rating);

  // Search
  if (search) {
    const users = await User.find({
      name: { $regex: search, $options: 'i' }
    }).select('_id');
    
    const userIds = users.map(u => u._id);

    query.$or = [
      { comment: { $regex: search, $options: 'i' } },
      { title: { $regex: search, $options: 'i' } },
      { user: { $in: userIds } }
    ];
  }

  const reviews = await Review.find(query)
    .populate('user', 'name email profileImage')
    .populate('itemId')
    .populate('response.respondedBy', 'name email')
    .sort(sortBy)
    .skip(skip)
    .limit(parseInt(limit));

  const total = await Review.countDocuments(query);

  // Get statistics
  const stats = await Review.aggregate([
    {
      $match: query
    },
    {
      $group: {
        _id: '$status',
        count: { $sum: 1 },
        avgRating: { $avg: '$rating' }
      }
    }
  ]);

  // Get overall rating distribution
  const ratingDistribution = await Review.aggregate([
    {
      $group: {
        _id: '$rating',
        count: { $sum: 1 }
      }
    },
    { $sort: { _id: 1 } }
  ]);

  res.status(200).json({
    success: true,
    data: reviews,
    stats: {
      byStatus: stats,
      ratingDistribution
    },
    pagination: {
      page: parseInt(page),
      limit: parseInt(limit),
      total,
      pages: Math.ceil(total / limit)
    }
  });
});

// @desc    Get single review
// @route   GET /api/admin/reviews/:id
// @access  Private/Admin
exports.getReview = catchAsync(async (req, res, next) => {
  const review = await Review.findById(req.params.id)
    .populate('user', 'name email profileImage')
    .populate('itemId')
    .populate('response.respondedBy', 'name email');

  if (!review) {
    return next(new AppError('Review not found', 404));
  }

  // Get user's other reviews
  const userReviews = await Review.find({
    user: review.user._id,
    _id: { $ne: review._id }
  })
    .limit(5)
    .sort('-createdAt');

  res.status(200).json({
    success: true,
    data: {
      review,
      userReviews
    }
  });
});

// @desc    Update review status
// @route   PATCH /api/admin/reviews/:id/status
// @access  Private/Admin
exports.updateReviewStatus = catchAsync(async (req, res, next) => {
  const { status, reason } = req.body;
  
  const review = await Review.findById(req.params.id)
    .populate('user')
    .populate('itemId');

  if (!review) {
    return next(new AppError('Review not found', 404));
  }

  const oldStatus = review.status;
  review.status = status;
  
  if (status === 'approved') {
    review.verified = true;
  }

  await review.save();

  // Update item's average rating
  if (status === 'approved' && oldStatus !== 'approved') {
    const Model = review.reviewType === 'package' ? Package :
                  review.reviewType === 'hotel' ? Hotel : Car;
    
    const stats = await Review.aggregate([
      {
        $match: {
          itemId: review.itemId._id,
          status: 'approved'
        }
      },
      {
        $group: {
          _id: null,
          avgRating: { $avg: '$rating' },
          count: { $sum: 1 }
        }
      }
    ]);

    await Model.findByIdAndUpdate(review.itemId._id, {
      rating: stats[0]?.avgRating || 0,
      reviewCount: stats[0]?.count || 0
    });
  }

  // Send notification to user
  try {
    if (status === 'approved') {
      await emailService.sendEmail({
        email: review.user.email,
        subject: 'Your Review Has Been Published',
        html: `
          <h1>Review Published</h1>
          <p>Dear ${review.user.name},</p>
          <p>Your review has been approved and is now live on our website.</p>
          <p>Thank you for sharing your experience!</p>
          <br>
          <p>Best regards,</p>
          <p>K2Zen Adventure Team</p>
        `
      });
    } else if (status === 'rejected') {
      await emailService.sendEmail({
        email: review.user.email,
        subject: 'Update on Your Review',
        html: `
          <h1>Review Status Update</h1>
          <p>Dear ${review.user.name},</p>
          <p>We have reviewed your submission. Unfortunately, it does not meet our guidelines.</p>
          ${reason ? `<p><strong>Reason:</strong> ${reason}</p>` : ''}
          <p>Please feel free to submit a new review.</p>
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
    data: review,
    message: `Review ${status} successfully`
  });
});

// @desc    Respond to review
// @route   POST /api/admin/reviews/:id/respond
// @access  Private/Admin
exports.respondToReview = catchAsync(async (req, res, next) => {
  const { response } = req.body;
  
  const review = await Review.findById(req.params.id)
    .populate('user');

  if (!review) {
    return next(new AppError('Review not found', 404));
  }

  review.response = {
    text: response,
    respondedBy: req.user.id,
    respondedAt: Date.now()
  };

  await review.save();

  // Send notification to user
  try {
    await emailService.sendEmail({
      email: review.user.email,
      subject: 'Response to Your Review',
      html: `
        <h1>Review Response</h1>
        <p>Dear ${review.user.name},</p>
        <p>We have responded to your review:</p>
        <div style="background-color: #f5f5f5; padding: 15px; border-radius: 5px; margin: 10px 0;">
          <p><strong>Your Review:</strong> ${review.comment}</p>
          <p><strong>Our Response:</strong> ${response}</p>
        </div>
        <p>Thank you for your feedback!</p>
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
    data: review,
    message: 'Response added successfully'
  });
});

// @desc    Delete review
// @route   DELETE /api/admin/reviews/:id
// @access  Private/Admin
exports.deleteReview = catchAsync(async (req, res, next) => {
  const review = await Review.findById(req.params.id);

  if (!review) {
    return next(new AppError('Review not found', 404));
  }

  await review.deleteOne();

  // Update item's average rating
  const Model = review.reviewType === 'package' ? Package :
                review.reviewType === 'hotel' ? Hotel : Car;
  
  const stats = await Review.aggregate([
    {
      $match: {
        itemId: review.itemId,
        status: 'approved'
      }
    },
    {
      $group: {
        _id: null,
        avgRating: { $avg: '$rating' },
        count: { $sum: 1 }
      }
    }
  ]);

  await Model.findByIdAndUpdate(review.itemId, {
    rating: stats[0]?.avgRating || 0,
    reviewCount: stats[0]?.count || 0
  });

  res.status(200).json({
    success: true,
    message: 'Review deleted successfully'
  });
});

// @desc    Bulk update reviews status
// @route   POST /api/admin/reviews/bulk-update
// @access  Private/Admin
exports.bulkUpdate = catchAsync(async (req, res, next) => {
  const { reviewIds, status, reason } = req.body;

  if (!reviewIds || !reviewIds.length) {
    return next(new AppError('Please select reviews to update', 400));
  }

  const result = await Review.updateMany(
    { _id: { $in: reviewIds } },
    { 
      $set: { 
        status,
        ...(status === 'rejected' && { rejectionReason: reason })
      } 
    }
  );

  // Recalculate averages for affected items
  const reviews = await Review.find({ _id: { $in: reviewIds } });
  const itemIds = [...new Set(reviews.map(r => r.itemId.toString()))];

  for (const itemId of itemIds) {
    const itemReviews = reviews.filter(r => r.itemId.toString() === itemId);
    const reviewType = itemReviews[0].reviewType;
    
    const Model = reviewType === 'package' ? Package :
                  reviewType === 'hotel' ? Hotel : Car;
    
    const stats = await Review.aggregate([
      {
        $match: {
          itemId: mongoose.Types.ObjectId(itemId),
          status: 'approved'
        }
      },
      {
        $group: {
          _id: null,
          avgRating: { $avg: '$rating' },
          count: { $sum: 1 }
        }
      }
    ]);

    await Model.findByIdAndUpdate(itemId, {
      rating: stats[0]?.avgRating || 0,
      reviewCount: stats[0]?.count || 0
    });
  }

  res.status(200).json({
    success: true,
    data: result,
    message: `Updated ${result.modifiedCount} reviews successfully`
  });
});

// @desc    Get review statistics
// @route   GET /api/admin/reviews/stats
// @access  Private/Admin
exports.getReviewStats = catchAsync(async (req, res, next) => {
  const stats = await Review.aggregate([
    {
      $facet: {
        overview: [
          {
            $group: {
              _id: null,
              totalReviews: { $sum: 1 },
              approvedReviews: {
                $sum: { $cond: [{ $eq: ['$status', 'approved'] }, 1, 0] }
              },
              pendingReviews: {
                $sum: { $cond: [{ $eq: ['$status', 'pending'] }, 1, 0] }
              },
              rejectedReviews: {
                $sum: { $cond: [{ $eq: ['$status', 'rejected'] }, 1, 0] }
              },
              avgRating: { $avg: '$rating' }
            }
          }
        ],
        byType: [
          {
            $group: {
              _id: '$reviewType',
              count: { $sum: 1 },
              avgRating: { $avg: '$rating' }
            }
          }
        ],
        byRating: [
          {
            $group: {
              _id: '$rating',
              count: { $sum: 1 }
            }
          },
          { $sort: { _id: 1 } }
        ],
        byMonth: [
          {
            $group: {
              _id: {
                year: { $year: '$createdAt' },
                month: { $month: '$createdAt' }
              },
              count: { $sum: 1 },
              avgRating: { $avg: '$rating' }
            }
          },
          { $sort: { '_id.year': -1, '_id.month': -1 } },
          { $limit: 12 }
        ],
        topReviewedItems: [
          {
            $match: { status: 'approved' }
          },
          {
            $group: {
              _id: {
                itemId: '$itemId',
                type: '$reviewType'
              },
              count: { $sum: 1 },
              avgRating: { $avg: '$rating' }
            }
          },
          { $sort: { count: -1 } },
          { $limit: 10 }
        ]
      }
    }
  ]);

  res.status(200).json({
    success: true,
    data: stats[0]
  });
});