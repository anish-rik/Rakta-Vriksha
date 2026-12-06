const express = require('express');
const {
  listRequests,
  getRequestById,
  createRequest,
  updateRequestStatus
} = require('../controllers/request.controller');

const router = express.Router();

router.get('/', listRequests);
router.get('/:id', getRequestById);
router.post('/', createRequest);
router.patch('/:id/status', updateRequestStatus);

module.exports = router;
