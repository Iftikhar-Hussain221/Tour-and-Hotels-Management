const mongoose = require('mongoose');

const settingSchema = new mongoose.Schema({
  group: {
    type: String,
    required: true,
    enum: ['payment', 'booking', 'email', 'general', 'seo']
  },
  key: {
    type: String,
    required: true,
    unique: true
  },
  value: mongoose.Schema.Types.Mixed,
  type: {
    type: String,
    enum: ['string', 'number', 'boolean', 'array', 'object'],
    default: 'string'
  },
  label: String,
  description: String,
  options: [String], // For dropdown values
  isPublic: {
    type: Boolean,
    default: false
  },
  updatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }
}, {
  timestamps: true
});

// Default settings
settingSchema.statics.getDefaults = function() {
  return {
    // Payment settings
    'payment.currency': { value: 'PKR', label: 'Currency', group: 'payment' },
    'payment.tax_rate': { value: 5, label: 'Tax Rate (%)', group: 'payment' },
    'payment.stripe_enabled': { value: false, label: 'Stripe Enabled', group: 'payment' },
    
    // Booking settings
    'booking.max_days_advance': { value: 30, label: 'Max Days Advance', group: 'booking' },
    'booking.min_days_advance': { value: 1, label: 'Min Days Advance', group: 'booking' },
    'booking.cancellation_period': { value: 48, label: 'Cancellation Period (hours)', group: 'booking' },
    
    // General settings
    'general.site_name': { value: 'K2Zen Adventure', label: 'Site Name', group: 'general' },
    'general.contact_email': { value: 'info@k2zen.com', label: 'Contact Email', group: 'general' },
    'general.contact_phone': { value: '+92 300 1234567', label: 'Contact Phone', group: 'general' }
  };
};

module.exports = mongoose.model('Setting', settingSchema);