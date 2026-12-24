
const prisma = require('../config/prisma');

const BUCKETS = ['0-5', '6-10', '11+'];

function getBucket(runs) {
  if (runs <= 5) return '0-5';
  if (runs <= 10) return '6-10';
  return '11+';
}

function calculatePoints(predicted, actual) {
  if (predicted === actual) return 10;

  const predictedIndex = BUCKETS.indexOf(predicted);
  const actualIndex = BUCKETS.indexOf(actual);

  if (Math.abs(predictedIndex - actualIndex) === 1) {
    return 3;
  }

  return 0;
}

async function scoreCompletedOver(matchId, innings, over) {
  const balls = await prisma.ball.findMany({
    where: { matchId, innings, over }
  });

  const legalBalls = balls.filter(ball => ball.legalDelivery).length;

  // Score only after six legal deliveries.
  if (legalBalls < 6) {
    return { scored: false, reason: 'Over not completed' };
  }

  const totalRuns = balls.reduce(
    (sum, ball) => sum + ball.totalRuns,
    0
  );

  const actualBucket = getBucket(totalRuns);

  const predictions = await prisma.prediction.findMany({
    where: { matchId, innings, over }
  });

  for (const prediction of predictions) {
    const points = calculatePoints(prediction.bucket, actualBucket);

    await prisma.prediction.update({
      where: { id: prediction.id },
      data: { points }
    });
  }

  return {
    scored: true,
    over,
    totalRuns,
    actualBucket,
    predictionsScored: predictions.length
  };
}

module.exports = {
  scoreCompletedOver
};
