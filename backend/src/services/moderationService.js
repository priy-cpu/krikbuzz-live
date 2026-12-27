
const { GoogleGenerativeAI } = require('@google/generative-ai');

// Basic local safety check used when Gemini is unavailable.
// This is a fallback, not a complete moderation system.
function localModeration(message) {
  const text = message.toLowerCase();

  const blockedPatterns = [
    /\b(?:i will|i'm going to|im going to|gonna)\s+(?:kill|hurt|attack|shoot|stab)\b/i,
    /\b(?:kill|hurt|attack|shoot|stab)\s+(?:you|him|her|them)\b/i,
    /\b(?:i hope you die|go die|death threat)\b/i
  ];

  return !blockedPatterns.some(pattern => pattern.test(text));
}

async function moderateMessage(message) {
  const apiKey = process.env.GEMINI_API_KEY;

  // If Gemini is not configured, use local fallback.
  if (!apiKey) {
    return localModeration(message);
  }

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({
      model: 'gemini-3.5-flash-lite'
    });

    const prompt = `
You are a cricket match chat moderator.

Analyze this user message:
${JSON.stringify(message)}

Block:
- Hate speech
- Harassment or personal abuse
- Threats or violent content
- Discriminatory language
- Explicit sexual content

Allow normal cricket discussions, criticism of performances,
and friendly banter.

Return ONLY valid JSON:
{"allowed":true}
or
{"allowed":false}
`;

    const result = await model.generateContent(prompt);
    const response = result.response.text().trim();

    const cleaned = response
      .replace(/```json/gi, '')
      .replace(/```/g, '')
      .trim();

    const decision = JSON.parse(cleaned);

    if (typeof decision.allowed !== 'boolean') {
      throw new Error('Invalid moderation response');
    }

    return decision.allowed;
  } catch (error) {
    console.error('Gemini moderation unavailable; using local fallback:', error.message);
    return localModeration(message);
  }
}

module.exports = { moderateMessage };
