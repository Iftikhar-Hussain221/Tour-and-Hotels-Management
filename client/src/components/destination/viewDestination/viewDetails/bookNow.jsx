import React, { useState } from "react";
import { Box, TextField, Typography, Button, MenuItem, Card, CardMedia } from "@mui/material";
import { useLocation, useNavigate } from "react-router-dom";
import axios from "axios";
import "./bookNow.scss";

export default function BookNow() {
  const navigate = useNavigate();
  const location = useLocation();
  const pkg = location.state?.package || {}; // package info from previous page

  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    phone: "",
    numberOfPeople: 1,
    startDate: "",
    endDate: "",
    specialRequests: "",
    paymentMethod: "",
    easyFile: null,
  });

  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  // Validation
  const validate = () => {
    const newErrors = {};
    if (!formData.fullName.trim()) newErrors.fullName = "Full name is required";
    if (!formData.email.trim()) newErrors.email = "Email is required";
    else if (!/\S+@\S+\.\S+/.test(formData.email)) newErrors.email = "Email is invalid";
    if (!formData.phone.trim()) newErrors.phone = "Phone number is required";
    if (!formData.startDate) newErrors.startDate = "Start date is required";
    if (!formData.endDate) newErrors.endDate = "End date is required";
    else if (formData.endDate < formData.startDate) newErrors.endDate = "End date cannot be before start date";
    if (!formData.paymentMethod) newErrors.paymentMethod = "Select a payment method";
    if (formData.paymentMethod === "easypaisa" && !formData.easyFile)
      newErrors.easyFile = "Upload payment screenshot";

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Handle input changes
  const handleChange = (e) => {
    const { name, value, files } = e.target;
    if (name === "easyFile") {
      setFormData(prev => ({ ...prev, easyFile: files[0] }));
      return;
    }
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  // Submit booking
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setLoading(true);
    try {
     const formPayload = new FormData();

// Append form fields
formPayload.append("fullName", formData.fullName);
formPayload.append("email", formData.email);
formPayload.append("phone", formData.phone);
formPayload.append("numberOfPeople", formData.numberOfPeople);
formPayload.append("startDate", formData.startDate);
formPayload.append("endDate", formData.endDate);
formPayload.append("paymentMethod", formData.paymentMethod);
formPayload.append("packageTitle", pkg.title);
formPayload.append("price", pkg.price);
formPayload.append("durationDays", pkg.days);
formPayload.append("destinationName", pkg.destinationName || "");
formPayload.append("specialRequests", formData.specialRequests);

// Update file field name to match server expectation
if (formData.paymentMethod === "easypaisa" && formData.easyFile) {
  formPayload.append("paymentImage", formData.easyFile);
}


      const res = await axios.post(
        "http://localhost:8000/api/packageBooking/add",
        formPayload,
        { headers: { "Content-Type": "multipart/form-data" } }
      );

      console.log("Booking success:", res.data);
      navigate("/thankCard", { state: { pkg, ...formData } });
    } catch (err) {
      console.error("Booking failed:", err);
    } finally {
      setLoading(false);
    }
  };

  // Image for package
  const imageUrl = pkg.image
    ? `http://localhost:8000/${pkg.image.replace(/\\/g, "/")}`
    : "https://via.placeholder.com/400x250";

  return (
    <Box className="booknow-page">
      <Typography variant="h4" className="booknow-title">Book Package</Typography>

      {/* Package Card */}
      {pkg.title && (
        <Card className="package-summary">
          <CardMedia component="img" height="200" image={imageUrl} alt={pkg.title} />
          <Box className="package-info">
            <Typography variant="h6">{pkg.title}</Typography>
            <Typography>Destination: {pkg.destinationName}</Typography>
            <Typography>Duration: {pkg.days} {pkg.days > 1 ? "Days" : "Day"}</Typography>
            <Typography>Price: PKR {pkg.price}</Typography>
          </Box>
        </Card>
      )}

      {/* Booking Form */}
      <Box component="form" className="booknow-form" onSubmit={handleSubmit} noValidate>
        <TextField label="Full Name" name="fullName" value={formData.fullName} onChange={handleChange} error={!!errors.fullName} helperText={errors.fullName} fullWidth />
        <TextField label="Email" name="email" type="email" value={formData.email} onChange={handleChange} error={!!errors.email} helperText={errors.email} fullWidth />
        <TextField label="Phone Number" name="phone" value={formData.phone} onChange={handleChange} error={!!errors.phone} helperText={errors.phone} fullWidth />
        <TextField label="Number of People" name="numberOfPeople" type="number" value={formData.numberOfPeople} onChange={handleChange} fullWidth inputProps={{ min: 1 }} />
        <TextField label="Start Date" name="startDate" type="date" value={formData.startDate} onChange={handleChange} error={!!errors.startDate} helperText={errors.startDate} fullWidth InputLabelProps={{ shrink: true }} />
        <TextField label="End Date" name="endDate" type="date" value={formData.endDate} onChange={handleChange} error={!!errors.endDate} helperText={errors.endDate} fullWidth InputLabelProps={{ shrink: true }} />
        <TextField select label="Payment Method" name="paymentMethod" value={formData.paymentMethod} onChange={handleChange} error={!!errors.paymentMethod} helperText={errors.paymentMethod} fullWidth>
          <MenuItem value="cash">Cash</MenuItem>
          <MenuItem value="easypaisa">Easypaisa</MenuItem>
        </TextField>

        {formData.paymentMethod === "easypaisa" && (
          <Box className="easy-card">
            <Typography className="easy-title">Easypaisa Payment Details</Typography>
            <Box className="easy-info-box">
              <Typography><strong>Account Name:</strong> Iftikhar Hussain</Typography>
              <Typography><strong>Easypaisa Number:</strong> 0345-1234567</Typography>
              <Typography className="note-text">Please send payment to the above Easypaisa account and upload the screenshot.</Typography>
            </Box>
            <Box className="upload-box">
              <Typography>Upload Payment Screenshot</Typography>
              <input type="file" name="easyFile" accept="image/*" onChange={handleChange} />
              {errors.easyFile && <Typography className="file-error">{errors.easyFile}</Typography>}
            </Box>
          </Box>
        )}

        <TextField label="Special Requests" name="specialRequests" multiline rows={4} value={formData.specialRequests} onChange={handleChange} fullWidth />

        <Button type="submit" variant="contained" className="booknow-btn" disabled={loading}>
          {loading ? "Processing..." : "Confirm Booking"}
        </Button>
      </Box>
    </Box>
  );
}
