// Vercel serverless function: the ONLY place the Anthropic API key is used (never sent to the browser).
const hits = new Map();
module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return res.status(500).json({ error: 'Server is missing ANTHROPIC_API_KEY' });
  const need = process.env.APP_ACCESS_KEY;
  if (need && req.headers['x-access-key'] !== need) return res.status(401).json({ error: 'Invalid access key' });
  const ip = String(req.headers['x-forwarded-for'] || 'local').split(',')[0].trim();
  const now = Date.now();
  if (hits.size > 2000) hits.clear();
  const recent = (hits.get(ip) || []).filter((t) => now - t < 60000);
  if (recent.length >= Number(process.env.RATE_LIMIT_PER_MIN || 20)) return res.status(429).json({ error: 'Too many requests' });
  recent.push(now); hits.set(ip, recent);
  const prompt = req.body && req.body.prompt;
  if (typeof prompt !== 'string' || !prompt.trim() || prompt.length > 40000) return res.status(400).json({ error: 'Invalid prompt' });
  try {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({ model: process.env.ANTHROPIC_MODEL || 'claude-sonnet-5-5', max_tokens: 1500, messages: [{ role: 'user', content: prompt }] }),
    });
    if (!r.ok) return res.status(r.status === 429 ? 429 : 502).json({ error: 'AI provider error ' + r.status });
    const d = await r.json();
    const text = (d.content || []).filter((b) => b.type === 'text').map((b) => b.text).join('');
    return res.status(200).json({ text });
  } catch (e) {
    return res.status(502).json({ error: 'Could not reach the AI provider' });
  }
};
