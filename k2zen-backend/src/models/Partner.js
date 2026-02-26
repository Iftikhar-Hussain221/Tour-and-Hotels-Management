const mongoose = require('mongoose');

const partnerSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true
  },
  partnerType: {
    type: String,
    enum: ['hotel', 'car', 'both'],
    required: true
  },
  companyInfo: {
    name: String,
    registrationNumber: String,
    taxNumber: String,
    website: String,
    establishedYear: Number
  },
  documents: [{
    type: {
      type: String,
      enum: ['license', 'insurance', 'registration', 'tax', 'other']
    },
    url: String,
    publicId: String,
    verified: {
      type: Boolean,
      default: false
    },
    uploadedAt: Date
  }],
  commission: {
    type: Number,
    default: 10, // percentage
    min: 0,
    max: 100
  },
  paymentInfo: {
    bankName: String,
    accountNumber: String,
    accountTitle: String,
    iban: String,
    swiftCode: String
  },
  subscription: {
    plan: {
      type: String,
      enum: ['basic', 'premium', 'enterprise'],
      default: 'basic'
    },
    startDate: Date,
    endDate: Date,
    status: {
      type: String,
      enum: ['active', 'expired', 'cancelled'],
      default: 'active'
    }
  },
  verified: {
    type: Boolean,
    default: false
  },
  verifiedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  verifiedAt: Date,
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Partner', partnerSchema);