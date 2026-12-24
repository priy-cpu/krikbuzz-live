
const {
  getUpcomingOver,
  submitPrediction
} = require('../services/predictionService');

async function getPredictionOver(req, res) {
  try {
    const over = await getUpcomingOver(req.params.matchId);
    res.json({ over, buckets: ['0-5', '6-10', '11+'] });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
}

async function createPrediction(req, res) {
  try {
    const { bucket } = req.body;

    const prediction = await submitPrediction(
      req.user.userId,
      req.params.matchId,
      bucket
    );

    res.status(201).json({
      message: 'Prediction submitted successfully',
      prediction
    });
  } catch (error) {
    const status = error.message.includes('already predicted') ? 409 : 400;
    res.status(status).json({ error: error.message });
  }
}

module.exports = {
  getPredictionOver,
  createPrediction
};
