// POST /api/mise-en-forme  { genre: 'cointervention' | 'bilan', donnees: {…} }  (données déjà anonymisées par le navigateur)
import { mettreEnForme } from '../server/mise-en-forme.js';
import { verifierAcces, lireCorps } from '../server/http.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ erreur: 'POST attendu' });
  if (!verifierAcces(req, res)) return;
  try {
    res.status(200).json(await mettreEnForme(await lireCorps(req)));
  } catch (e) {
    console.error(e);
    res.status(500).json({ erreur: 'Erreur interne du relais.' });
  }
}
