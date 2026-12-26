
const { GoogleGenerativeAI } = require('@google/generative-ai');
const prisma = require('../config/prisma');

async function askMatch(question, matchId = 'demo') {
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
    orderBy: { seq: 'asc' }
  });

  if (balls.length === 0) {
    return 'No ball data is available yet.';
  }

  const runs = balls.reduce(
    (total, ball) => total + ball.totalRuns, 0
  );

  const wickets = balls.filter(ball => ball.wicket).length;
  const legalBalls = balls.filter(ball => ball.legalDelivery).length;

  const overs = `${Math.floor(legalBalls / 6)}.${legalBalls % 6}`;

  const runRate = legalBalls > 0
    ? ((runs * 6) / legalBalls).toFixed(2)
    : '0.00';

  const overSummary = {};

  for (const ball of balls) {
    const key = ball.over;

    if (!overSummary[key]) {
      overSummary[key] = {
        over: ball.over,
        runs: 0,
        wickets: 0,
        legalBalls: 0,
        lastSeq: ball.seq
      };
    }

    overSummary[key].runs += ball.totalRuns;
    overSummary[key].lastSeq = ball.seq;

    if (ball.wicket) overSummary[key].wickets++;
    if (ball.legalDelivery) overSummary[key].legalBalls++;
  }

  const allOvers = Object.values(overSummary);

  const completedOvers = allOvers.filter(
    over => over.legalBalls === 6
  );

  const lastCompletedOver = completedOvers.length
    ? completedOvers.reduce((latest, current) =>
        current.lastSeq > latest.lastSeq ? current : latest
      )
    : null;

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
          wickets: lastCompletedOver.wickets
        }
      : null,
    overSummary: allOvers.map(over => ({
      over: over.over,
      runs: over.runs,
      wickets: over.wickets,
      legalBalls: over.legalBalls
    }))
  };

  // Answer common questions directly from database data.
  const q = question.toLowerCase().trim();

  if (/current score|what is the score|score right now|how many runs|total runs/.test(q)) {
    return `The current score is ${runs}/${wickets} in ${overs} overs.`;
  }

  if (/run rate|scoring rate/.test(q)) {
    return `The current run rate is ${runRate} runs per over.`;
  }

  if (/how many wickets|wickets fallen|wickets lost/.test(q)) {
    return `${wickets} wickets have fallen in the current innings.`;
  }

  if (/how many overs|overs completed|current overs/.test(q)) {
    return `${overs} overs have been bowled in the current innings.`;
  }

  if (/last\s+(completed\s+)?over|previous\s+over/.test(q)) {
    if (!lastCompletedOver) {
      return 'There is no completed over available yet.';
    }

    return `${lastCompletedOver.runs} runs were scored in the last completed over.`;
  }

  if (/which innings|current innings|innings number/.test(q)) {
    return `The match is currently in innings ${match.innings}.`;
  }

  if (/match status|is the match live|is the match completed/.test(q)) {
    return `The match status is ${match.status}.`;
  }

  // Use Gemini for other questions when available.
  try {
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return "I don't have enough match data to answer that.";
    }

    const genAI = new GoogleGenerativeAI(apiKey);

    const model = genAI.getGenerativeModel({
      model: 'gemini-3.5-flash-lite'
    });

    const prompt = `
You are Krikbuzz Live's cricket match assistant.

Answer using ONLY this match data:
${JSON.stringify(matchContext)}

Question: ${question}

Rules:
- Never invent player names, teams or statistics.
- If the data cannot answer the question, say:
"I don't have enough match data to answer that."
- Keep answers short and clear.
`;

    const result = await model.generateContent(prompt);
    const answer = result.response.text().trim();

    return answer || "I don't have enough match data to answer that.";

  } catch (error) {
    console.error('Ask Match Gemini unavailable:', error.message);
    return "I don't have enough match data to answer that.";
  }
}

module.exports = { askMatch };
