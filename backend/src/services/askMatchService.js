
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

    // Calculate current score.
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

    // Group deliveries by over.
    const overSummary = {};

    for (const ball of balls) {
      const key = `${ball.innings}.${ball.over}`;

      if (!overSummary[key]) {
        overSummary[key] = {
          innings: ball.innings,
          over: ball.over,
          runs: 0,
          wickets: 0,
          legalBalls: 0,
          lastSeq: ball.seq
        };
      }

      overSummary[key].runs += ball.totalRuns;
      overSummary[key].lastSeq = ball.seq;

      if (ball.wicket) {
        overSummary[key].wickets += 1;
      }

      if (ball.legalDelivery) {
        overSummary[key].legalBalls += 1;
      }
    }

    const allOvers = Object.values(overSummary);

    // Only an over with six legal deliveries is completed.
    const completedOvers = allOvers.filter(
      over => over.legalBalls === 6
    );

    const lastCompletedOver = completedOvers.length > 0
      ? completedOvers.reduce((latest, current) =>
          current.lastSeq > latest.lastSeq ? current : latest
        )
      : null;

    // Recent deliveries.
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
      lastCompletedOver: lastCompletedOver
        ? {
            over: lastCompletedOver.over,
            runs: lastCompletedOver.runs,
            wickets: lastCompletedOver.wickets,
            legalBalls: lastCompletedOver.legalBalls
          }
        : null,
      overSummary: allOvers.map(over => ({
        over: over.over,
        runs: over.runs,
        wickets: over.wickets,
        legalBalls: over.legalBalls
      })),
      recentBalls
    };

    // Answer last completed over questions from verified data.
    if (/last\s+(completed\s+)?over|previous\s+over/i.test(question)) {
      if (!lastCompletedOver) {
        return 'There is no completed over available yet.';
      }

      return `${lastCompletedOver.runs} runs were scored in the last completed over.`;
    }

    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      throw new Error('Gemini API key is not configured.');
    }

    const genAI = new GoogleGenerativeAI(apiKey);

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
- Use the score field for the current score.
- Use the wickets in the score for wickets fallen.
- Use the runRate field for run rate.
- Use lastCompletedOver for questions about the last completed over.
- Use overSummary for other over-specific questions.
- Include extras in over totals because totalRuns already includes them.
- Never invent player names, team names or statistics.
- If the requested information is unavailable, say:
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
