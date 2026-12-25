
const prisma = require('../config/prisma');

// Allow each user to send at most 5 messages in 10 seconds.
const messageTimestamps = new Map();

function checkRateLimit(userId, matchId) {
  const key = `${userId}:${matchId}`;
  const now = Date.now();
  const windowMs = 10 * 1000;

  const recentMessages = (messageTimestamps.get(key) || [])
    .filter(timestamp => now - timestamp < windowMs);

  if (recentMessages.length >= 5) {
    messageTimestamps.set(key, recentMessages);
    return false;
  }

  recentMessages.push(now);
  messageTimestamps.set(key, recentMessages);
  return true;
}

async function getRecentMessages(matchId) {
  return prisma.chatMessage.findMany({
    where: { matchId },
    include: {
      user: {
        select: { id: true, name: true }
      }
    },
    orderBy: { createdAt: 'desc' },
    take: 50
  }).then(messages => messages.reverse());
}

async function saveMessage(userId, matchId, text) {
  return prisma.chatMessage.create({
    data: {
      userId,
      matchId,
      text: text.trim()
    },
    include: {
      user: {
        select: { id: true, name: true }
      }
    }
  });
}

module.exports = {
  checkRateLimit,
  getRecentMessages,
  saveMessage
};
