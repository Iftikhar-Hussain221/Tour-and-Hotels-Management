const express = require('express');
const router = express.Router();
const { createContact } = require('../../controllers/public/contactController');

// Public route - no authentication required
router.post('/', createContact);

module.exports = router;