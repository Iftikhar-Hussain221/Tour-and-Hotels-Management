// backend/routes/hotelBookings.js
import express from "express";
import HotelBooking from "../models/hotelBooking.js";
import sendEmail from "../utils/sendEmail.js";

const router = express.Router();

/* ----------------- Helpers ----------------- */
// Check if two date ranges overlap
function isOverlap(start1, end1, start2, end2) {
  return start1 <= end2 && start2 <= end1;
}

/* ----------------- Create Booking ----------------- */
router.post("/", async (req, res) => {
  try {
    const { checkIn, checkOut, hotelName, name, email, phone, price } = req.body;

    // Required fields check
    if (!hotelName || !checkIn || !checkOut || !name || !email || !phone) {
      return res.status(400).json({ success: false, msg: "Missing required fields" });
    }

    const s = new Date(checkIn);
    const e = new Date(checkOut);
    if (s >= e)
      return res.status(400).json({ success: false, msg: "Invalid date selection" });

    // Check overlapping bookings
    const existing = await HotelBooking.find({ hotelName, status: "Approved" });
    const conflict = existing.some(b => 
      isOverlap(new Date(b.checkIn), new Date(b.checkOut), s, e)
    );
    if (conflict) {
      return res.status(400).json({ success: false, msg: "Hotel already booked for these dates" });
    }

    const booking = await HotelBooking.create({ ...req.body, status: "Pending" });
    res.status(201).json({ success: true, msg: "Booking submitted ✅", booking });
  } catch (err) {
    console.error("Booking creation error:", err);
    res.status(500).json({ success: false, msg: err.message });
  }
});

/* ----------------- Get All Bookings ----------------- */
router.get("/", async (req, res) => {
  try {
    const bookings = await HotelBooking.find().sort({ createdAt: -1 });
    res.json({ success: true, bookings });
  } catch (err) {
    console.error("Fetch bookings error:", err);
    res.status(500).json({ success: false, msg: err.message });
  }
});

/* ----------------- Approve Booking ----------------- */
router.put("/approve/:id", async (req, res) => {
  try {
    const booking = await HotelBooking.findById(req.params.id);
    if (!booking) return res.status(404).json({ success: false, msg: "Booking not found" });

    booking.status = "Approved";
    await booking.save();

    // Send confirmation email
    try {
      await sendEmail({
        to: booking.email,
        subject: `Hotel Booking Confirmed ✅ — ${booking.hotelName}`,
        html: `
          <h2>Booking Confirmed ✅</h2>
          <p>Dear ${booking.name},</p>
          <p>Your booking for <b>${booking.hotelName}</b> is approved.</p>
          <p><b>Check-in:</b> ${new Date(booking.checkIn).toLocaleDateString()}</p>
          <p><b>Check-out:</b> ${new Date(booking.checkOut).toLocaleDateString()}</p>
          <p>Total Price: $${booking.price}</p>
        `
      });
    } catch (emailErr) {
      console.error("Email sending failed:", emailErr.message);
    }

    res.json({ success: true, msg: "Booking Approved ✅ Email Sent", booking });
  } catch (err) {
    console.error("Approve booking error:", err);
    res.status(500).json({ success: false, msg: err.message });
  }
});

/* ----------------- Reject Booking ----------------- */
router.put("/reject/:id", async (req, res) => {
  try {
    const { reason } = req.body;
    const booking = await HotelBooking.findById(req.params.id);
    if (!booking) return res.status(404).json({ success: false, msg: "Booking not found" });

    booking.status = "Rejected";
    booking.rejectionReason = reason || "No reason provided";
    await booking.save();

    // Send rejection email
    try {
      await sendEmail({
        to: booking.email,
        subject: `Hotel Booking Rejected ❌ — ${booking.hotelName}`,
        html: `
          <h3>Booking Rejected ❌</h3>
          <p>Dear ${booking.name},</p>
          <p>Your booking request could not be approved.</p>
          <p><b>Reason:</b> ${reason || "No reason provided"}</p>
        `
      });
    } catch (emailErr) {
      console.error("Email sending failed:", emailErr.message);
    }

    res.json({ success: true, msg: "Booking Rejected ❌ Email Sent", booking });
  } catch (err) {
    console.error("Reject booking error:", err);
    res.status(500).json({ success: false, msg: err.message });
  }
});

/* ----------------- Delete Booking ----------------- */
router.delete("/delete/:id", async (req, res) => {
  try {
    const booking = await HotelBooking.findByIdAndDelete(req.params.id);
    if (!booking) return res.status(404).json({ success: false, msg: "Booking not found" });
    res.json({ success: true, msg: "Booking deleted ✅" });
  } catch (err) {
    console.error("Delete booking error:", err);
    res.status(500).json({ success: false, msg: err.message });
  }
});

export default router;
