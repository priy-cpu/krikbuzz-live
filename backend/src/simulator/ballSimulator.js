
const prisma = require('../config/prisma');
const { broadcastBall } = require('../websocket/socketServer');
const { scoreCompletedOver } = require('../services/predictionScoringService');

const MATCH_ID = 'demo';
const INTERVAL = 3000;

function generateDelivery() {
  const outcomes = [
    { batterRuns: 0, extras: 0, legalDelivery: true, wicket: false },
    { batterRuns: 1, extras: 0, legalDelivery: true, wicket: false },
    { batterRuns: 2, extras: 0, legalDelivery: true, wicket: false },
    { batterRuns: 3, extras: 0, legalDelivery: true, wicket: false },
    { batterRuns: 4, extras: 0, legalDelivery: true, wicket: false },
    { batterRuns: 6, extras: 0, legalDelivery: true, wicket: false },
    { batterRuns: 0, extras: 0, legalDelivery: true, wicket: true },
    { batterRuns: 0, extras: 1, legalDelivery: false, wicket: false },
    { batterRuns: 0, extras: 1, legalDelivery: false, wicket: false }
  ];

  return outcomes[Math.floor(Math.random() * outcomes.length)];
}

async function simulateBall() {
  const match = await prisma.match.findUnique({
    where: { id: MATCH_ID }
  });

  if (!match || match.status !== 'LIVE') return;

  // Sequence number is unique across the entire match.
  const lastBall = await prisma.ball.findFirst({
    where: { matchId: MATCH_ID },
    orderBy: { seq: 'desc' }
  });

  const seq = (lastBall?.seq || 0) + 1;

  // Count only legal deliveries in the current innings.
  const legalBalls = await prisma.ball.count({
    where: {
      matchId: MATCH_ID,
      innings: match.innings,
      legalDelivery: true
    }
  });

  const delivery = generateDelivery();

  const ball = await prisma.ball.create({
    data: {
      matchId: MATCH_ID,
      seq,
      innings: match.innings,
      over: Math.floor(legalBalls / 6),
      ball: (legalBalls % 6) + 1,
      batterRuns: delivery.batterRuns,
      extras: delivery.extras,
      totalRuns: delivery.batterRuns + delivery.extras,
      legalDelivery: delivery.legalDelivery,
      wicket: delivery.wicket
    }
  });

  // Broadcast the newly stored delivery to connected fans.
  broadcastBall(ball);
  if (ball.legalDelivery && ball.ball === 6) {
  const result = await scoreCompletedOver(
    MATCH_ID,
    ball.innings,
    ball.over
  );

  console.log('Prediction scoring:', result);
}

  const updatedLegalBalls =
    legalBalls + (delivery.legalDelivery ? 1 : 0);

  await prisma.match.update({
    where: { id: MATCH_ID },
    data: {
      currentOver: Math.floor(updatedLegalBalls / 6)
    }
  });

  console.log(
    `Ball ${ball.seq}: ${ball.totalRuns} runs, wicket: ${ball.wicket}`
  );
}

async function startSimulator() {
  console.log('Cricket ball simulator started');

  async function run() {
    try {
      await simulateBall();
    } catch (error) {
      console.error('Simulator error:', error.message);
    }

    setTimeout(run, INTERVAL);
  }

  run();
}

module.exports = { startSimulator };
