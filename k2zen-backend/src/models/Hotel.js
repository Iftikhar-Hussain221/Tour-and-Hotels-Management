const mongoose = require('mongoose');

const hotelSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Hotel name is required']
  },
  slug: String,
  partner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  description: String,
  location: {
    city: {
      type: String,
      required: true
    },
    area: String,
    address: String,
    coordinates: {
      lat: Number,
      lng: Number
    }
  },
  starRating: {
    type: Number,
    min: 1,
    max: 5
  },
  amenities: [String],
  images: [{
    url: String,
    publicId: String
  }],
  featuredImage: {
    url: String,
    publicId: String
  },
  contactInfo: {
    phone: String,
    email: String,
    website: String
  },
  rooms: [{
    type: {
      type: String,
      enum: ['single', 'double', 'twin', 'suite', 'deluxe', 'dormitory']
    },
    name: String,
    description: String,
    pricePerNight: Number,
    capacity: Number,
    bedType: String,
    amenities: [String],
    totalRooms: Number,
    availableRooms: Number,
    images: [String],
    isActive: {
      type: Boolean,
      default: true
    }
  }],
  policies: {
    checkIn: String,
    checkOut: String,
    cancellationPolicy: String,
    childPolicy: String,
    petPolicy: String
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
  rating: {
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

module.exports = mongoose.model('Hotel', hotelSchema);