const { onRequest } = require("firebase-functions/v2/https");
const { VertexAI } = require('@google-cloud/aiplatform');
const OpenAI = require('openai').default;

const project = 'luma-app-4c03c';
const location = 'us-central1';
const aiplatform = new VertexAI({ project, location });

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

exports.generateCaption = onRequest(async (req, res) => {
  res.set('Access-Control-Allow-Origin', '*');
  res.set('Access-Control-Allow-Methods', 'GET, POST');
  res.set('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.status(204).send('');
    return;
  }

  try {
    const { mediaUrl, tone = "aesthetic" } = req.body;
    const prompt = `You are an expert social media copywriter. Provide 3 premium caption variations for an Instagram post with the media URL: ${mediaUrl}. Tone: ${tone}. Include 5 hashtags.`;

    const generativeModel = aiplatform.getGenerativeModel({
      model: 'gemini-1.0-pro',
    });

    const result = await generativeModel.generateContent(prompt);
    const response = result.response;
    const caption = response.candidates[0].content.parts[0].text;

    res.json({ caption });
  } catch (error) {
    console.error('Error generating caption:', error);
    res.status(500).json({ error: error.message });
  }
});

exports.search = onRequest(async (req, res) => {
  res.set('Access-Control-Allow-Origin', '*');
  res.set('Access-Control-Allow-Methods', 'GET, POST');
  res.set('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.status(204).send('');
    return;
  }

  try {
    const { query } = req.body;
    const prompt = `You are a social media search engine. The user request is: ${query}. Return 5 tags or queries and short filters (hashtags or keywords) for posts and reels. Output JSON {tags:[...], users:[...], content:[...]} without extra text.`;

    const generativeModel = aiplatform.getGenerativeModel({
      model: 'gemini-1.0-pro',
    });

    const result = await generativeModel.generateContent(prompt);
    const response = result.response;
    const responseText = response.candidates[0].content.parts[0].text;

    let parsed = { tags: [], users: [], content: [] };
    try {
      parsed = JSON.parse(responseText);
    } catch {
      parsed.content = [responseText];
    }

    res.json({ result: parsed });
  } catch (error) {
    console.error('Error in search:', error);
    res.status(500).json({ error: error.message });
  }
});
exports.openai = onRequest(async (req, res) => {
  res.set('Access-Control-Allow-Origin', '*');
  res.set('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.set('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.status(204).send('');
    return;
  }

  try {
    const { prompt } = req.body;

    if (!prompt) {
      return res.status(400).json({ error: 'prompt is required' });
    }

    if (!process.env.OPENAI_API_KEY) {
      return res.status(500).json({ error: 'OpenAI API key is missing on server' });
    }

    const completion = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: 'You are a helpful assistant for Instagram captions and search suggestions.' },
        { role: 'user', content: prompt },
      ],
      max_tokens: 220,
      temperature: 0.75,
    });

    const text = completion.choices?.[0]?.message?.content?.trim() || '';

    if (!text) {
      return res.status(500).json({ error: 'OpenAI returned empty response' });
    }

    res.json({ text });
  } catch (error) {
    console.error('OpenAI function error:', error);

    if (error?.status === 429 || error?.response?.status === 429) {
      return res.status(429).json({
        error: 'OpenAI quota exceeded. Upgrade your plan and check your billing at https://platform.openai.com/account/billing/overview.',
      });
    }

    res.status(500).json({ error: error?.message || 'Unknown OpenAI error' });
  }
});
exports.replySuggestion = onRequest(async (req, res) => {
  res.set('Access-Control-Allow-Origin', '*');
  res.set('Access-Control-Allow-Methods', 'GET, POST');
  res.set('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.status(204).send('');
    return;
  }

  try {
    const { text, tone = "friendly" } = req.body;
    const prompt = `Reply suggestion assistant for a chat message. Original message: "${text}". Tone: ${tone}. Provide a short reply (2-3 lines) and a second alternative. Output JSON {reply:..., alternative:...}.`;

    const generativeModel = aiplatform.getGenerativeModel({
      model: 'gemini-1.0-pro',
    });

    const result = await generativeModel.generateContent(prompt);
    const response = result.response;
    const responseText = response.candidates[0].content.parts[0].text;

    let parsed = { reply: "", alternative: "" };
    try {
      parsed = JSON.parse(responseText);
    } catch {
      const parts = responseText.split("Alternative");
      parsed.reply = parts[0]?.trim() || "";
      parsed.alternative = parts[1]?.trim() || "";
    }

    res.json({ reply: parsed });
  } catch (error) {
    console.error('Error in reply suggestion:', error);
    res.status(500).json({ error: error.message });
  }
});