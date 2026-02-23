import express from "express";
import PackageDetail from "../models/packageDetail.js";

const router = express.Router();

// Add or update package details
router.post("/:packageId/details", async (req, res) => {
  try {
    const { packageId } = req.params;
    const { overview, itinerary, services } = req.body;

    if (!packageId) return res.status(400).json({ error: "Package ID is required" });

    // Ensure itinerary & services are arrays
    const safeItinerary = Array.isArray(itinerary)
      ? itinerary.map((desc, idx) => ({
          day: `Day ${idx + 1}`,
          description: typeof desc === "string" ? desc : desc.description || ""
        }))
      : [];

    const safeServices = Array.isArray(services) ? services.filter(Boolean) : [];

    // Upsert: create if not exists, update if exists
    const detail = await PackageDetail.findOneAndUpdate(
      { packageId }, // search by packageId
      { overview, itinerary: safeItinerary, services: safeServices, packageId },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );

    res.status(200).json({ message: "Package details saved successfully", detail });
  } catch (err) {
    console.error("Details save error:", err);
    res.status(500).json({ error: err.message });
  }
});

// Get package details
router.get("/:packageId/details", async (req, res) => {
  try {
    const { packageId } = req.params;
    if (!packageId) return res.status(400).json({ error: "Package ID is required" });

    const detail = await PackageDetail.findOne({ packageId });
    if (!detail) return res.status(404).json({ message: "Package details not found" });

    res.status(200).json(detail);
  } catch (err) {
    console.error("Get details error:", err);
    res.status(500).json({ error: err.message });
  }
});

export default router;
