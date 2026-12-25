const prisma = require('../config/prisma');
const { broadcastBall } = require('../websocket/socketServer');
const { scoreCompletedOver } = require('../services/predictionScoringService');
const { generateBallCommentary } = require('../services/commentaryService');

const MATCH_ID = 'demo';

const BALL_INTERVAL = 3000;
const MAX_OVERS = 20;
const MAX_WICKETS = 10;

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

  if (!match || match.status !== 'LIVE') {
    return false;
  }

  const lastBall = await prisma.ball.findFirst({
    where: { matchId: MATCH_ID },
    orderBy: { seq: 'desc' }
  });

  const seq = (lastBall?.seq || 0) + 1;

  const inningsBalls = await prisma.ball.findMany({
    where: {
      matchId: MATCH_ID,
      innings: match.innings
    }
  });

  const legalBalls = inningsBalls.filter(
    ball => ball.legalDelivery
  ).length;

  const wickets = inningsBalls.filter(
    ball => ball.wicket
  ).length;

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

  broadcastBall(ball);
  generateBallCommentary(ball);

  const updatedLegalBalls =
    legalBalls + (delivery.legalDelivery ? 1 : 0);

  const updatedWickets =
    wickets + (delivery.wicket ? 1 : 0);

  const overCompleted =
    delivery.legalDelivery && ball.ball === 6;

  if (overCompleted) {
    const result = await scoreCompletedOver(
      MATCH_ID,
      ball.innings,
      ball.over
    );

    console.log('Prediction scoring:', result);
  }

  const inningsCompleted =
    updatedLegalBalls >= MAX_OVERS * 6 ||
    updatedWickets >= MAX_WICKETS;

  if (inningsCompleted) {
    if (match.innings === 1) {
      await prisma.match.update({
        where: { id: MATCH_ID },
        data: {
          innings: 2,
          currentOver: 0
        }
      });

      console.log('First innings completed. Second innings started.');
    } else {
      const firstInningsRuns = await prisma.ball.aggregate({
        where: {
          matchId: MATCH_ID,
          innings: 1
        },
        _sum: {
          totalRuns: true
        }
      });

      const secondInningsRuns = await prisma.ball.aggregate({
        where: {
          matchId: MATCH_ID,
          innings: 2
        },
        _sum: {
          totalRuns: true
        }
      });

      console.log(
        `Match completed. First innings: ${firstInningsRuns._sum.totalRuns || 0}, Second innings: ${secondInningsRuns._sum.totalRuns || 0}`
      );

      await prisma.match.update({
        where: { id: MATCH_ID },
        data: {
          status: 'COMPLETED',
          currentOver: Math.floor(updatedLegalBalls / 6)
        }
      });
    }
  } else {
    await prisma.match.update({
      where: { id: MATCH_ID },
      data: {
        currentOver: Math.floor(updatedLegalBalls / 6)
      }
    });
  }

  console.log(
    `Ball ${ball.seq}: Innings ${ball.innings}, ${ball.totalRuns} runs, wicket: ${ball.wicket}`
  );

  return overCompleted;
}

async function startSimulator() {
  console.log('Cricket ball simulator started');

  async function run() {
    try {
      await simulateBall();
    } catch (error) {
      console.error('Simulator error:', error.message);
    }

    setTimeout(run, BALL_INTERVAL);
  }

  run();
}

module.exports = { startSimulator };