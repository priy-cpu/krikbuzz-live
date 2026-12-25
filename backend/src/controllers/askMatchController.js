const { askMatch } = require('../services/askMatchService');

async function handleAskMatch(req, res) {
  try {
    const { question } = req.body;
    const { matchId } = req.params;

    if (
      typeof question !== 'string' ||
      !question.trim() ||
      question.length > 300
    ) {
      return res.status(400).json({
        message: 'Question must contain 1–300 characters.'
      });
    }

    const answer = await askMatch(
      question.trim(),
      matchId
    );

    return res.status(200).json({
      question: question.trim(),
      answer
    });

  } catch (error) {
    console.error('Ask Match controller error:', error.message);

    return res.status(503).json({
      message: 'Ask Match is temporarily unavailable.'
    });
  }
}

module.exports = { handleAskMatch };