const { GoogleGenerativeAI } = require('@google/generative-ai');
const prisma = require('../config/prisma');
const { broadcastCommentary } = require('../websocket/socketServer');

const AI_INTERVAL = 8000;
let lastAIRequestAt = 0;

function generateFallbackCommentary(ball) {
  if (ball.wicket) {
    return `Wicket! ${ball.innings === 1 ? 'First' : 'Second'} innings, over ${ball.over + 1}. A batter has been dismissed!`;
  }

  if (ball.totalRuns === 6) {
    return `Six runs! A maximum from the delivery.`;
  }

  if (ball.totalRuns === 4) {
    return `Four runs! A boundary added to the total.`;
  }

  if (ball.totalRuns > 0) {
    return `${ball.totalRuns} run${ball.totalRuns > 1 ? 's' : ''} from the delivery.`;
  }

  if (!ball.legalDelivery) {
    return `An extra delivery. The batting side gets another opportunity.`;
  }

  return `A dot ball! No runs from this delivery.`;
}

async function generateBallCommentary(ball) {
  try {
    // Save immediate commentary for every ball.
    const fallback = generateFallbackCommentary(ball);

    const saved = await prisma.commentary.create({
      data: {
        ballId: ball.id,
        text: fallback
      }
    });

    broadcastCommentary({
      ...saved,
      matchId: ball.matchId
    });

    // Limit Gemini requests to one every 8 seconds.
    const now = Date.now();

    if (now - lastAIRequestAt < AI_INTERVAL) {
      return saved;
    }

    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return saved;
    }

    // Reserve this request slot before calling Gemini.
    lastAIRequestAt = now;

    const genAI = new GoogleGenerativeAI(apiKey);

    const model = genAI.getGenerativeModel({
      model: 'gemini-3.5-flash-lite'
    });

    const prompt = `
You are a professional cricket commentator.

Generate exactly ONE short commentary sentence.

Use ONLY these facts:
- Innings: ${ball.innings}
- Over: ${ball.over}
- Ball: ${ball.ball}
- Batter runs: ${ball.batterRuns}
- Extras: ${ball.extras}
- Total runs: ${ball.totalRuns}
- Wicket: ${ball.wicket}
- Legal delivery: ${ball.legalDelivery}

Rules:
- Never invent player or team names.
- Never invent the type of dismissal.
- Do not describe shots or fielding actions.
- Do not invent match details.
- Keep it under 20 words.
- Return only the commentary sentence.
`;

    // AI generation happens without blocking the ball feed.
    model.generateContent(prompt)
      .then(async (result) => {
        const commentary = result.response.text().trim();

        if (!commentary) return;

        const updated = await prisma.commentary.update({
          where: { ballId: ball.id },
          data: { text: commentary }
        });

        broadcastCommentary({
          ...updated,
          matchId: ball.matchId
        });

        console.log(`AI commentary updated: ${commentary}`);
      })
      .catch((error) => {
        console.error(
          'Gemini commentary unavailable. Keeping fallback:',
          error.message
        );
      });

    return saved;

  } catch (error) {
    console.error('Commentary service error:', error.message);
    return null;
  }
}

module.exports = { generateBallCommentary };