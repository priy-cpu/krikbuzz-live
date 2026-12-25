
const { GoogleGenerativeAI } = require('@google/generative-ai');

async function moderateMessage(message) {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    throw new Error('AI moderation is not configured');
  }

  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({
    model: 'gemini-3.5-flash-lite'
  });

  const prompt = `
You are a cricket match chat moderator.

Analyze this user message:
"${message}"

Determine whether it contains:
- Hate speech
- Harassment or personal abuse
- Threats or violent content
- Discriminatory language
- Explicit sexual content

Return ONLY valid JSON in this exact format:
{"allowed":true}
or
{"allowed":false}

Normal cricket discussions, criticism of players' performances,
and friendly banter should be allowed.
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
}

module.exports = { moderateMessage };
