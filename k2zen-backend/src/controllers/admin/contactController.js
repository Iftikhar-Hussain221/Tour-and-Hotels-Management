const Contact = require('../../models/Contact');
const User = require('../../models/User');
const AppError = require('../../utils/AppError');
const catchAsync = require('../../utils/catchAsync');
const emailService = require('../../utils/emailService');

// @desc    Get all contact messages
// @route   GET /api/admin/contacts
// @access  Private/Admin
exports.getAllContacts = catchAsync(async (req, res, next) => {
  const {
    page = 1,
    limit = 10,
    status,
    priority,
    search,
    sortBy = '-createdAt'
  } = req.query;
  
  const skip = (page - 1) * limit;
  const query = {};

  // Filters
  if (status) query.status = status;
  if (priority) query.priority = priority;

  // Search
  if (search) {
    query.$or = [
      { name: { $regex: search, $options: 'i' } },
      { email: { $regex: search, $options: 'i' } },
      { subject: { $regex: search, $options: 'i' } },
      { message: { $regex: search, $options: 'i' } }
    ];
  }

  const contacts = await Contact.find(query)
    .populate('user', 'name email')
    .populate('assignedTo', 'name email')
    .populate('resolvedBy', 'name email')
    .populate('replies.repliedBy', 'name email')
    .sort(sortBy)
    .skip(skip)
    .limit(parseInt(limit));

  const total = await Contact.countDocuments(query);

  // Get statistics
  const stats = await Contact.aggregate([
    {
      $group: {
        _id: '$status',
        count: { $sum: 1 },
        urgentCount: {
          $sum: { $cond: [{ $eq: ['$priority', 'urgent'] }, 1, 0] }
        }
      }
    }
  ]);

  // Get priority distribution
  const priorityStats = await Contact.aggregate([
    {
      $group: {
        _id: '$priority',
        count: { $sum: 1 }
      }
    }
  ]);

  res.status(200).json({
    success: true,
    data: contacts,
    stats: {
      byStatus: stats,
      byPriority: priorityStats
    },
    pagination: {
      page: parseInt(page),
      limit: parseInt(limit),
      total,
      pages: Math.ceil(total / limit)
    }
  });
});

// @desc    Get single contact message
// @route   GET /api/admin/contacts/:id
// @access  Private/Admin
exports.getContact = catchAsync(async (req, res, next) => {
  const contact = await Contact.findById(req.params.id)
    .populate('user', 'name email phone')
    .populate('assignedTo', 'name email')
    .populate('resolvedBy', 'name email')
    .populate('replies.repliedBy', 'name email');

  if (!contact) {
    return next(new AppError('Contact message not found', 404));
  }

  res.status(200).json({
    success: true,
    data: contact
  });
});

