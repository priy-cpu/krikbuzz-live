const { GoogleGenerativeAI } = require('@google/generative-ai');
const prisma = require('../config/prisma');

async function askMatch(question, matchId = 'demo') {
  try {
    const match = await prisma.match.findUnique({
      where: { id: matchId }
    });

    if (!match) {
      return 'Match data is not available.';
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

    if (balls.length === 0) {
      return 'No ball data is available yet.';
    }

    const runs = balls.reduce(
      (total, ball) => total + ball.totalRuns,
      0
    );

    const wickets = balls.filter(
      ball => ball.wicket
    ).length;

    const legalBalls = balls.filter(
      ball => ball.legalDelivery
    ).length;

    const overs = `${Math.floor(legalBalls / 6)}.${legalBalls % 6}`;

    const runRate = legalBalls > 0
      ? ((runs * 6) / legalBalls).toFixed(2)
      : '0.00';

    const overSummary = {};

    for (const ball of balls) {
      const key = `${ball.innings}.${ball.over}`;

      if (!overSummary[key]) {
        overSummary[key] = {
          over: ball.over,
          runs: 0,
          wickets: 0,
          legalBalls: 0
        };
      }

      overSummary[key].runs += ball.totalRuns;

      if (ball.wicket) {
        overSummary[key].wickets += 1;
      }

      if (ball.legalDelivery) {
        overSummary[key].legalBalls += 1;
      }
    }

    const recentBalls = balls.slice(-12).map(ball => ({
      over: ball.over,
      ball: ball.ball,
      runs: ball.totalRuns,
      wicket: ball.wicket,
      legalDelivery: ball.legalDelivery
    }));

    const matchContext = {
      status: match.status,
      innings: match.innings,
      score: `${runs}/${wickets}`,
      overs,
      runRate,
      overSummary: Object.values(overSummary),
      recentBalls
    };

    const genAI = new GoogleGenerativeAI(
      process.env.GEMINI_API_KEY
    );

    const model = genAI.getGenerativeModel({
      model: 'gemini-3.5-flash-lite'
    });

    const prompt = `
You are Krikbuzz Live's cricket match assistant.

Answer using ONLY the supplied match data.

MATCH DATA:
${JSON.stringify(matchContext)}

USER QUESTION:
${question}

RULES:
- The score, wickets, overs and run rate are explicitly provided.
- If asked how many wickets have fallen, use the wickets in the score.
- If asked for the current score, use the score field.
- If asked for run rate, use the runRate field.
- If asked about the last over, use the overSummary and recentBalls data.
- Never say data is missing when the requested value is present.
- Never invent player or team names.
- If information is genuinely unavailable, say:
"I don't have enough match data to answer that."
- Keep answers short and clear.
`;

    const result = await model.generateContent(prompt);

    return result.response.text().trim();

  } catch (error) {
    console.error('Ask Match error:', error.message);
    throw error;
  }
}

module.exports = { askMatch };