
const express = require('express');
const { getScoreboard } = require('../services/scoreboardService');
const { getBallFeed } = require('../services/ballService');

const router = express.Router();

router.get('/:matchId/scoreboard', async (req, res) => {
  try {
    const scoreboard = await getScoreboard(req.params.matchId);
    res.json(scoreboard);
  } catch (error) {
    res.status(404).json({ error: error.message });
  }
});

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

module.exports = router;
