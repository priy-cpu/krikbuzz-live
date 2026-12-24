
const express = require('express');
const router = express.Router();

const { getScoreboard } = require('../services/scoreboardService');
const { getBallFeed } = require('../services/ballService');

const {
  getPredictionOver,
  createPrediction
} = require('../controllers/predictionController');

const { authenticateToken } = require('../middleware/authMiddleware');

// Scoreboard API
router.get('/:matchId/scoreboard', async (req, res) => {
  try {
    const scoreboard = await getScoreboard(req.params.matchId);
    res.json(scoreboard);
  } catch (error) {
    res.status(404).json({ error: error.message });
  }
});

// Ball feed API
router.get('/:matchId/balls', async (req, res) => {
  try {
    const afterSeq = Number(req.query.afterSeq || 0);

    if (!Number.isInteger(afterSeq) || afterSeq < 0) {
      return res.status(400).json({ error: 'Invalid afterSeq' });
    }

    const balls = await getBallFeed(req.params.matchId, afterSeq);
    res.json(balls);
  } catch (error) {
    res.status(404).json({ error: error.message });
  }
});

// Get prediction over
router.get(
  '/:matchId/predictions/over',
  authenticateToken,
  getPredictionOver
);

// Submit prediction
router.post(
  '/:matchId/predictions',
  authenticateToken,
  createPrediction
);

module.exports = router;
