module.exports = {
  ROLES: {
    ADMIN: 'admin',
    USER: 'user',
    HOTEL_PARTNER: 'hotel_partner',
    CAR_PARTNER: 'car_partner'
  },
  
  PERMISSIONS: {
    // Admin permissions
    MANAGE_USERS: 'manage_users',
    MANAGE_PACKAGES: 'manage_packages',
    MANAGE_BOOKINGS: 'manage_bookings',
    MANAGE_HOTELS: 'manage_hotels',
    MANAGE_CARS: 'manage_cars',
    MANAGE_PARTNERS: 'manage_partners',
    MANAGE_REVIEWS: 'manage_reviews',
    MANAGE_CONTACTS: 'manage_contacts',
    MANAGE_SETTINGS: 'manage_settings',
    
    // Partner permissions
    MANAGE_OWN_HOTEL: 'manage_own_hotel',
    MANAGE_OWN_CAR: 'manage_own_car',
    VIEW_OWN_BOOKINGS: 'view_own_bookings',
    
    // User permissions
    CREATE_BOOKING: 'create_booking',
    VIEW_OWN_PROFILE: 'view_own_profile',
    CREATE_REVIEW: 'create_review',
    CREATE_CUSTOM_PACKAGE: 'create_custom_package'
  },

  ROLE_PERMISSIONS: {
    admin: [
      'manage_users', 'manage_packages', 'manage_bookings',
      'manage_hotels', 'manage_cars', 'manage_partners',
      'manage_reviews', 'manage_contacts', 'manage_settings'
    ],
    hotel_partner: [
      'manage_own_hotel', 'view_own_bookings'
    ],
    car_partner: [
      'manage_own_car', 'view_own_bookings'
    ],
    user: [
      'create_booking', 'view_own_profile', 'create_review',
      'create_custom_package'
    ]
  }
};