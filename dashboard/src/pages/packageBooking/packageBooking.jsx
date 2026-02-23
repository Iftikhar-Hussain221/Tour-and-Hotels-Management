import React, { useState, useEffect } from "react";
import {
  Box, Typography, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Paper, Avatar, IconButton, Dialog,
  DialogTitle, DialogContent, CircularProgress, Snackbar, Alert, TextField, Button
} from "@mui/material";
import VisibilityIcon from "@mui/icons-material/Visibility";
import DeleteIcon from "@mui/icons-material/Delete";
import axios from "axios";
import { Formik, Form } from "formik";

export default function PackageBooking() {
  const [bookings, setBookings] = useState([]);
  const [loadingBookings, setLoadingBookings] = useState(false);
  const [viewingBooking, setViewingBooking] = useState(null);
  const [openBookingView, setOpenBookingView] = useState(false);
  const [deletingBookingId, setDeletingBookingId] = useState(null);
  const [snack, setSnack] = useState({ open: false, severity: "success", message: "" });

  const API_BOOKING = "http://localhost:8000/api/packageBooking";

  useEffect(() => { fetchBookings(); }, []);

  const showSnack = (message, severity = "success") => setSnack({ open: true, severity, message });
  const closeSnack = () => setSnack(prev => ({ ...prev, open: false }));

  const safeDate = (d) => {
    try { return new Date(d).toLocaleString(); } 
    catch { return d || "-"; }
  };

  const fetchBookings = async () => {
    setLoadingBookings(true);
    try {
      const res = await axios.get(API_BOOKING);
      setBookings(Array.isArray(res.data.data) ? res.data.data : []);
    } catch (err) {
      console.error("Error fetching bookings:", err);
      setBookings([]);
      showSnack("Failed to load bookings", "error");
    } finally { setLoadingBookings(false); }
  };

  const openBookingDetails = (b) => {
    setViewingBooking(b);
    setOpenBookingView(true);
  };

  const handleDeleteBooking = async (id) => {
  if (!id) return;
  try {
    setDeletingBookingId(id);
    await axios.delete(`${API_BOOKING}/delete/${id}`);
    setBookings(prev => prev.filter(b => b._id !== id));
    showSnack("Booking deleted", "success");
  } catch (err) {
    console.error("Delete booking error:", err);
    showSnack(err?.response?.data?.message || "Failed to delete booking", "error");
  } finally {
    setDeletingBookingId(null);
  }
};


  const statusColor = (s) => {
    if (!s) return "gray";
    if (s.toLowerCase() === "pending") return "orange";
    if (s.toLowerCase() === "approved") return "green";
    if (s.toLowerCase() === "rejected") return "red";
    return "gray";
  };

  // ✅ Approve booking
  const handleApprove = async (bookingId, setSubmitting) => {
    try {
      setSubmitting(true);
      await axios.put(`${API_BOOKING}/approve/${bookingId}`);
      showSnack("Booking approved & user emailed", "success");
      setOpenBookingView(false);
      setBookings(prev => prev.map(b => (b._id === bookingId ? { ...b, status: "Approved" } : b)));
    } catch (err) {
      console.error("Approve error:", err);
      showSnack(err?.response?.data?.message || "Failed to approve booking", "error");
    } finally { setSubmitting(false); }
  };

  // ✅ Reject booking
  const handleReject = async (bookingId, reason, setSubmitting) => {
    try {
      setSubmitting(true);
      await axios.put(`${API_BOOKING}/reject/${bookingId}`, { reason });
      showSnack("Booking rejected & user emailed", "info");
      setOpenBookingView(false);
      setBookings(prev => prev.map(b => (b._id === bookingId ? { ...b, status: "Rejected" } : b)));
    } catch (err) {
      console.error("Reject error:", err);
      showSnack(err?.response?.data?.message || "Failed to reject booking", "error");
    } finally { setSubmitting(false); }
  };

  return (
    <Box sx={{ padding: 3 }}>
      <Typography variant="h5" gutterBottom>Package Bookings</Typography>

      {loadingBookings ? <CircularProgress /> : (
        <TableContainer component={Paper}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>#</TableCell>
                <TableCell>Customer</TableCell>
                <TableCell>Email</TableCell>
                <TableCell>Contact No</TableCell>
                <TableCell>Package</TableCell>
                <TableCell>Price</TableCell>
                <TableCell>Duration</TableCell>
                <TableCell>No of People</TableCell>
                <TableCell>Payment Proof</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {bookings.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={11} align="center">No bookings</TableCell>
                </TableRow>
              ) : bookings.map((b, i) => (
                <TableRow key={b._id}>
                  <TableCell>{i + 1}</TableCell>
                  <TableCell>{b.fullName}</TableCell>
                  <TableCell>{b.email}</TableCell>
                  <TableCell>{b.phone}</TableCell>
                  <TableCell>{b.packageTitle}</TableCell>
                  <TableCell>PKR {b.price}</TableCell>
                  <TableCell>{b.durationDays} {b.durationDays > 1 ? "Days" : "Day"}</TableCell>
                  <TableCell>{b.noOfPeople}</TableCell>
                  <TableCell>
                    {b.paymentImage ? (
                      <Avatar src={`http://localhost:8000/${b.paymentImage.replace(/\\/g, "/")}`} variant="rounded" sx={{ width: 60, height: 60 }} />
                    ) : "-"}
                  </TableCell>
                  <TableCell><b style={{ color: statusColor(b.status) }}>{b.status}</b></TableCell>
                  <TableCell>
                    <IconButton onClick={() => openBookingDetails(b)}><VisibilityIcon /></IconButton>
                    <IconButton color="error" onClick={() => handleDeleteBooking(b._id)} disabled={deletingBookingId === b._id}>
                      {deletingBookingId === b._id ? <CircularProgress size={20} /> : <DeleteIcon />}
                    </IconButton>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {/* Booking Details Modal */}
      <Dialog open={openBookingView} onClose={() => setOpenBookingView(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Booking Details</DialogTitle>
        <DialogContent>
          {viewingBooking ? (
            <Box sx={{ mt: 1 }}>
              <Typography><b>Customer Name:</b> {viewingBooking.fullName}</Typography>
              <Typography><b>Email:</b> {viewingBooking.email}</Typography>
              <Typography><b>Phone:</b> {viewingBooking.phone}</Typography>
              <Typography sx={{ mt: 1 }}><b>Package:</b> {viewingBooking.packageTitle}</Typography>
              <Typography><b>Price:</b> PKR {viewingBooking.price}</Typography>
              <Typography><b>Duration:</b> {viewingBooking.durationDays} Days</Typography>
              <Typography><b>No of People:</b> {viewingBooking.noOfPeople}</Typography>
              <Typography sx={{ mt: 1 }}><b>Start Date:</b> {safeDate(viewingBooking.startDate)}</Typography>
              <Typography><b>End Date:</b> {safeDate(viewingBooking.endDate)}</Typography>
              <Typography sx={{ mt: 1 }}><b>Status:</b> <span style={{ color: statusColor(viewingBooking.status) }}>{viewingBooking.status}</span></Typography>
              {viewingBooking.paymentImage && (
                <Box sx={{ mt: 2 }}>
                  <Typography><b>Payment Proof:</b></Typography>
                  <Avatar src={`http://localhost:8000/${viewingBooking.paymentImage.replace(/\\/g, "/")}`} variant="rounded" sx={{ width: 200, height: 150 }} />
                </Box>
              )}
              {viewingBooking.specialRequests && (
                <Typography sx={{ mt: 1 }}><b>Special Requests:</b> {viewingBooking.specialRequests}</Typography>
              )}

              {viewingBooking.status === "Pending" && (
                <Box sx={{ mt: 2, display: "flex", gap: 1 }}>
                  <Formik initialValues={{}} onSubmit={(values, { setSubmitting }) => handleApprove(viewingBooking._id, setSubmitting)}>
                    {({ handleSubmit, isSubmitting }) => (
                      <Form onSubmit={handleSubmit}>
                        <Button type="submit" variant="contained" disabled={isSubmitting}>
                          {isSubmitting ? "Processing..." : "Approve & Email"}
                        </Button>
                      </Form>
                    )}
                  </Formik>

                  <Formik initialValues={{ reason: "" }} onSubmit={(values, { setSubmitting }) => handleReject(viewingBooking._id, values.reason, setSubmitting)}>
                    {({ values, handleChange, handleSubmit, isSubmitting }) => (
                      <Form onSubmit={handleSubmit} style={{ display: "flex", gap: 8, alignItems: "center" }}>
                        <TextField name="reason" value={values.reason} onChange={handleChange} placeholder="Rejection reason (optional)" size="small" />
                        <Button type="submit" variant="outlined" color="error" disabled={isSubmitting}>
                          {isSubmitting ? "Rejecting..." : "Reject"}
                        </Button>
                      </Form>
                    )}
                  </Formik>
                </Box>
              )}
            </Box>
          ) : <Typography>Loading...</Typography>}
        </DialogContent>
      </Dialog>

      <Snackbar open={snack.open} autoHideDuration={4000} onClose={closeSnack}>
        <Alert onClose={closeSnack} severity={snack.severity} sx={{ width: "100%" }}>{snack.message}</Alert>
      </Snackbar>
    </Box>
  );
}
