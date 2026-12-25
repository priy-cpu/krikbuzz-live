
const express = require('express');
const router = express.Router();

const { getScoreboard } = require('../services/scoreboardService');
const { getBallFeed } = require('../services/ballService');
const { getLeaderboard } = require('../services/leaderboardService');
const { handleAskMatch } = require('../controllers/askMatchController');

const {
  getPredictionOver,
  createPrediction
} = require('../controllers/predictionController');

const {
  getChatMessages,
  sendChatMessage
} = require('../controllers/chatController');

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

// Prediction APIs
router.get(
  '/:matchId/predictions/over',
  authenticateToken,
  getPredictionOver
);

router.post(
  '/:matchId/predictions',
  authenticateToken,
  createPrediction
);

// Leaderboard API
router.get('/:matchId/leaderboard', async (req, res) => {
  try {
    const leaderboard = await getLeaderboard(req.params.matchId);
    res.json(leaderboard);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Chat APIs
router.get('/:matchId/chat', getChatMessages);
// Ask the Match AI
router.post('/:matchId/ask', handleAskMatch);

router.post(
  '/:matchId/chat',
  authenticateToken,
  sendChatMessage
);

module.exports = router;
