const Contact = require('../../models/Contact');
const AppError = require('../../utils/AppError');
const catchAsync = require('../../utils/catchAsync');

// @desc    Create contact message (Public)
// @route   POST /api/contacts
// @access  Public
exports.createContact = catchAsync(async (req, res, next) => {
  const { name, email, phone, subject, message } = req.body;

  // Validate required fields
  if (!name || !email || !subject || !message) {
    return next(new AppError('Please provide name, email, subject and message', 400));
  }

  const contact = await Contact.create({
    name,
    email,
    phone,
    subject,
    message,
    status: 'new',
    priority: 'medium'
  });

  res.status(201).json({
    success: true,
    data: {
      _id: contact._id,
      name: contact.name,
      email: contact.email,
      subject: contact.subject,
      status: contact.status,
      createdAt: contact.createdAt
    },
    message: 'Message sent successfully'
  });
});