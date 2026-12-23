
const prisma = require('../config/prisma');

async function getScoreboard(matchId) {
  const match = await prisma.match.findUnique({
    where: { id: matchId }
  });

  if (!match) {
    throw new Error('Match not found');
  }

  const balls = await prisma.ball.findMany({
    where: {
      matchId,
      innings: match.innings
    },
    orderBy: {
      seq: 'asc'
    }
  });

  const totalRuns = balls.reduce(
    (sum, ball) => sum + ball.totalRuns,
    0
  );

  const wickets = balls.filter(
    ball => ball.wicket
  ).length;

  const legalBalls = balls.filter(
    ball => ball.legalDelivery
  ).length;

  const overs = `${Math.floor(legalBalls / 6)}.${legalBalls % 6}`;

  const runRate = legalBalls === 0
    ? 0
    : Number((totalRuns / (legalBalls / 6)).toFixed(2));

  return {
    matchId,
    status: match.status,
    innings: match.innings,
    runs: totalRuns,
    wickets,
    overs,
    runRate
  };
}

module.exports = { getScoreboard };
