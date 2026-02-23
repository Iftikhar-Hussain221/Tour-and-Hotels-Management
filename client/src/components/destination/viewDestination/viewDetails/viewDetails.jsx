// src/components/destination/viewDetails/ViewDetails.jsx
import React, { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import axios from "axios";
import {
  Box, Typography, Button, Grid, Card, CardMedia, Divider, Tabs, Tab,
} from "@mui/material";
import "./viewDetails.scss";

export default function ViewDetails() {
  const location = useLocation();
  const navigate = useNavigate();
  const { id } = location.state || {};

  const [pkg, setPkg] = useState(null);
  const [details, setDetails] = useState({ overview: "", itinerary: [], services: [] });
  const [tab, setTab] = useState(0);
  const [loadingDetails, setLoadingDetails] = useState(true);

  useEffect(() => {
    if (!id) return;

    // Fetch package info
    axios.get(`http://localhost:8000/api/packages/${id}`)
      .then(res => setPkg(res.data))
      .catch(err => console.error("Package fetch error:", err));

    // Fetch package details
    axios.get(`http://localhost:8000/api/packageDetails/${id}/details`)
      .then(res => setDetails(res.data || { overview: "", itinerary: [], services: [] }))
      .catch(err => {
        console.info("No details found for package", err?.message || err);
        setDetails({ overview: "", itinerary: [], services: [] });
      })
      .finally(() => setLoadingDetails(false));
  }, [id]);

  // ✅ Updated: Book Now logic
  const handleBookNow = () => {
    const token = localStorage.getItem("token");
    const userStr = localStorage.getItem("user");

    if (!token || !userStr) {
      // Not logged in → redirect to login
      navigate("/login", {
        state: { next: `/viewDetails/${id}` },
      });
      return;
    }

    // Logged in → go to BookNow page with package info
    navigate("/bookNow", {
      state: {
        package: {
          id: pkg._id,
          title: pkg.title,
          price: pkg.price,
          days: pkg.days,
          destinationName: pkg.destinationName,
          image: pkg.image,
        },
      },
    });
  };

  if (!pkg) {
    return (
      <Typography variant="h6" align="center" sx={{ mt: 10 }}>
        Loading package info...
      </Typography>
    );
  }

  const imageUrl = pkg.image
    ? `http://localhost:8000/${pkg.image.replace(/\\/g, "/")}`
    : "https://via.placeholder.com/1200x600";

  return (
    <Box className="view-details">
      {/* Hero Section */}
      <Box className="hero-section" style={{ backgroundImage: `url(${imageUrl})` }}>
        <Box className="overlay">
          <Typography variant="h3" className="hero-title">{pkg.title}</Typography>
          <Typography className="hero-subtitle">{pkg.destinationName}</Typography>
        </Box>
      </Box>

      {/* Content Section */}
      <Box className="content-section">
        <Grid container spacing={4}>
          {/* Left Content */}
          <Grid item xs={12} md={8}>
            <Tabs value={tab} onChange={(e, v) => setTab(v)} className="content-tabs">
              <Tab label="Overview" />
              <Tab label="Itinerary" />
              <Tab label="Services" />
            </Tabs>
            <Divider sx={{ my: 2 }} />

            {/* Overview Tab */}
            {tab === 0 && (
              <Box className="tab-panel">
                <Typography className="section-title">Overview</Typography>
                <Typography className="description">
                  {loadingDetails ? "Loading details..." : details.overview || pkg.description || "No overview available."}
                </Typography>
              </Box>
            )}

            {/* Itinerary Tab */}
            {tab === 1 && (
              <Box className="tab-panel">
                <Typography className="section-title">Itinerary</Typography>
                <ul className="itinerary-list">
                  {loadingDetails ? (
                    <li>Loading itinerary...</li>
                  ) : details.itinerary?.length ? (
                    details.itinerary.map((d, i) => <li key={i}><b>{d.day || `Day ${i + 1}`}:</b> {d.description}</li>)
                  ) : pkg.itinerary?.length ? (
                    pkg.itinerary.map((d, i) => <li key={i}>{d}</li>)
                  ) : (
                    <li>No itinerary available.</li>
                  )}
                </ul>
              </Box>
            )}

            {/* Services Tab */}
            {tab === 2 && (
              <Box className="tab-panel">
                <Typography className="section-title">Services</Typography>
                <ul className="services-list">
                  {loadingDetails ? (
                    <li>Loading services...</li>
                  ) : details.services?.length ? (
                    details.services.map((s, i) => <li key={i}>{s}</li>)
                  ) : pkg.services?.length ? (
                    pkg.services.map((s, i) => <li key={i}>{s}</li>)
                  ) : (
                    <li>No services available.</li>
                  )}
                </ul>
              </Box>
            )}
          </Grid>

          {/* Right Content - Booking Card */}
          <Grid item xs={12} md={4}>
            <Card className="booking-card">
              <CardMedia component="img" image={imageUrl} alt={pkg.title} />
              <Box className="booking-content">
                <Typography className="price">PKR {pkg.price}</Typography>
                <Typography className="duration">Duration: {pkg.days} Days</Typography>

                <Button
                  className="book-btn"
                  variant="contained"
                  onClick={handleBookNow}
                >
                  Book Now
                </Button>

                <Button className="back-btn" variant="outlined" onClick={() => navigate(-1)}>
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
