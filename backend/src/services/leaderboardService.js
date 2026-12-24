
const prisma = require('../config/prisma');

async function getLeaderboard(matchId) {
  const predictions = await prisma.prediction.findMany({
    where: { matchId },
    include: {
      user: {
        select: {
          id: true,
          name: true
        }
      }
    }
  });

  const leaderboard = new Map();

  for (const prediction of predictions) {
    const userId = prediction.userId;

    if (!leaderboard.has(userId)) {
      leaderboard.set(userId, {
        userId,
        name: prediction.user.name,
        points: 0,
        predictions: 0
      });
    }

    const player = leaderboard.get(userId);
    player.points += prediction.points;
    player.predictions += 1;
  }

  return Array.from(leaderboard.values())
    .sort((a, b) => b.points - a.points);
}

module.exports = { getLeaderboard };
