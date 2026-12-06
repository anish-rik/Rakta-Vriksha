const express = require('express');
const { listBanks } = require('../controllers/bank.controller');

const router = express.Router();

router.get('/', listBanks);

module.exports = router;
