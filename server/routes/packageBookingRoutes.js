// server/routes/packageBookingRoutes.js
import express from "express";
import PackageBooking from "../models/packageBooking.js";
import multer from "multer";
import path from "path";
import sendEmail from "../utils/sendEmail.js";

const router = express.Router();

// Multer config for payment proof upload
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, "uploads/"),
  filename: (req, file, cb) => cb(null, Date.now() + path.extname(file.originalname)),
});
const upload = multer({ storage });

// ------------------ Add New Booking ------------------
router.post("/add", upload.single("paymentImage"), async (req, res) => {
  try {
    const {
      fullName,
      email,
      phone,
      numberOfPeople, // changed from noOfPeople to match client
      startDate,
      endDate,
      paymentMethod,
      packageTitle,
      price,
      durationDays,
      destinationName,
      specialRequests,
    } = req.body;

    const bookingData = {
      fullName,
      email,
      phone,
      noOfPeople: numberOfPeople || 1, // map client field to DB field
      startDate,
      endDate,
      paymentMethod,
      packageTitle,
      price,
      durationDays,
      destinationName: destinationName || "",
      specialRequests: specialRequests || "",
      status: "Pending",
    };

    // Attach uploaded file path
    if (req.file) bookingData.paymentImage = req.file.path;

    const booking = new PackageBooking(bookingData);
    await booking.save();

    res.status(201).json({ success: true, data: booking });
  } catch (err) {
    console.error("Booking error:", err);
    res.status(500).json({ success: false, message: "Server error while booking", error: err.message });
  }
});

// ------------------ Get All Bookings ------------------
router.get("/", async (req, res) => {
  try {
    const bookings = await PackageBooking.find().sort({ createdAt: -1 });
    res.json({ success: true, data: bookings });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: "Failed to fetch bookings" });
  }
});

// ------------------ Approve Booking ------------------
router.put("/approve/:id", async (req, res) => {
  try {
    const booking = await PackageBooking.findById(req.params.id);
    if (!booking) return res.status(404).json({ success: false, message: "Booking not found" });

    booking.status = "Confirmed"; // or "Approved"
    await booking.save();

    // Send email
    try {
      await sendEmail({
        to: booking.email,
        subject: `Booking Confirmed ✅ — ${booking.packageTitle}`,
        html: `
          <h2>Booking Confirmed ✅</h2>
          <p>Dear ${booking.fullName},</p>
          <p>Your booking for <b>${booking.packageTitle}</b> has been approved.</p>
          <p><b>Start Date:</b> ${new Date(booking.startDate).toLocaleDateString()}</p>
          <p><b>End Date:</b> ${new Date(booking.endDate).toLocaleDateString()}</p>
          <p><b>Total Price:</b> PKR ${booking.price}</p>
          <p>Thank you for choosing us!</p>
        `,
      });
    } catch (emailErr) {
      console.error("Email failed:", emailErr.message);
    }

    res.json({ success: true, message: "Booking approved & email sent", data: booking });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// ------------------ Reject Booking ------------------
router.put("/reject/:id", async (req, res) => {
  try {
    const { reason } = req.body;
    const booking = await PackageBooking.findById(req.params.id);
    if (!booking) return res.status(404).json({ success: false, message: "Booking not found" });

    booking.status = "Rejected";
    booking.rejectionReason = reason || "No reason provided";
    await booking.save();

    // Send email
    try {
      await sendEmail({
        to: booking.email,
        subject: `Booking Rejected ❌ — ${booking.packageTitle}`,
        html: `
          <h2>Booking Rejected ❌</h2>
          <p>Dear ${booking.fullName},</p>
          <p>Your booking for <b>${booking.packageTitle}</b> could not be approved.</p>
          <p><b>Reason:</b> ${reason || "No reason provided"}</p>
        `,
      });
    } catch (emailErr) {
      console.error("Email failed:", emailErr.message);
    }

    res.json({ success: true, message: "Booking rejected & email sent", data: booking });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// ------------------ Delete Booking ------------------
router.delete("/delete/:id", async (req, res) => {
  try {
    const booking = await PackageBooking.findByIdAndDelete(req.params.id);
    if (!booking) return res.status(404).json({ success: false, message: "Booking not found" });

    res.json({ success: true, message: "Booking deleted" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: err.message });
  }
});

export default router;
