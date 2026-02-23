import express from "express";
import CustomizePackage from "../models/customizePackage.js";
import sendEmail from "../utils/sendEmail.js";

const router = express.Router();

// ✅ Create new custom package
router.post("/", async (req, res) => {
  try {
    const newPackage = new CustomizePackage(req.body);
    await newPackage.save();
    res.status(201).json({ message: "Custom package created successfully", newPackage });
  } catch (error) {
    res.status(500).json({ message: "Error creating custom package", error });
  }
});

// ✅ Get all custom packages
router.get("/", async (req, res) => {
  try {
    const packages = await CustomizePackage.find().sort({ createdAt: -1 });
    res.json(packages);
  } catch (error) {
    res.status(500).json({ message: "Error fetching custom packages", error });
  }
});

// ✅ Delete a custom package
router.delete("/:id", async (req, res) => {
  try {
    await CustomizePackage.findByIdAndDelete(req.params.id);
    res.json({ message: "Package deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: "Error deleting package", error });
  }
});

// ✅ Approve custom package
router.put("/approve/:id", async (req, res) => {
  try {
    const pkg = await CustomizePackage.findById(req.params.id);
    if (!pkg) return res.status(404).json({ message: "Package not found" });

    pkg.status = "Confirmed";
    await pkg.save();

    try {
      await sendEmail({
        to: pkg.email,
        subject: `Custom Package Confirmed ✅`,
        html: `<h2>Hello ${pkg.fullName}</h2>
               <p>Your custom package request has been confirmed.</p>
               <p>We will contact you soon for further details.</p>`
      });
    } catch (emailErr) {
      console.error("Email failed:", emailErr.message);
    }

    res.json({ message: "Package approved and email sent", pkg });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ✅ Reject custom package
router.put("/reject/:id", async (req, res) => {
  try {
    const { reason } = req.body;
    const pkg = await CustomizePackage.findById(req.params.id);
    if (!pkg) return res.status(404).json({ message: "Package not found" });

    pkg.status = "Rejected";
    pkg.rejectionReason = reason || "No reason provided";
    await pkg.save();

    try {
      await sendEmail({
        to: pkg.email,
        subject: `Custom Package Rejected ❌`,
        html: `<h2>Hello ${pkg.fullName}</h2>
               <p>Unfortunately, your custom package request was rejected.</p>
               <p>Reason: ${pkg.rejectionReason}</p>`
      });
    } catch (emailErr) {
      console.error("Email failed:", emailErr.message);
    }

    res.json({ message: "Package rejected and email sent", pkg });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

export default router;
