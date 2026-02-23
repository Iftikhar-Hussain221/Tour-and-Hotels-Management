import React, { useEffect, useState } from "react";
import {
  Box, Typography, Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  IconButton, Dialog, DialogTitle, DialogContent, Button, TextField, CircularProgress, Snackbar, Alert
} from "@mui/material";
import VisibilityIcon from "@mui/icons-material/Visibility";
import DeleteIcon from "@mui/icons-material/Delete";
import axios from "axios";
import { Formik, Form } from "formik";

const API_BASE = "http://localhost:8000/api/customizepackages";

export default function CustomizePackageDashboard() {
  const [packages, setPackages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedPackage, setSelectedPackage] = useState(null);
  const [openModal, setOpenModal] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [approving, setApproving] = useState(false); // ✅ new state
  const [snack, setSnack] = useState({ open: false, severity: "success", message: "" });

  const showSnack = (msg, severity = "success") => setSnack({ open: true, message: msg, severity });
  const closeSnack = () => setSnack(prev => ({ ...prev, open: false }));

  useEffect(() => {
    fetchPackages();
  }, []);

  const fetchPackages = async () => {
    setLoading(true);
    try {
      const res = await axios.get(API_BASE);
      setPackages(res.data);
    } catch (err) {
      console.error("Error fetching packages:", err);
      showSnack("Failed to fetch packages", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleView = (pkg) => {
    setSelectedPackage(pkg);
    setOpenModal(true);
  };

  const handleDelete = async (id) => {
    try {
      setDeletingId(id);
      await axios.delete(`${API_BASE}/${id}`);
      setPackages(prev => prev.filter(p => p._id !== id));
      showSnack("Package deleted", "success");
    } catch (err) {
      console.error(err);
      showSnack("Failed to delete package", "error");
    } finally {
      setDeletingId(null);
    }
  };

  const handleReject = async (reason, setSubmitting) => {
    if (!selectedPackage) return;
    try {
      setSubmitting(true);
      await axios.put(`${API_BASE}/reject/${selectedPackage._id}`, { reason });
      showSnack("Package rejected", "info");
      setOpenModal(false);
      fetchPackages();
    } catch (err) {
      console.error(err);
      showSnack("Failed to reject package", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const statusColor = (s) => {
    if (!s) return "gray";
    if (s.toLowerCase() === "pending") return "orange";
    if (s.toLowerCase() === "approved") return "green";
    if (s.toLowerCase() === "rejected") return "red";
    return "gray";
  };

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h5" gutterBottom>Customized Tour Packages</Typography>

      {loading ? <CircularProgress /> : (
        <TableContainer component={Paper}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>#</TableCell>
                <TableCell>Name</TableCell>
                <TableCell>Email</TableCell>
                <TableCell>Phone</TableCell>
                <TableCell>People</TableCell>
                <TableCell>Duration</TableCell>
                <TableCell>Status</TableCell>
                <TableCell align="center">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {packages.length === 0 && (
                <TableRow><TableCell colSpan={8} align="center">No packages</TableCell></TableRow>
              )}
              {packages.map((p, i) => (
                <TableRow key={p._id}>
                  <TableCell>{i + 1}</TableCell>
                  <TableCell>{p.fullName}</TableCell>
                  <TableCell>{p.email}</TableCell>
                  <TableCell>{p.phone}</TableCell>
                  <TableCell>{p.numberOfPeople}</TableCell>
                  <TableCell>{p.durationDays} Days</TableCell>
                  <TableCell><b style={{ color: statusColor(p.status) }}>{p.status}</b></TableCell>
                  <TableCell align="center">
                    <IconButton onClick={() => handleView(p)}><VisibilityIcon /></IconButton>
                    <IconButton
                      color="error"
                      onClick={() => handleDelete(p._id)}
                      disabled={deletingId === p._id}
                    >
                      {deletingId === p._id ? <CircularProgress size={20} /> : <DeleteIcon />}
                    </IconButton>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {/* Modal */}
      <Dialog open={openModal} onClose={() => setOpenModal(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Package Details</DialogTitle>
        <DialogContent>
          {selectedPackage && (
            <Box sx={{ mt: 1, display: "flex", flexDirection: "column", gap: 1 }}>
              <Typography><b>Name:</b> {selectedPackage.fullName}</Typography>
              <Typography><b>Email:</b> {selectedPackage.email}</Typography>
              <Typography><b>Phone:</b> {selectedPackage.phone}</Typography>
              <Typography><b>People:</b> {selectedPackage.numberOfPeople}</Typography>
              <Typography><b>Duration:</b> {selectedPackage.durationDays} Days</Typography>
              <Typography><b>Destinations:</b> {selectedPackage.destinationPlaces.join(", ")}</Typography>
              <Typography><b>Accommodation:</b> {selectedPackage.accommodationType}</Typography>
              <Typography><b>Transport:</b> {selectedPackage.transportType}</Typography>
              <Typography><b>Start Date:</b> {selectedPackage.startDate}</Typography>
              <Typography><b>Meals Included:</b> {selectedPackage.mealsIncluded ? "Yes" : "No"}</Typography>
              {selectedPackage.specialRequests && <Typography><b>Special Requests:</b> {selectedPackage.specialRequests}</Typography>}

              <Formik
                initialValues={{ reason: "" }}
                onSubmit={(values, { setSubmitting }) => handleReject(values.reason, setSubmitting)}
              >
                {({ values, handleChange, handleSubmit, isSubmitting }) => (
                  <Form onSubmit={handleSubmit} style={{ marginTop: 10, display: "flex", gap: 8, alignItems: "center" }}>
                    {selectedPackage.status === "Pending" && (
                      <>
                        {/* ✅ Approve Button with local state */}
                        <Button
                          type="button"
                          variant="contained"
                          color="success"
                          disabled={approving}
                          onClick={async () => {
                            setApproving(true);
                            try {
                              await axios.put(`${API_BASE}/approve/${selectedPackage._id}`);
                              showSnack("Package approved", "success");
                              setOpenModal(false);
                              fetchPackages();
                            } catch (err) {
                              console.error(err);
                              showSnack("Failed to approve package", "error");
                            } finally {
                              setApproving(false);
                            }
                          }}
                        >
                          {approving ? "Approving..." : "Approve"}
                        </Button>

                        <TextField
                          name="reason"
                          placeholder="Rejection reason"
                          size="small"
                          value={values.reason}
                          onChange={handleChange}
                        />
                        <Button type="submit" variant="outlined" color="error" disabled={isSubmitting}>
                          {isSubmitting ? "Rejecting..." : "Reject"}
                        </Button>
                      </>
                    )}
                  </Form>
                )}
              </Formik>
            </Box>
          )}
        </DialogContent>
      </Dialog>

      <Snackbar
        anchorOrigin={{ vertical: "bottom", horizontal: "left" }} // ✅ bottom-left
        open={snack.open}
        autoHideDuration={4500}
        onClose={closeSnack}
      >
        <Alert onClose={closeSnack} severity={snack.severity} sx={{ width: "100%" }}>
          {snack.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}
