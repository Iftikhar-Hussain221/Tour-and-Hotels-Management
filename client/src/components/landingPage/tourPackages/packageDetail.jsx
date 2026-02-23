// src/components/destination/viewDetails/ViewDetails.jsx
import React from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Box, Typography, Grid, Card, CardMedia, Button } from "@mui/material";
import "./packageDetail.scss";

export default function ViewDetails() {
  const location = useLocation();
  const navigate = useNavigate();

  // ✅ Destructure the pkg directly from location.state
  const { pkg } = location.state || {};

  // ❌ If pkg is missing, show message
  if (!pkg) {
    return (
      <Typography variant="h6" align="center" sx={{ mt: 10 }}>
        No package data found.
      </Typography>
    );
  }

  // Image URL (handle local images or string URLs)
  const imageUrl = pkg.image;

  // ✅ Book Now logic
  const handleBookNow = () => {
    const token = localStorage.getItem("token");
    const userStr = localStorage.getItem("user");

    if (!token || !userStr) {
      // Not logged in → redirect to login
      navigate("/login", { state: { next: `/packageDetail` } });
      return;
    }

    // Logged in → go to BookNow page
    navigate("/bookNow", { state: { package: pkg } });
  };

  return (
    <Box className="view-details">
      {/* Hero Section */}
      <Box
        className="hero-section"
        style={{ backgroundImage: `url(${imageUrl})` }}
      >
        <Box className="overlay">
          <Typography variant="h3" className="hero-title">
            {pkg.title}
          </Typography>
          <Typography className="hero-subtitle">
            {pkg.destinationName || ""}
          </Typography>
        </Box>
      </Box>

      {/* Content Section */}
      <Box className="content-section">
        <Grid container spacing={4}>
          {/* Left Content */}
          <Grid item xs={12} md={8}>
            <Box className="tab-panel">
              <Typography className="section-title">About This Package</Typography>
              <Typography>
                {pkg.description || "This is one of our special tour packages."}
              </Typography>

              <Typography sx={{ mt: 2, fontWeight: "bold" }}>
                Duration: {pkg.days} Days
              </Typography>

              <Typography sx={{ mt: 2, fontWeight: "bold" }}>
                Places You Will Visit:
              </Typography>
              <ul>
                {pkg.places?.map((p, i) => (
                  <li key={i}>{p}</li>
                ))}
              </ul>
            </Box>
          </Grid>

          {/* Right Content - Booking Card */}
          <Grid item xs={12} md={4}>
            <Card className="booking-card">
              <CardMedia component="img" image={imageUrl} alt={pkg.title} />
              <Box className="booking-content">
                {pkg.price && (
                  <Typography className="price">PKR {pkg.price}</Typography>
                )}
                <Typography className="duration">Duration: {pkg.days} Days</Typography>

                <Button
                  className="book-btn"
                  variant="contained"
                  onClick={handleBookNow}
                >
                  Book Now
                </Button>

                <Button
                  className="back-btn"
                  variant="outlined"
                  onClick={() => navigate(-1)}
                >
                  Go Back
                </Button>
              </Box>
            </Card>
          </Grid>
        </Grid>
      </Box>
    </Box>
  );
}
