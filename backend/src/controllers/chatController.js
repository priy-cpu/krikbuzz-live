
const {
  checkRateLimit,
  getRecentMessages,
  saveMessage
} = require('../services/chatService');

const { moderateMessage } = require('../services/moderationService');
const { broadcastChatMessage } = require('../websocket/socketServer');

// Get recent chat messages
async function getChatMessages(req, res) {
  try {
    const messages = await getRecentMessages(req.params.matchId);
    res.json(messages);
  } catch (error) {
    console.error('Chat history error:', error.message);
    res.status(500).json({ message: 'Unable to load chat messages' });
  }
}

// Send a chat message
async function sendChatMessage(req, res) {
  try {
    const userId = req.user.userId;
    const matchId = req.params.matchId;
    const text = req.body.text;

    if (typeof text !== 'string' || !text.trim() || text.length > 500) {
      return res.status(400).json({
        message: 'Message must contain 1–500 characters'
      });
    }

    if (!checkRateLimit(userId, matchId)) {
      return res.status(429).json({
        message: 'Maximum 5 messages allowed every 10 seconds'
      });
    }

    let allowed;

    try {
      allowed = await moderateMessage(text.trim());
    } catch (error) {
      console.error('AI moderation error:', error.message);
      return res.status(503).json({
        message: 'Chat moderation is temporarily unavailable. Please try again.'
      });
    }

    if (!allowed) {
      return res.status(422).json({
        message: 'Your message was blocked by chat moderation'
      });
    }

    const message = await saveMessage(userId, matchId, text);

    broadcastChatMessage({
      ...message,
      matchId
    });

    return res.status(201).json(message);

  } catch (error) {
    console.error('Send chat error:', error.message);
    return res.status(500).json({
      message: 'Unable to send chat message'
    });
  }
}

module.exports = {
  getChatMessages,
  sendChatMessage
};
