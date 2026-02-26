module.exports = {
  // Module names
  MODULES: {
    DASHBOARD: 'dashboard',
    PACKAGES: 'packages',
    CUSTOM_PACKAGES: 'custom_packages',
    BOOKINGS: 'bookings',
    HOTELS: 'hotels',
    CARS: 'cars',
    PARTNERS: 'partners',
    USERS: 'users',
    REVIEWS: 'reviews',
    CONTACTS: 'contacts',
    SETTINGS: 'settings'
  },

  // Actions
  ACTIONS: {
    CREATE: 'create',
    READ: 'read',
    UPDATE: 'update',
    DELETE: 'delete',
    APPROVE: 'approve',
    REJECT: 'reject',
    MANAGE: 'manage'
  },

  // Permission matrix
  PERMISSION_MATRIX: {
    admin: {
      dashboard: ['read'],
      packages: ['create', 'read', 'update', 'delete', 'manage'],
      custom_packages: ['read', 'update', 'approve', 'reject'],
      bookings: ['read', 'update', 'manage'],
      hotels: ['create', 'read', 'update', 'delete', 'manage'],
      cars: ['create', 'read', 'update', 'delete', 'manage'],
      partners: ['create', 'read', 'update', 'delete', 'manage'],
      users: ['read', 'update', 'delete', 'manage'],
      reviews: ['read', 'delete', 'manage'],
      contacts: ['read', 'update', 'manage'],
      settings: ['read', 'update', 'manage']
    },
    hotel_partner: {
      dashboard: ['read'],
      hotels: ['read', 'update'],
      bookings: ['read'],
      reviews: ['read']
    },
    car_partner: {
      dashboard: ['read'],
      cars: ['read', 'update'],
      bookings: ['read'],
      reviews: ['read']
    },
    user: {
      dashboard: ['read'],
      bookings: ['create', 'read'],
      custom_packages: ['create', 'read'],
      reviews: ['create', 'read'],
      profile: ['read', 'update']
    }
  }
};