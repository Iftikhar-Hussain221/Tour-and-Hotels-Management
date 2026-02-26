const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
require('dotenv').config();

// Import routes
const authRoutes = require('./src/routes/authRoutes');

// Admin routes
const adminPackageRoutes = require('./src/routes/admin/packageRoutes');
const adminCustomPackageRoutes = require('./src/routes/admin/customPackageRoutes');
const adminBookingRoutes = require('./src/routes/admin/bookingRoutes');
const adminHotelRoutes = require('./src/routes/admin/hotelRoutes');
const adminCarRoutes = require('./src/routes/admin/carRoutes');
const adminPartnerRoutes = require('./src/routes/admin/partnerRoutes');
const adminUserRoutes = require('./src/routes/admin/userRoutes');
const adminReviewRoutes = require('./src/routes/admin/reviewRoutes');
const adminContactRoutes = require('./src/routes/admin/contactRoutes');
const adminSettingRoutes = require('./src/routes/admin/settingRoutes');

// Partner routes
const partnerHotelRoutes = require('./src/routes/partner/hotelRoutes');
const partnerRegistrationRoutes = require('./src/routes/admin/partnerRegistrationRoutes');

const partnerCarRoutes = require('./src/routes/partner/carRoutes');
const carPartnerRoutes = require('./src/routes/admin/carPartnerRoutes');


// User routes
const userBookingRoutes = require('./src/routes/user/bookingRoutes');
const userCustomPackageRoutes = require('./src/routes/user/customPackageRoutes');
const userProfileRoutes = require('./src/routes/user/profileRoutes');

// Import middleware
const { protect } = require('./src/middleware/auth');
const { authorize } = require('./src/middleware/roleCheck');
const errorHandler = require('./src/middleware/errorHandler');

// Import database connection
const connectDB = require('./src/config/database');

const app = express();

// Connect to database
connectDB();

// Security middleware
app.use(helmet());

// CORS
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100 // limit each IP to 100 requests per windowMs
});
app.use('/api', limiter);

// Body parser
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Logging
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
}

// Static files
app.use('/uploads', express.static('uploads'));

// Routes
app.use('/api/auth', authRoutes);

// Admin routes
app.use('/api/admin/packages', adminPackageRoutes);
app.use('/api/admin/custom-packages', adminCustomPackageRoutes);
app.use('/api/admin/bookings', adminBookingRoutes);
app.use('/api/admin/hotels', adminHotelRoutes);
app.use('/api/admin/cars', adminCarRoutes);
app.use('/api/admin/partners', adminPartnerRoutes);
app.use('/api/admin/users', adminUserRoutes);
app.use('/api/admin/reviews', adminReviewRoutes);
app.use('/api/admin/contacts', adminContactRoutes);
app.use('/api/admin/settings', adminSettingRoutes);
// Public routes
app.use('/api/contacts', require('./src/routes/public/contactRoutes'));
// Partner routes
app.use('/api/partner/hotels', partnerHotelRoutes);
app.use('/api/admin/partners', partnerRegistrationRoutes);

app.use('/api/partner/cars', partnerCarRoutes);
app.use('/api/admin/partners/car', carPartnerRoutes);


// User routes
app.use('/api/user/bookings', userBookingRoutes);
app.use('/api/user/custom-packages', userCustomPackageRoutes);
app.use('/api/user/profile', userProfileRoutes);

// Health check
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'OK', message: 'Server is running' });
});

// Error handling middleware
app.use(errorHandler);

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found'
  });
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running in ${process.env.NODE_ENV} mode on port ${PORT}`);
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (err) => {
  console.log('UNHANDLED REJECTION! 💥 Shutting down...');
  console.log(err.name, err.message);
  process.exit(1);
});