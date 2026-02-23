import React from "react";
import {
  Box,
  Card,
  CardContent,
  Typography,
  Button,
} from "@mui/material";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline";
import { useNavigate } from "react-router-dom";

const ThankCard = () => {
  const navigate = useNavigate();

  return (
    <Box
      sx={{
        minHeight: "100vh",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        backgroundColor: "#f5f5f5", // light grey background for professionalism
        p: 3,
      }}
    >
      <Card
        sx={{
          maxWidth: 500,
          borderRadius: 4,
          boxShadow: 3,
          textAlign: "center",
          p: 4,
          backgroundColor: "#fff", // white card background
        }}
      >
        <CardContent>
          <CheckCircleOutlineIcon
            sx={{ fontSize: 80, color: "green", mb: 2 }}
          />
          <Typography variant="h5" gutterBottom sx={{ fontWeight: "bold" }}>
            Booking Received ✅
          </Typography>

          <Typography
            variant="body1"
            color="text.primary"
            sx={{ mb: 2 }}
          >
            Thank you for choosing <b>K2zen</b>! Your booking has been received successfully.
          </Typography>

          <Typography
            variant="body2"
            color="text.secondary"
            sx={{ mb: 2 }}
          >
            Our team will review your booking and confirm it shortly. You will receive an email notification once the booking is approved by the admin.
          </Typography>

          <Typography
            variant="body2"
            color="text.secondary"
            sx={{ mb: 3, fontStyle: "italic" }}
          >
            “A journey well planned is a memory well made.” ✈️
          </Typography>

          <Button
            variant="contained"
            sx={{
              borderRadius: 2,
              textTransform: "none",
              backgroundColor: "#0cb628ff", // professional primary color
              "&:hover": { backgroundColor: "#0f6407ff" },
            }}
            onClick={() => navigate("/")}
          >
            Back to Home
          </Button>
        </CardContent>
      </Card>
    </Box>
  );
};

export default ThankCard;
