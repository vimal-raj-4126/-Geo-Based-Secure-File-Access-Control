const express = require('express');
const router = express.Router();

// Import models — paths un project structure-ku match aaganum
const User = require('../models/User');
const Document = require('../models/Document');
const AccessLog = require('../models/AccessLog');

router.get('/stats', async (req, res) => {
  try {
    const totals = {
      users: await User.countDocuments(),
      documents: await Document.countDocuments(),
      accessEvents: await AccessLog.countDocuments(),
      successfulViews: await AccessLog.countDocuments({
        viewed: true,
      }),
    };

    res.json({ totals });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;