
const express = require('express');
const router = express.Router();

const {
  authenticateToken,
  requireRole
} = require('../middleware/authMiddleware');

router.get(
  '/test',
  authenticateToken,
  requireRole('ADMIN'),
  (req, res) => {
    res.json({
      message: 'Admin access granted',
      user: req.user
    });
  }
);

module.exports = router;
