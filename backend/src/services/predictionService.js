
const prisma = require('../config/prisma');

const ALLOWED_BUCKETS = ['0-5', '6-10', '11+'];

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

  return ballsInCurrentOver === 0
    ? match.currentOver
    : match.currentOver + 1;
}

async function submitPrediction(userId, matchId, requestedOver, bucket) {
  if (!ALLOWED_BUCKETS.includes(bucket)) {
    throw new Error('Invalid prediction bucket');
  }

  if (!Number.isInteger(requestedOver) || requestedOver < 0) {
    throw new Error('Invalid prediction over');
  }

  const match = await prisma.match.findUnique({
    where: { id: matchId }
  });

  if (!match || match.status !== 'LIVE') {
    throw new Error('Live match not found');
  }

  const actualUpcomingOver = await getUpcomingOver(matchId);

  if (requestedOver !== actualUpcomingOver) {
    throw new Error('This over has changed. Please refresh and try again.');
  }

  const ballsAlreadyPlayed = await prisma.ball.count({
    where: {
      matchId,
      innings: match.innings,
      over: requestedOver
    }
  });

  if (ballsAlreadyPlayed > 0) {
    throw new Error('Predictions are locked for this over');
  }

  try {
    return await prisma.prediction.create({
      data: {
        userId,
        matchId,
        innings: match.innings,
        over: requestedOver,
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
