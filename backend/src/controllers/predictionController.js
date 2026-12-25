
const {
  getUpcomingOver,
  submitPrediction
} = require('../services/predictionService');

async function getPredictionOver(req, res) {
  try {
    const over = await getUpcomingOver(req.params.matchId);

    res.json({
      over,
      buckets: ['0-5', '6-10', '11+']
    });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
}

async function createPrediction(req, res) {
  try {
    const { bucket, over } = req.body;

    const prediction = await submitPrediction(
      req.user.userId,
      req.params.matchId,
      over,
      bucket
    );

    res.status(201).json({
      message: 'Prediction submitted successfully',
      prediction
    });
  } catch (error) {
    const status =
      error.message.includes('already predicted') ||
      error.message.includes('locked') ||
      error.message.includes('over has changed')
        ? 409
        : 400;

    res.status(status).json({ error: error.message });
  }
}

module.exports = {
  getPredictionOver,
  createPrediction
};
