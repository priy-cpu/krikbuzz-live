
const prisma = require('../config/prisma');

async function getUpcomingOver(matchId) {
  const match = await prisma.match.findUnique({
    where: { id: matchId }
  });

  if (!match || match.status !== 'LIVE') {
    throw new Error('Live match not found');
  }

  const ballsInCurrentOver = await prisma.ball.count({
    where: {
      matchId,
      innings: match.innings,
      over: match.currentOver
    }
  });

  // If the current over has started, target the next over.
  return ballsInCurrentOver === 0
    ? match.currentOver
    : match.currentOver + 1;
}

async function submitPrediction(userId, matchId, bucket) {
  const allowedBuckets = ['0-5', '6-10', '11+'];

  if (!allowedBuckets.includes(bucket)) {
    throw new Error('Invalid prediction bucket');
  }

  const match = await prisma.match.findUnique({
    where: { id: matchId }
  });

  if (!match || match.status !== 'LIVE') {
    throw new Error('Live match not found');
  }

  const targetOver = await getUpcomingOver(matchId);

  try {
    return await prisma.prediction.create({
      data: {
        userId,
        matchId,
        innings: match.innings,
        over: targetOver,
        bucket
      }
    });
  } catch (error) {
    if (error.code === 'P2002') {
      throw new Error('You have already predicted for this over');
    }
    throw error;
  }
}

module.exports = {
  getUpcomingOver,
  submitPrediction
};
