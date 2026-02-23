import mongoose from "mongoose";

const itinerarySchema = new mongoose.Schema({
  day: { type: String, required: true },
  description: { type: String, required: true }
});

const packageDetailSchema = new mongoose.Schema({
  packageId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Package",
    required: true,
    unique: true // ✅ ensure one detail per package
  },
  overview: { type: String, default: "" },
  itinerary: { type: [itinerarySchema], default: [] },
  services: { type: [String], default: [] }
}, { timestamps: true });

export default mongoose.model("PackageDetail", packageDetailSchema);
