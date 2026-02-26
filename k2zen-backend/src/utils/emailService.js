const nodemailer = require('nodemailer');

class EmailService {
  constructor() {
    this.transporter = nodemailer.createTransport({
      host: process.env.EMAIL_HOST,
      port: process.env.EMAIL_PORT,
      secure: false,
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
      }
    });
  }

  async sendEmail(options) {
    const mailOptions = {
      from: `"K2Zen Adventure" <${process.env.EMAIL_USER}>`,
      to: options.email,
      subject: options.subject,
      html: options.html
    };

    try {
      const info = await this.transporter.sendMail(mailOptions);
      console.log('Email sent: %s', info.messageId);
      return info;
    } catch (error) {
      console.error('Email error:', error);
      throw error;
    }
  }

  async sendWelcomeEmail(user) {
    const html = `
      <h1>Welcome to K2Zen Adventure!</h1>
      <p>Dear ${user.name},</p>
      <p>Thank you for registering with K2Zen Adventure. We're excited to have you on board!</p>
      <p>Start exploring our amazing tour packages and create unforgettable memories.</p>
      <br>
      <p>Best regards,</p>
      <p>K2Zen Adventure Team</p>
    `;

    return this.sendEmail({
      email: user.email,
      subject: 'Welcome to K2Zen Adventure',
      html
    });
  }

  async sendBookingConfirmation(booking, user) {
    const html = `
      <h1>Booking Confirmed!</h1>
      <p>Dear ${user.name},</p>
      <p>Your booking has been confirmed. Here are the details:</p>
      <ul>
        <li>Booking ID: ${booking.bookingId}</li>
        <li>Booking Type: ${booking.bookingType}</li>
        <li>Total Amount: ${booking.finalAmount}</li>
        <li>Status: ${booking.bookingStatus}</li>
      </ul>
      <p>Thank you for choosing K2Zen Adventure!</p>
    `;

    return this.sendEmail({
      email: user.email,
      subject: `Booking Confirmed - ${booking.bookingId}`,
      html
    });
  }

  async sendPasswordReset(user, resetToken) {
    const resetUrl = `${process.env.FRONTEND_URL}/reset-password/${resetToken}`;
    const html = `
      <h1>Password Reset Request</h1>
      <p>Dear ${user.name},</p>
      <p>You requested to reset your password. Click the link below to proceed:</p>
      <a href="${resetUrl}">Reset Password</a>
      <p>This link will expire in 10 minutes.</p>
      <p>If you didn't request this, please ignore this email.</p>
    `;

    return this.sendEmail({
      email: user.email,
      subject: 'Password Reset Request - K2Zen Adventure',
      html
    });
  }
}

module.exports = new EmailService();