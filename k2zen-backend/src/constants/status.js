module.exports = {
  BOOKING_STATUS: {
    PENDING: 'pending',
    CONFIRMED: 'confirmed',
    APPROVED: 'approved',
    REJECTED: 'rejected',
    CANCELLED: 'cancelled',
    COMPLETED: 'completed',
    REFUNDED: 'refunded'
  },

  PAYMENT_STATUS: {
    UNPAID: 'unpaid',
    PAID: 'paid',
    PARTIALLY_PAID: 'partially_paid',
    REFUNDED: 'refunded',
    FAILED: 'failed'
  },

  CUSTOM_PACKAGE_STATUS: {
    PENDING: 'pending',
    REVIEWING: 'reviewing',
    APPROVED: 'approved',
    REJECTED: 'rejected',
    CANCELLED: 'cancelled'
  },

  REVIEW_STATUS: {
    PENDING: 'pending',
    APPROVED: 'approved',
    REJECTED: 'rejected'
  },

  CONTACT_STATUS: {
    NEW: 'new',
    IN_PROGRESS: 'in_progress',
    RESOLVED: 'resolved',
    CLOSED: 'closed'
  },

  USER_STATUS: {
    ACTIVE: 'active',
    BLOCKED: 'blocked',
    INACTIVE: 'inactive'
  }
};