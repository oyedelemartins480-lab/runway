// Public settings for the optional accounts and sync feature.
// Only the Supabase URL and its public (anon or publishable) key may be sent to the browser.

function isSecretKey(key) {
  if (key.startsWith("sb_secret_")) return true;
  try {
    const payload = JSON.parse(Buffer.from(key.split(".")[1], "base64url").toString());
    return payload.role === "service_role";
  } catch {
    return false;
  }
}

export default function handler(req, res) {
  if (req.method !== "GET") return res.status(405).json({ error: "Method not allowed" });
  const url = (process.env.SUPABASE_URL || "").trim();
  const key = (process.env.SUPABASE_ANON_KEY || "").trim();
  if (!url || !key) return res.status(200).json({ sync: null });
  if (isSecretKey(key)) {
    console.error("SUPABASE_ANON_KEY holds a secret key. Use the anon or publishable key instead.");
    return res.status(200).json({ sync: null });
  }
  return res.status(200).json({ sync: { url, key } });
}
