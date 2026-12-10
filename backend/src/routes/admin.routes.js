const express = require('express');
const { getPendingVerifications, verifyUser } = require('../controllers/admin.controller');
const { verifyToken, requireRole } = require('../middleware/auth');

const router = express.Router();

router.get('/pending', verifyToken, requireRole('SUPER_ADMIN'), getPendingVerifications);
router.patch('/verify/:userId', verifyToken, requireRole('SUPER_ADMIN'), verifyUser);

module.exports = router;
