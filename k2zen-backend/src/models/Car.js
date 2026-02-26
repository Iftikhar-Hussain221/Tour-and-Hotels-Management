const mongoose = require('mongoose');

const carSchema = new mongoose.Schema({
  model: {
    type: String,
    required: true
  },
  make: String,
  year: Number,
  registrationNumber: {
    type: String,
    unique: true,
    required: true
  },
  partner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  category: {
    type: String,
    enum: ['jeep', 'sedan', 'suv', 'minibus', 'coaster', 'luxury']
  },
  capacity: {
    seats: Number,
    luggage: Number
  },
  features: [String],
  pricePerDay: {
    type: Number,
    required: true
  },
  priceWithDriver: Number,
  priceWithoutDriver: Number,
  images: [{
    url: String,
    publicId: String
  }],
  featuredImage: {
    url: String,
    publicId: String
  },
  fuelType: {
    type: String,
    enum: ['petrol', 'diesel', 'electric', 'hybrid']
  },
  transmission: {
    type: String,
    enum: ['manual', 'automatic']
  },
  driverOption: {
    type: String,
    enum: ['with_driver', 'without_driver', 'both']
  },
  availability: {
    type: Boolean,
    default: true
  },
  unavailableDates: [{
    startDate: Date,
    endDate: Date,
    reason: String
  }],
  location: {
    city: String,
    address: String
  },
  insuranceInfo: {
    provider: String,
    policyNumber: String,
    expiryDate: Date
  },
  isActive: {
    type: Boolean,
    default: true
  },
  verified: {
    type: Boolean,
    default: false
  },
  bookingCount: {
    type: Number,
    default: 0
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  updatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Car', carSchema);