const express = require('express');
const {
  listRequests,
  getRequestById,
  createRequest,
  respondToRequest,
  updateRequestStatus,
  closeRequest
} = require('../controllers/request.controller');
const { optionalAuth } = require('../middleware/auth');

const router = express.Router();

router.get('/', optionalAuth, listRequests);
router.get('/:id', optionalAuth, getRequestById);
router.post('/', optionalAuth, createRequest);
router.post('/:id/respond', optionalAuth, respondToRequest);
router.patch('/:id/status', optionalAuth, updateRequestStatus);
router.post('/:id/close', optionalAuth, closeRequest);

module.exports = router;
