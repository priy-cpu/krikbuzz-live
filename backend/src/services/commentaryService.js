
const { GoogleGenerativeAI } = require('@google/generative-ai');
const prisma = require('../config/prisma');
const { broadcastCommentary } = require('../websocket/socketServer');

const AI_INTERVAL = 8000;
let lastAIRequestAt = 0;

function getBallEvent(ball) {
  if (ball.wicket) return 'wicket';
  if (ball.totalRuns === 6) return 'six';
  if (ball.totalRuns === 4) return 'four';
  if (ball.totalRuns === 0) return 'dot';
  return 'runs';
}

function generateFallbackCommentary(ball) {
  const event = getBallEvent(ball);

  const descriptions = {
    wicket: 'Wicket! A batter has been dismissed.',
    six: 'Six! A maximum from the delivery.',
    four: 'Four! A boundary added to the total.',
    dot: 'Dot ball! No runs from the delivery.',
    runs: `${ball.totalRuns} run${ball.totalRuns === 1 ? '' : 's'} from the delivery.`
  };

  return descriptions[event];
}

// Accept only simple factual AI commentary.
function isValidCommentary(text, event, ball) {
  if (!text || text.length > 100) return false;

  const lower = text.toLowerCase().trim();

  const allowedPhrases = {
    wicket: [
      'wicket!',
      'a wicket falls.',
      'a batter has been dismissed.'
    ],
    six: [
      'six!',
      'a maximum!',
      'a six from the delivery.'
    ],
    four: [
      'four!',
      'a boundary!',
      'a four from the delivery.'
    ],
    dot: [
      'dot ball!',
      'no runs from the delivery.',
      'a dot ball.'
    ],
    runs: [
      `${ball.totalRuns} run from the delivery.`,
      `${ball.totalRuns} runs from the delivery.`,
      `${ball.totalRuns} run.`,
      `${ball.totalRuns} runs.`
    ]
  };

  return allowedPhrases[event].includes(lower);
}

async function generateBallCommentary(ball) {
  try {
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

    const now = Date.now();

    if (now - lastAIRequestAt < AI_INTERVAL) return saved;

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) return saved;

    lastAIRequestAt = now;

    const event = getBallEvent(ball);

    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({
      model: 'gemini-3.5-flash-lite'
    });

    const prompt = `
You are a cricket commentary writer.

The verified event is: ${event}.
The verified total runs are: ${ball.totalRuns}.

Choose exactly ONE sentence from this list and return nothing else:

${event === 'wicket' ? 'Wicket! OR A wicket falls. OR A batter has been dismissed.' : ''}
${event === 'six' ? 'Six! OR A maximum! OR A six from the delivery.' : ''}
${event === 'four' ? 'Four! OR A boundary! OR A four from the delivery.' : ''}
${event === 'dot' ? 'Dot ball! OR No runs from the delivery. OR A dot ball.' : ''}
${event === 'runs' ? `${ball.totalRuns} run${ball.totalRuns === 1 ? '' : 's'} from the delivery. OR ${ball.totalRuns} run${ball.totalRuns === 1 ? '' : 's'}.` : ''}

Do not add any other words.
`;

    model.generateContent(prompt)
      .then(async result => {
        const commentary = result.response.text().trim();

        if (!isValidCommentary(commentary, event, ball)) {
          console.log('AI commentary rejected; keeping factual fallback.');
          return;
        }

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
      .catch(error => {
        console.error('Gemini commentary unavailable:', error.message);
      });

    return saved;

  } catch (error) {
    console.error('Commentary service error:', error.message);
    return null;
  }
}

module.exports = { generateBallCommentary };
