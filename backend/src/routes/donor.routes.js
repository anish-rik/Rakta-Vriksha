const express = require('express');
const {
  getMyDonorProfile,
  updateMyAvailability,
  updateMyProfile,
  searchDonors,
  getDonorById,
  updateAvailabilityById
} = require('../controllers/donor.controller');
const { verifyToken } = require('../middleware/auth');

const router = express.Router();

router.get('/me', verifyToken, getMyDonorProfile);
router.patch('/availability', verifyToken, updateMyAvailability);
router.patch('/profile', verifyToken, updateMyProfile);
router.get('/search', searchDonors);
router.get('/:id', getDonorById);
router.patch('/:id/availability', updateAvailabilityById);

module.exports = router;
