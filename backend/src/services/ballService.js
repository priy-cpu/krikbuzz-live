
const prisma = require('../config/prisma');

async function getBallFeed(matchId, afterSeq = 0) {
  const match = await prisma.match.findUnique({
    where: { id: matchId }
  });

  if (!match) {
    throw new Error('Match not found');
  }

  const balls = await prisma.ball.findMany({
    where: {
      matchId,
      innings: match.innings,
      seq: {
        gt: afterSeq
      }
    },
    orderBy: {
      seq: 'asc'
    },
    take: 100
  });

  return balls;
}

module.exports = { getBallFeed };
