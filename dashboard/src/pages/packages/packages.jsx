// src/components/dashboard/DashboardPackages.jsx
import React, { useEffect, useState } from "react";
import {
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper,
  IconButton, Typography, Avatar, Button, Dialog, DialogTitle, DialogContent,
  TextField, Box, Snackbar, Alert
} from "@mui/material";
import DeleteIcon from "@mui/icons-material/Delete";
import VisibilityIcon from "@mui/icons-material/Visibility";
import AddCircleOutlineIcon from "@mui/icons-material/AddCircleOutline";
import RemoveCircleOutlineIcon from "@mui/icons-material/RemoveCircleOutline";
import axios from "axios";
import { Formik, Form, FieldArray } from "formik";
import * as Yup from "yup";
import { useNavigate } from "react-router-dom";

const DashboardPackages = () => {
  const [packages, setPackages] = useState([]);
  const [openAddPackage, setOpenAddPackage] = useState(false);
  const [preview, setPreview] = useState(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [selectedPkg, setSelectedPkg] = useState(null);
  const [snack, setSnack] = useState({ open: false, msg: "", type: "success" });

  const navigate = useNavigate();

  // Fetch all packages
  const fetchPackages = async () => {
    try {
      const res = await axios.get("http://localhost:8000/api/packages");
      setPackages(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => { fetchPackages(); }, []);

  // Validation for Add Package
  const packageValidation = Yup.object({
    title: Yup.string().required("Required"),
    days: Yup.number().required("Required"),
    destinationName: Yup.string().required("Required"),
    price: Yup.number().required("Required"),
    image: Yup.mixed().nullable(),
  });

  // Add Package
  const handleAddPackage = async (values, { resetForm }) => {
    try {
      const formData = new FormData();
      formData.append("title", values.title);
      formData.append("days", values.days);
      formData.append("destinationName", values.destinationName);
      formData.append("price", values.price);
      formData.append("description", values.description);
      formData.append("status", values.status);
      formData.append("places", JSON.stringify(values.places.split(",").map(p => p.trim())));
      if (values.image) formData.append("image", values.image);

      const res = await axios.post("http://localhost:8000/api/packages", formData, {
        headers: { "Content-Type": "multipart/form-data" }
      });

      setPackages(prev => [res.data, ...prev]);
      resetForm();
      setPreview(null);
      setOpenAddPackage(false);
      setSnack({ open: true, msg: "✅ Package added!", type: "success" });
    } catch (err) {
      console.error(err);
      setSnack({ open: true, msg: "❌ Failed to add package", type: "error" });
    }
  };

  // Delete Package
  const handleDelete = async (pkg) => {
    try {
      await axios.delete(`http://localhost:8000/api/packages/${pkg._id}`);
      setPackages(prev => prev.filter(p => p._id !== pkg._id));
      setSnack({ open: true, msg: "🗑 Package deleted!", type: "info" });
    } catch (err) {
      console.error(err);
      setSnack({ open: true, msg: "❌ Delete failed", type: "error" });
    }
  };

  // Open Detail Modal
  const openDetailModal = async (pkg) => {
    try {
      const res = await axios.get(`http://localhost:8000/api/packageDetails/${pkg._id}/details`);
      const details = res.data;
      const prefill = {
        overview: details?.overview || "",
        itinerary: details?.itinerary?.length
          ? details.itinerary.map(it => it.description || "")
          : [""],
        services: details?.services?.length ? details.services : [""],
      };
      setSelectedPkg({ ...pkg, _detailsPrefill: prefill });
    } catch {
      setSelectedPkg({ ...pkg, _detailsPrefill: { overview: "", itinerary: [""], services: [""] } });
    }
    setDetailOpen(true);
  };

  // Save Package Details
  const handleSaveDetails = async (values) => {
    if (!selectedPkg) return;

    const body = {
      packageId: selectedPkg._id,
      overview: values.overview,
      itinerary: values.itinerary.map((desc, idx) => ({
        day: `Day ${idx + 1}`,
        description: typeof desc === "string" ? desc : desc?.description || ""
      })),
      services: values.services.filter(Boolean),
    };

    try {
      await axios.post(`http://localhost:8000/api/packageDetails/${selectedPkg._id}/details`, body);
      setSnack({ open: true, msg: "✅ Details saved!", type: "success" });
      setDetailOpen(false);
      setSelectedPkg(null);
    } catch (err) {
      console.error("Details save error:", err);
      setSnack({ open: true, msg: "❌ Save failed", type: "error" });
    }
  };

  return (
    <div style={{ padding: 20 }}>
      <Typography variant="h4" gutterBottom sx={{ fontWeight: "bold" }}>
        Travel Packages Management
      </Typography>

      <Button variant="contained" onClick={() => setOpenAddPackage(true)} sx={{ mb: 2 }}>
        + Add Package
      </Button>

      {/* Packages Table */}
      <TableContainer component={Paper}>
        <Table>
          <TableHead sx={{ background: "#e9f5ee" }}>
            <TableRow>
              <TableCell><b>Title</b></TableCell>
              <TableCell><b>Destination</b></TableCell>
              <TableCell><b>Price</b></TableCell>
              <TableCell><b>Image</b></TableCell>
              <TableCell align="center"><b>Add Detail</b></TableCell>
              <TableCell align="center"><b>Actions</b></TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {packages.length > 0 ? packages.map(pkg => (
              <TableRow key={pkg._id}>
                <TableCell>{pkg.title}</TableCell>
                <TableCell>{pkg.destinationName}</TableCell>
                <TableCell>PKR {pkg.price}</TableCell>
                <TableCell>
                  <Avatar
                    src={pkg.image ? `http://localhost:8000/${pkg.image.replace(/\\/g, "/")}` : ""}
                    variant="rounded"
                    sx={{ width: 56, height: 56 }}
                  />
                </TableCell>
                <TableCell align="center">
                  <Button variant="outlined" size="small" onClick={() => openDetailModal(pkg)}>
                    Add Detail
                  </Button>
                </TableCell>
                <TableCell align="center">
                  <IconButton color="primary" onClick={() => navigate(`/viewDetails`, { state: { id: pkg._id } })}>
                    <VisibilityIcon />
                  </IconButton>
                  <IconButton color="error" onClick={() => handleDelete(pkg)}>
                    <DeleteIcon />
                  </IconButton>
                </TableCell>
              </TableRow>
            )) : (
              <TableRow><TableCell colSpan={7} align="center">No Packages Found</TableCell></TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Add Package Dialog */}
      <Dialog open={openAddPackage} onClose={() => setOpenAddPackage(false)} fullWidth maxWidth="md">
        <DialogTitle>Add Package</DialogTitle>
        <DialogContent>
          <Formik
            initialValues={{
              title: "", days: 3, destinationName: "", location: "", price: 0,
              places: "", description: "", image: null, status: "Available"
            }}
            validationSchema={packageValidation}
            onSubmit={handleAddPackage}
          >
            {({ handleChange, setFieldValue, values }) => (
              <Form style={{ marginTop: 10 }}>
                <TextField label="Package Title" name="title" fullWidth onChange={handleChange} sx={{ mb: 2 }} />
                <TextField label="Days" name="days" type="number" fullWidth onChange={handleChange} sx={{ mb: 2 }} />
                <TextField label="Destination" name="destinationName" fullWidth onChange={handleChange} sx={{ mb: 2 }} />
           
                <TextField label="Price" name="price" type="number" fullWidth onChange={handleChange} sx={{ mb: 2 }} />
                <TextField label="Places (comma separated)" name="places" fullWidth onChange={handleChange} sx={{ mb: 2 }} />
                <TextField label="Description" name="description" fullWidth multiline rows={3} onChange={handleChange} sx={{ mb: 2 }} />

                {/* Image Upload */}
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files[0];
                    setFieldValue("image", file);
                    setPreview(URL.createObjectURL(file));
                  }}
                />
                {preview && (
                  <img src={preview} alt="Preview" style={{ width: 120, height: 80, marginTop: 10, borderRadius: 8 }} />
                )}

                <Button type="submit" fullWidth variant="contained" sx={{ mt: 3 }}>Add Package</Button>
              </Form>
            )}
          </Formik>
        </DialogContent>
      </Dialog>

      {/* Add Detail Dialog */}
      <Dialog open={detailOpen} onClose={() => { setDetailOpen(false); setSelectedPkg(null); }} fullWidth maxWidth="md">
        <DialogTitle>Add / Edit Package Details</DialogTitle>
        <DialogContent>
          {selectedPkg && (
            <Formik
              enableReinitialize
              initialValues={{
                overview: selectedPkg._detailsPrefill?.overview || "",
                itinerary: selectedPkg._detailsPrefill?.itinerary || [""],
                services: selectedPkg._detailsPrefill?.services || [""],
              }}
              onSubmit={handleSaveDetails}
            >
              {({ values, handleChange }) => (
                <Form>
                  <TextField
                    label="Overview"
                    name="overview"
                    fullWidth
                    multiline
                    rows={3}
                    value={values.overview}
                    onChange={handleChange}
                    sx={{ mb: 3 }}
                  />

                  <Typography variant="subtitle1"><b>Itinerary</b></Typography>
                  <FieldArray name="itinerary" render={(arrayHelpers) => (
                    <Box>
                      {values.itinerary.map((t, idx) => (
                        <Box key={idx} sx={{ display: "flex", gap: 1, mb: 2 }}>
                          <TextField
                            label={`Day ${idx + 1} Description`}
                            name={`itinerary.${idx}`}
                            fullWidth
                            value={t}
                            onChange={handleChange}
                          />
                          <IconButton color="error" onClick={() => arrayHelpers.remove(idx)} disabled={values.itinerary.length === 1}>
                            <RemoveCircleOutlineIcon />
                          </IconButton>
                          <IconButton color="primary" onClick={() => arrayHelpers.insert(idx + 1, "")}>
                            <AddCircleOutlineIcon />
                          </IconButton>
                        </Box>
                      ))}
                    </Box>
                  )} />

                  <Typography variant="subtitle1"><b>Services</b></Typography>
                  <FieldArray name="services" render={(arrayHelpers) => (
                    <Box>
                      {values.services.map((s, idx) => (
                        <Box key={idx} sx={{ display: "flex", gap: 1, mb: 2 }}>
                          <TextField
                            label={`Service ${idx + 1}`}
                            name={`services.${idx}`}
                            fullWidth
                            value={s}
                            onChange={handleChange}
                          />
                          <IconButton color="error" onClick={() => arrayHelpers.remove(idx)} disabled={values.services.length === 1}>
                            <RemoveCircleOutlineIcon />
                          </IconButton>
                          <IconButton color="primary" onClick={() => arrayHelpers.insert(idx + 1, "")}>
                            <AddCircleOutlineIcon />
                          </IconButton>
                        </Box>
                      ))}
                    </Box>
                  )} />

                  <Button type="submit" variant="contained" fullWidth sx={{ mt: 2 }}>Save Details</Button>
                </Form>
              )}
            </Formik>
          )}
        </DialogContent>
      </Dialog>

      {/* Snackbar */}
      <Snackbar open={snack.open} autoHideDuration={3000} onClose={() => setSnack({ ...snack, open: false })}>
        <Alert severity={snack.type}>{snack.msg}</Alert>
      </Snackbar>
    </div>
  );
};

export default DashboardPackages;
