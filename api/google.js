import { configuration, commencerConnexion, terminerConnexion, lireSession, effacerSession, verifierOrigine, rediriger } from '../server/google.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Referrer-Policy', 'no-referrer');
  const cfg = configuration();
  const url = new URL(req.url, 'http://localhost');
  const action = url.searchParams.get('action') || 'statut';
  try {
    if (action === 'statut' && req.method === 'GET') {
      const session = cfg && lireSession(req, cfg);
      return res.status(200).json({ configure: !!cfg, utilisateur: session?.utilisateur || null });
    }
    if (!cfg) return res.status(503).json({ erreur: 'Connexion Google à configurer sur le serveur (voir docs/google-drive.md).' });
    if (action === 'connexion' && req.method === 'GET') return commencerConnexion(res, cfg);
    if (action === 'callback' && req.method === 'GET') return await terminerConnexion(req, res, cfg, url.searchParams);
    if (action === 'deconnexion' && req.method === 'POST') {
      verifierOrigine(req, cfg);
      effacerSession(res, cfg);
      return res.status(200).json({ ok: true });
    }
    return res.status(405).json({ erreur: 'Méthode non autorisée.' });
  } catch (e) {
    if (action === 'callback') return rediriger(res, '/?google=erreur#/reglages');
    return res.status(e.status || 502).json({ erreur: e.status ? e.message : 'Connexion Google indisponible. Réessayez.' });
  }
}
