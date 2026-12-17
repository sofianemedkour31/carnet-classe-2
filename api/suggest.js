// POST /api/suggest  { titre, details?, matiere?, niveau? }
import { suggerer } from '../server/suggest.js';
import { verifierAcces, lireCorps } from '../server/http.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ erreur: 'POST attendu' });
  if (!verifierAcces(req, res)) return;
  try {
    const corps = await lireCorps(req);
    const r = await suggerer(corps);
    res.status(r.erreur ? 400 : 200).json(r);
  } catch (e) {
    console.error(e);
    res.status(500).json({ erreur: 'Erreur interne du relais.' });
  }
}
