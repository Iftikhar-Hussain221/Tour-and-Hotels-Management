const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema({
  bookingId: {
    type: String,
    unique: true
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  bookingType: {
    type: String,
    enum: ['package', 'custom_package', 'hotel', 'car'],
    required: true
  },
  // For package bookings
  package: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Package'
  },
  // For custom package bookings
  customPackage: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'CustomPackage'
  },
  // For hotel bookings
  hotel: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Hotel'
  },
  roomType: String,
  numberOfRooms: Number,
  // For car bookings
  car: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Car'
  },
  bookingDetails: {
    startDate: Date,
    endDate: Date,
    numberOfPeople: Number,
    numberOfDays: Number,
    adults: Number,
    children: Number,
    infants: Number
  },
  contactInfo: {
    fullName: String,
    email: String,
    phone: String,
    address: String,
    emergencyContact: String
  },
  specialRequests: String,
  totalAmount: {
    type: Number,
    required: true
  },
  discount: {
    type: Number,
    default: 0
  },
  taxAmount: {
    type: Number,
    default: 0
  },
  finalAmount: {
    type: Number,
    required: true
  },
  paymentMethod: {
    type: String,
    enum: ['credit_card', 'debit_card', 'bank_transfer', 'cash', 'online']
  },
  paymentStatus: {
    type: String,
    enum: ['unpaid', 'paid', 'partially_paid', 'refunded', 'failed'],
    default: 'unpaid'
  },
  paymentDetails: {
    transactionId: String,
    paymentDate: Date,
    paymentGateway: String,
    paymentProof: String
  },
  bookingStatus: {
    type: String,
    enum: ['pending', 'confirmed', 'approved', 'rejected', 'cancelled', 'completed', 'refunded'],
    default: 'pending'
  },
  cancellationReason: String,
  cancellationDate: Date,
  cancellationBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  adminNotes: String,
  review: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Review'
  },
  isReviewed: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

// Generate unique booking ID
bookingSchema.pre('save', async function(next) {
  if (!this.bookingId) {
    const prefix = 'K2Z';
    const timestamp = Date.now().toString().slice(-8);
    const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
    this.bookingId = `${prefix}${timestamp}${random}`;
  }
  next();
});

module.exports = mongoose.model('Booking', bookingSchema);