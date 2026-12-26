
const prisma = require('../config/prisma');

const {
  broadcastBall,
  broadcastMatchReset
} = require('../websocket/socketServer');

const {
  scoreCompletedOver
} = require('../services/predictionScoringService');

const {
  generateBallCommentary
} = require('../services/commentaryService');

const MATCH_ID = 'demo';

const BALL_INTERVAL = 3000;
const MATCH_BREAK_INTERVAL = 15000;
const MAX_OVERS = 20;
const MAX_WICKETS = 10;

let completedAt = null;
let simulatorStarted = false;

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

async function getInningsRuns(innings) {
  const result = await prisma.ball.aggregate({
    where: {
      matchId: MATCH_ID,
      innings
    },
    _sum: {
      totalRuns: true
    }
  });

  return result._sum.totalRuns || 0;
}

async function simulateBall() {
  const match = await prisma.match.findUnique({
    where: { id: MATCH_ID }
  });

  if (!match || match.status !== 'LIVE') {
    return;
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

  // Broadcast immediately.
  broadcastBall(ball);

  // Generate AI commentary without blocking the feed.
  generateBallCommentary(ball);

  const updatedLegalBalls =
    legalBalls + (delivery.legalDelivery ? 1 : 0);

  const updatedWickets =
    wickets + (delivery.wicket ? 1 : 0);

  const overCompleted =
    delivery.legalDelivery && ball.ball === 6;

  // Score predictions after a completed over.
  if (overCompleted) {
    const result = await scoreCompletedOver(
      MATCH_ID,
      ball.innings,
      ball.over
    );

    console.log('Prediction scoring:', result);
  }

  const currentInningsRuns = await getInningsRuns(match.innings);

  const isSecondInnings = match.innings === 2;

  let targetReached = false;

  if (isSecondInnings) {
    const firstInningsRuns = await getInningsRuns(1);
    const target = firstInningsRuns + 1;

    targetReached = currentInningsRuns >= target;
  }

  const inningsCompleted =
    updatedLegalBalls >= MAX_OVERS * 6 ||
    updatedWickets >= MAX_WICKETS ||
    targetReached;

  if (inningsCompleted) {
    if (match.innings === 1) {
      await prisma.match.update({
        where: { id: MATCH_ID },
        data: {
          innings: 2,
          currentOver: 0
        }
      });

      console.log(
        `First innings completed. Target: ${currentInningsRuns + 1}`
      );

      console.log('Second innings started.');
    } else {
      const firstInningsRuns = await getInningsRuns(1);

      console.log('MATCH COMPLETED');
      console.log(`First innings: ${firstInningsRuns}`);
      console.log(`Second innings: ${currentInningsRuns}`);

      if (targetReached) {
        console.log('Second innings team WON!');
      } else if (currentInningsRuns === firstInningsRuns) {
        console.log('Match tied!');
      } else {
        console.log('First innings team WON!');
      }

      await prisma.match.update({
        where: { id: MATCH_ID },
        data: {
          status: 'COMPLETED',
          currentOver: Math.floor(updatedLegalBalls / 6)
        }
      });

      completedAt = Date.now();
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
}

async function resetDemoMatch() {
  console.log('Resetting demo match...');

  await prisma.$transaction(async (tx) => {
    // Delete previous chat.
    await tx.chatMessage.deleteMany({
      where: { matchId: MATCH_ID }
    });

    // Delete previous predictions.
    await tx.prediction.deleteMany({
      where: { matchId: MATCH_ID }
    });

    // Delete previous balls and related commentary.
    await tx.ball.deleteMany({
      where: { matchId: MATCH_ID }
    });

    // Start a fresh match.
    await tx.match.update({
      where: { id: MATCH_ID },
      data: {
        status: 'LIVE',
        innings: 1,
        currentOver: 0
      }
    });
  });

  completedAt = null;

  // Notify connected browsers.
  broadcastMatchReset(MATCH_ID);

  console.log('NEW DEMO MATCH STARTED');
  console.log('Innings: 1 | Score: 0/0 | Overs: 0.0');
}

async function restartCompletedMatch() {
  const match = await prisma.match.findUnique({
    where: { id: MATCH_ID }
  });

  if (!match || match.status !== 'COMPLETED') {
    completedAt = null;
    return;
  }

  if (completedAt === null) {
    completedAt = Date.now();
  }

  const elapsed = Date.now() - completedAt;

  if (elapsed >= MATCH_BREAK_INTERVAL) {
    await resetDemoMatch();
  }
}

async function startSimulator() {
  if (simulatorStarted) return;

  simulatorStarted = true;

  console.log('Cricket ball simulator started');

  async function run() {
    try {
      const match = await prisma.match.findUnique({
        where: { id: MATCH_ID }
      });

      if (!match) {
        console.log('Demo match not found. Waiting for setup.');
      } else if (match.innings > 2) {
        // Correct an old demo cycle from previous simulator versions.
        await resetDemoMatch();
      } else if (match.status === 'COMPLETED') {
        await restartCompletedMatch();
      } else if (match.status === 'LIVE') {
        await simulateBall();
      }
    } catch (error) {
      console.error('Simulator error:', error.message);
    }

    setTimeout(run, BALL_INTERVAL);
  }

  run();
}

module.exports = { startSimulator };
