import { configuration, jetonSession, verifierOrigine, effacerSession, erreurHTTP } from '../server/google.js';
import { lireDrive, ecrireDrive, MAX_OCTETS } from '../server/drive.js';

async function lireCorpsLimite(req) {
  if (Number(req.headers['content-length']) > MAX_OCTETS + 65536) throw erreurHTTP('Carnet trop volumineux (3 Mio maximum).', 413);
  let texte;
  if (req.body !== undefined) texte = typeof req.body === 'string' ? req.body : JSON.stringify(req.body);
  else {
    const chunks = [];
    let taille = 0;
    for await (const chunk of req) {
      taille += Buffer.byteLength(chunk);
      if (taille > MAX_OCTETS + 65536) throw erreurHTTP('Carnet trop volumineux (3 Mio maximum).', 413);
      chunks.push(Buffer.from(chunk));
    }
    texte = Buffer.concat(chunks).toString('utf8');
  }
  if (Buffer.byteLength(texte) > MAX_OCTETS + 65536) throw erreurHTTP('Carnet trop volumineux.', 413);
  try { return JSON.parse(texte); } catch { throw erreurHTTP('Corps JSON invalide.'); }
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const cfg = configuration();
  if (!cfg) return res.status(503).json({ erreur: 'Connexion Google à configurer sur le serveur.' });
  try {
    if (!['GET', 'POST'].includes(req.method)) return res.status(405).json({ erreur: 'Méthode non autorisée.' });
    if (req.method === 'POST') verifierOrigine(req, cfg);
    const session = await jetonSession(req, res, cfg);
    const resultat = req.method === 'GET'
      ? await lireDrive(session.access, new URL(req.url, cfg.origine).searchParams.get('version'))
      : await ecrireDrive(session.access, await lireCorpsLimite(req));
    return res.status(200).json({ ...resultat, compteId: session.utilisateur.id });
  } catch (e) {
    if (e.status === 401) effacerSession(res, cfg);
    return res.status(e.status || 422).json({ erreur: e.status ? e.message : 'Carnet invalide ou service indisponible. Votre copie locale est conservée.' });
  }
}
