const express = require('express');
const {
  listBanks,
  searchStock,
  updateStock,
  requestFromBank
} = require('../controllers/bank.controller');
const { verifyToken, optionalAuth, requireRole } = require('../middleware/auth');

const router = express.Router();

router.get('/', listBanks);
router.get('/stock', searchStock);
router.patch('/:id/stock', verifyToken, requireRole('BANK_ADMIN', 'SUPER_ADMIN'), updateStock);
router.post('/:id/request', optionalAuth, requestFromBank);

module.exports = router;
