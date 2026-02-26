const mongoose = require('mongoose');

const customPackageSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  destination: {
    type: String,
    required: true,
    enum: ['skardu', 'hunza', 'naran', 'fairy_meadows', 'kashmir', 'other']
  },
  customLocation: String,
  activities: [{
    type: String,
    enum: ['hiking', 'camping', 'jeep_safari', 'river_rafting', 'snow_trekking', 'sightseeing', 'fishing', 'photography']
  }],
  accommodation: {
    type: String,
    enum: ['standard_hotel', 'deluxe_hotel', 'luxury_resort', 'camping', 'budget_hotel']
  },
  transport: {
    type: String,
    enum: ['with_car', 'without_car']
  },
  carType: {
    type: String,
    enum: ['jeep', 'sedan', 'suv', 'minibus', 'coaster', 'luxury_suv']
  },
  duration: {
    startDate: Date,
    endDate: Date,
    totalDays: Number
  },
  numberOfPeople: {
    type: Number,
    required: true,
    min: 1
  },
  specialRequests: String,
  estimatedPrice: {
    type: Number,
    required: true
  },
  finalPrice: {
    type: Number
  },
  status: {
    type: String,
    enum: ['pending', 'reviewing', 'approved', 'rejected', 'cancelled'],
    default: 'pending'
  },
  adminNotes: String,
  rejectionReason: String,
  paymentStatus: {
    type: String,
    enum: ['unpaid', 'paid', 'refunded'],
    default: 'unpaid'
  },
  booking: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Booking'
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('CustomPackage', customPackageSchema);