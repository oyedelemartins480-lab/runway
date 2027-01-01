// Vercel serverless function: powers "Fill the form with Claude", "Check my fit" and other AI features.
// Set ANTHROPIC_API_KEY in Vercel → Project → Settings → Environment Variables.
// APP_PASSCODE is required too: without it the AI features stay off, so strangers can't spend your API credits.

const MODELS = { quick: "claude-haiku-5-5", default: "claude-sonnet-5-5" };
const hits = new Map(); // simple per-instance rate limit: 30 calls / 10 min per IP

export default async function handler(req, res) {
  const key = process.env.ANTHROPIC_API_KEY;
  const passcode = process.env.APP_PASSCODE || "";

  if (req.method === "GET") return res.status(200).json({ enabled: Boolean(key && passcode) });
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  if (!key) return res.status(503).json({ error: "AI is not configured" });
  if (!passcode) return res.status(503).json({ error: "Set APP_PASSCODE to turn on AI" });
  const ip = String(req.headers["x-forwarded-for"] || "anon").split(",")[0].trim();
  const now = Date.now();
  const recent = (hits.get(ip) || []).filter((t) => now - t < 10 * 60 * 1000);
  if (recent.length >= 30) return res.status(429).json({ error: "Too many requests" });
  hits.set(ip, [...recent, now]);

  // Checked after the limit, so wrong guesses count too and the passcode can't be brute-forced quickly.
  if (req.headers["x-runway-key"] !== passcode) return res.status(401).json({ error: "Bad passcode" });

  let body = req.body;
  if (typeof body === "string") {
    try { body = JSON.parse(body || "{}"); } catch { body = {}; }
  }
  const prompt = String(body?.prompt || "").slice(0, 20000);
  if (!prompt) return res.status(400).json({ error: "Missing prompt" });
  const model = MODELS[body?.tier] || MODELS.default;

  try {
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "x-api-key": key,
        "anthropic-version": "2023-06-01",
        "content-type": "application/json",
      },
      body: JSON.stringify({
        model,
        max_tokens: 1500,
        messages: [{ role: "user", content: prompt + "\n\nRespond with one JSON object and nothing else." }],
      }),
    });
    if (r.status === 429) return res.status(429).json({ error: "Rate limited upstream" });
    if (!r.ok) return res.status(502).json({ error: `Upstream error ${r.status}` });

    const data = await r.json();
    const text = (data.content || []).filter((b) => b.type === "text").map((b) => b.text).join("");
    const match = text.match(/\{[\s\S]*\}/);
    let value = null;
    try { value = JSON.parse(match ? match[0] : text); } catch { /* fall through */ }
    if (value === null) return res.status(502).json({ error: "Model did not return JSON" });
    return res.status(200).json({ value });
  } catch (e) {
    return res.status(500).json({ error: "AI request failed" });
  }
}
