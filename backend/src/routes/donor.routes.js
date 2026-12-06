const express = require('express');
const {
  searchDonors,
  getDonorById,
  updateAvailability
} = require('../controllers/donor.controller');

const router = express.Router();

router.get('/search', searchDonors);
router.get('/:id', getDonorById);
router.patch('/:id/availability', updateAvailability);

module.exports = router;
