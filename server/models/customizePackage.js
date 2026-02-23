import mongoose from "mongoose";

const customizePackageSchema = new mongoose.Schema({
  fullName: { type: String, required: true },
  email: { type: String, required: true },
  phone: { type: String, required: true },
  numberOfPeople: { type: Number, required: true },
  durationDays: { type: Number, required: true },
  destinationPlaces: { type: [String], default: [] },
  accommodationType: { type: String },
  transportType: { type: String },
  startDate: { type: String },
  mealsIncluded: { type: Boolean, default: false },
  specialRequests: { type: String },

  // ✅ Approval system
  status: {
    type: String,
    enum: ["Pending", "Confirmed", "Rejected"],
    default: "Pending",
  },
  rejectionReason: { type: String },
}, { timestamps: true });

// Prevent model overwrite in watch mode
const CustomizePackage = mongoose.models?.CustomizePackage || mongoose.model("CustomizePackage", customizePackageSchema);

export default CustomizePackage;
