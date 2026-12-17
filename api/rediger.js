// POST /api/rediger  { titreSeance, niveau, matiere, objectif?, objectifs?[], autresPhases?[], phase:{titre,duree,texte}, consigne? }
import { rediger } from '../server/rediger.js';
import { verifierAcces, lireCorps } from '../server/http.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ erreur: 'POST attendu' });
  if (!verifierAcces(req, res)) return;
  try {
    const r = await rediger(await lireCorps(req));
    res.status(200).json(r);
  } catch (e) {
    console.error(e);
    res.status(500).json({ erreur: 'Erreur interne du relais.' });
  }
}