// @desc    Update contact status
// @route   PATCH /api/admin/contacts/:id/status
// @access  Private/Admin
exports.updateStatus = catchAsync(async (req, res, next) => {
  const { status } = req.body;
  
  const contact = await Contact.findById(req.params.id);

  if (!contact) {
    return next(new AppError('Contact message not found', 404));
  }

  contact.status = status;
  
  if (status === 'resolved') {
    contact.resolvedAt = Date.now();
    contact.resolvedBy = req.user.id;
  }

  await contact.save();

  // Send notification if resolved
  if (status === 'resolved') {
    try {
      await emailService.sendEmail({
        email: contact.email,
        subject: 'Your Inquiry Has Been Resolved',
        html: `
          <h1>Inquiry Resolved</h1>
          <p>Dear ${contact.name},</p>
          <p>Your inquiry regarding "${contact.subject}" has been marked as resolved.</p>
          <p>If you have any further questions, please don't hesitate to contact us.</p>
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
    data: contact,
    message: `Status updated to ${status}`
  });
});

// @desc    Update contact priority
// @route   PATCH /api/admin/contacts/:id/priority
// @access  Private/Admin
exports.updatePriority = catchAsync(async (req, res, next) => {
  const { priority } = req.body;
  
  const contact = await Contact.findById(req.params.id);

  if (!contact) {
    return next(new AppError('Contact message not found', 404));
  }

  contact.priority = priority;
  await contact.save();

  res.status(200).json({
    success: true,
    data: contact,
    message: `Priority updated to ${priority}`
  });
});

// @desc    Assign contact to admin
// @route   PATCH /api/admin/contacts/:id/assign
// @access  Private/Admin
exports.assignContact = catchAsync(async (req, res, next) => {
  const { assignedTo } = req.body;
  
  const contact = await Contact.findById(req.params.id);
  const admin = await User.findById(assignedTo);

  if (!contact) {
    return next(new AppError('Contact message not found', 404));
  }

  if (!admin || admin.role !== 'admin') {
    return next(new AppError('Invalid admin user', 400));
  }

  contact.assignedTo = assignedTo;
  await contact.save();

  // Notify assigned admin
  try {
    await emailService.sendEmail({
      email: admin.email,
      subject: 'New Inquiry Assigned to You',
      html: `
        <h1>Inquiry Assignment</h1>
        <p>Dear ${admin.name},</p>
        <p>A new inquiry has been assigned to you:</p>
        <ul>
          <li><strong>From:</strong> ${contact.name}</li>
          <li><strong>Subject:</strong> ${contact.subject}</li>
          <li><strong>Priority:</strong> ${contact.priority}</li>
        </ul>
        <p>Please respond to this inquiry as soon as possible.</p>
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
    data: contact,
    message: 'Contact assigned successfully'
  });
});

// @desc    Reply to contact
// @route   POST /api/admin/contacts/:id/reply
// @access  Private/Admin
exports.replyToContact = catchAsync(async (req, res, next) => {
  const { message } = req.body;
  
  const contact = await Contact.findById(req.params.id);

  if (!contact) {
    return next(new AppError('Contact message not found', 404));
  }

  // Add reply
  contact.replies.push({
    message,
    repliedBy: req.user.id,
    repliedAt: Date.now()
  });

  // Update status to in_progress if it's new
  if (contact.status === 'new') {
    contact.status = 'in_progress';
  }

  await contact.save();

  // Send reply via email
  try {
    await emailService.sendEmail({
      email: contact.email,
      subject: `Re: ${contact.subject}`,
      html: `
        <h1>Response to Your Inquiry</h1>
        <p>Dear ${contact.name},</p>
        <p>We have received your inquiry and here's our response:</p>
        <div style="background-color: #f5f5f5; padding: 15px; border-radius: 5px; margin: 10px 0;">
          <p><strong>Your Message:</strong> ${contact.message}</p>
          <p><strong>Our Response:</strong> ${message}</p>
        </div>
        <p>If you have any further questions, please don't hesitate to reply to this email.</p>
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
    data: contact,
    message: 'Reply sent successfully'
  });
});

// @desc    Delete contact message
// @route   DELETE /api/admin/contacts/:id
// @access  Private/Admin
exports.deleteContact = catchAsync(async (req, res, next) => {
  const contact = await Contact.findById(req.params.id);

  if (!contact) {
    return next(new AppError('Contact message not found', 404));
  }

  await contact.deleteOne();

  res.status(200).json({
    success: true,
    message: 'Contact message deleted successfully'
  });
});

// @desc    Get contact statistics
// @route   GET /api/admin/contacts/stats
// @access  Private/Admin
exports.getContactStats = catchAsync(async (req, res, next) => {
  const stats = await Contact.aggregate([
    {
      $facet: {
        overview: [
          {
            $group: {
              _id: null,
              total: { $sum: 1 },
              new: {
                $sum: { $cond: [{ $eq: ['$status', 'new'] }, 1, 0] }
              },
              inProgress: {
                $sum: { $cond: [{ $eq: ['$status', 'in_progress'] }, 1, 0] }
              },
              resolved: {
                $sum: { $cond: [{ $eq: ['$status', 'resolved'] }, 1, 0] }
              },
              urgent: {
                $sum: { $cond: [{ $eq: ['$priority', 'urgent'] }, 1, 0] }
              }
            }
          }
        ],
        byPriority: [
          {
            $group: {
              _id: '$priority',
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
        avgResponseTime: [
          {
            $match: { resolvedAt: { $ne: null } }
          },
          {
            $project: {
              responseTime: {
                $divide: [
                  { $subtract: ['$resolvedAt', '$createdAt'] },
                  1000 * 60 * 60 // Convert to hours
                ]
              }
            }
          },
          {
            $group: {
              _id: null,
              avgHours: { $avg: '$responseTime' }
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

// @desc    Export contacts to CSV
// @route   GET /api/admin/contacts/export
// @access  Private/Admin
exports.exportContacts = catchAsync(async (req, res, next) => {
  const { status, priority, startDate, endDate } = req.query;

  const query = {};
  if (status) query.status = status;
  if (priority) query.priority = priority;
  if (startDate || endDate) {
    query.createdAt = {};
    if (startDate) query.createdAt.$gte = new Date(startDate);
    if (endDate) query.createdAt.$lte = new Date(endDate);
  }

  const contacts = await Contact.find(query)
    .populate('assignedTo', 'name email')
    .populate('resolvedBy', 'name email')
    .sort('-createdAt');

  // Format for CSV
  const csvData = contacts.map(contact => ({
    'ID': contact._id,
    'Name': contact.name,
    'Email': contact.email,
    'Phone': contact.phone,
    'Subject': contact.subject,
    'Message': contact.message,
    'Priority': contact.priority,
    'Status': contact.status,
    'Assigned To': contact.assignedTo?.name || 'Unassigned',
    'Created At': contact.createdAt?.toLocaleString(),
    'Resolved At': contact.resolvedAt?.toLocaleString() || 'Not resolved'
  }));

  res.status(200).json({
    success: true,
    data: csvData
  });
});