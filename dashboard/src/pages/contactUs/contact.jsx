import React, { useEffect, useState } from "react";
import {
  Box,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TableContainer,
  Paper,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  Button,
  TextField,
  Snackbar,
  Alert,
  CircularProgress,
} from "@mui/material";
import VisibilityIcon from "@mui/icons-material/Visibility";
import DeleteIcon from "@mui/icons-material/Delete";
import axios from "axios";

const API = "http://localhost:8000/api/contact";

export default function ContactDashboard() {
  const [messages, setMessages] = useState([]);
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState(null);
  const [reply, setReply] = useState("");

  // Snack bar state (like RentCar)
  const [snack, setSnack] = useState({ open: false, severity: "success", message: "" });

  const showSnack = (message, severity = "success") => {
    setSnack({ open: true, severity, message });
  };

  const closeSnack = () => setSnack(prev => ({ ...prev, open: false }));

  const fetchMessages = async () => {
    try {
      const res = await axios.get(API);
      setMessages(res.data);
    } catch (err) {
      console.error(err);
      showSnack("Failed to fetch messages", "error");
    }
  };

  useEffect(() => {
    fetchMessages();
  }, []);

  // ---------------- Delete Message ----------------
  const handleDelete = async (id) => {
    try {
      await axios.delete(`${API}/delete/${id}`);
      setMessages(prev => prev.filter(m => m._id !== id));
      showSnack("Message deleted successfully", "success");
    } catch (err) {
      console.error(err);
      showSnack("Failed to delete message", "error");
    }
  };

  // ---------------- Reply Email ----------------
  const handleReply = async () => {
    if (!reply.trim()) return;

    try {
      await axios.post(`${API}/reply`, {
        to: selected.email,
        subject: `Reply to your message: ${selected.subject}`,
        message: reply,
      });

      setReply("");
      setOpen(false);
      showSnack(`Reply sent to ${selected.email}`, "success");
    } catch (err) {
      console.error(err);
      showSnack("Failed to send reply", "error");
    }
  };

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h5" gutterBottom>
        Contact Messages
      </Typography>

      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell><b>Name</b></TableCell>
              <TableCell><b>Email</b></TableCell>
              <TableCell><b>Phone</b></TableCell>
              <TableCell><b>Subject</b></TableCell>
              <TableCell align="center"><b>Action</b></TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {messages.length === 0 && (
              <TableRow>
                <TableCell colSpan={5} align="center">
                  {messages.length === 0 ? <CircularProgress size={24} /> : "No messages"}
                </TableCell>
              </TableRow>
            )}
            {messages.map((m) => (
              <TableRow key={m._id}>
                <TableCell>{m.firstName} {m.lastName}</TableCell>
                <TableCell>{m.email}</TableCell>
                <TableCell>{m.phone}</TableCell>
                <TableCell>{m.subject}</TableCell>
                <TableCell align="center">
                  <IconButton onClick={() => { setSelected(m); setOpen(true); }}>
                    <VisibilityIcon />
                  </IconButton>
                  <IconButton onClick={() => handleDelete(m._id)} sx={{ color: "red" }}>
                    <DeleteIcon />
                  </IconButton>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Details Dialog */}
      <Dialog open={open} onClose={() => setOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Message Details</DialogTitle>
        <DialogContent>
          {selected ? (
            <Box>
              <Typography><b>From:</b> {selected.firstName} {selected.lastName}</Typography>
              <Typography><b>Email:</b> {selected.email}</Typography>
              <Typography><b>Message:</b> {selected.message}</Typography>

              <TextField
                label="Reply Message"
                multiline
                rows={4}
                fullWidth
                sx={{ mt: 2 }}
                value={reply}
                onChange={(e) => setReply(e.target.value)}
              />

              <Button
                variant="contained"
                sx={{ mt: 2, background: "#239753" }}
                onClick={handleReply}
              >
                Send Reply
              </Button>
            </Box>
          ) : (
            <CircularProgress />
          )}
        </DialogContent>
      </Dialog>

      {/* Snackbar (exactly like RentCar) */}
     {/* Snackbar (exactly like RentCar, but bottom-left) */}
<Snackbar
  open={snack.open}
  autoHideDuration={4500}
  onClose={closeSnack}
  anchorOrigin={{ vertical: "bottom", horizontal: "left" }}
>
  <Alert onClose={closeSnack} severity={snack.severity} sx={{ width: "100%" }}>
    {snack.message}
  </Alert>
</Snackbar>

    </Box>
  );
}
