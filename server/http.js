// Petites aides HTTP partagées par les fonctions /api (Vercel) et le serveur de développement.

export function verifierAcces(req, res) {
  const code = process.env.APP_ACCESS_CODE;
  if (!code) return true; // pas de code défini : accès libre (usage local)
  const recu = req.headers['x-access-code'] || '';
  if (recu === code) return true;
  res.status(401).json({ erreur: "Code d'accès manquant ou incorrect (Réglages → Code d'accès)." });
  return false;
}

export async function lireCorps(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') return JSON.parse(req.body || '{}');
  const chunks = [];
  for await (const c of req) chunks.push(c);
  const raw = Buffer.concat(chunks).toString('utf8');
  return raw ? JSON.parse(raw) : {};
}
