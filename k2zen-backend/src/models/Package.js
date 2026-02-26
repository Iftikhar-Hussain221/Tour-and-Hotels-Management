const mongoose = require('mongoose');

const packageSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Package title is required'],
    trim: true
  },
  slug: {
    type: String,
    unique: true
  },
  description: {
    type: String,
    required: [true, 'Description is required']
  },
  shortDescription: String,
  price: {
    type: Number,
    required: [true, 'Price is required']
  },
  discountPrice: Number,
  duration: {
    type: Number, // in days
    required: true
  },
  maxPeople: {
    type: Number,
    required: true
  },
  locations: [{
    name: String,
    stay: String,
    activities: [String]
  }],
  inclusions: [String],
  exclusions: [String],
  itinerary: [{
    day: Number,
    title: String,
    description: String,
    accommodation: String,
    meals: [String]
  }],
  images: [{
    url: String,
    publicId: String
  }],
  featuredImage: {
    url: String,
    publicId: String
  },
  activities: [{
    type: String,
    enum: ['hiking', 'camping', 'jeep_safari', 'river_rafting', 'snow_trekking', 'sightseeing']
  }],
  accommodation: {
    type: String,
    enum: ['standard_hotel', 'deluxe_hotel', 'luxury_resort', 'camping']
  },
  transport: {
    type: String,
    enum: ['with_car', 'without_car']
  },
  carType: {
    type: String,
    enum: ['jeep', 'sedan', 'suv', 'minibus', 'coaster']
  },
  isActive: {
    type: Boolean,
    default: true
  },
  isFeatured: {
    type: Boolean,
    default: false
  },
  availableDates: [{
    startDate: Date,
    endDate: Date,
    seatsAvailable: Number
  }],
  bookingCount: {
    type: Number,
    default: 0
  },
  rating: {
    type: Number,
    min: 0,
    max: 5,
    default: 0
  },
  reviewCount: {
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
  },
  metaTitle: String,
  metaDescription: String,
  metaKeywords: String
}, {
  timestamps: true
});

// Create slug from title
packageSchema.pre('save', function(next) {
  this.slug = this.title.toLowerCase().replace(/[^a-zA-Z0-9]/g, '-');
  next();
});

module.exports = mongoose.model('Package', packageSchema);