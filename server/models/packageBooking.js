import mongoose from "mongoose";

const packageBookingSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true },
    email: { type: String, required: true },
    phone: { type: String, required: true },
    packageTitle: { type: String, required: true },
    price: { type: Number, required: true },
    durationDays: { type: Number },
    destinationName: { type: String },
    noOfPeople: { type: Number, default: 1 },
    startDate: { type: Date },
    endDate: { type: Date },
    paymentMethod: { type: String, enum: ["cash", "easypaisa"], default: "cash" },
    paymentImage: { type: String },
    specialRequests: { type: String },
    status: { type: String, enum: ["Pending", "Confirmed", "Rejected"], default: "Pending" },
    bookingDate: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

export default mongoose.model("PackageBooking", packageBookingSchema);
