// GET /api/sante — état du relais : clé présente ? modèles Albert joignables ?
import { config, listerModeles } from '../server/albert.js';
import { verifierAcces } from '../server/http.js';

export default async function handler(req, res) {
  if (!verifierAcces(req, res)) return;
  const etat = {
    relais: true,
    cle: Boolean(config.key),
    modeleChat: config.chatModel,
    modeleEmbeddings: config.embedModel,
    codeAccesRequis: Boolean(process.env.APP_ACCESS_CODE),
  };
  if (!config.key) return res.status(200).json({ ...etat, albert: false, message: 'ALBERT_API_KEY non définie : les suggestions fonctionneront en mode mots-clés.' });
  try {
    const modeles = await listerModeles();
    const ids = new Set(modeles.flatMap((m) => [m.id, ...m.aliases]));
    res.status(200).json({
      ...etat,
      albert: true,
      chatDisponible: ids.has(config.chatModel),
      embeddingsDisponible: ids.has(config.embedModel),
      modeles: modeles.filter((m) => ['text-generation', 'image-text-to-text', 'text-embeddings-inference'].includes(m.type)),
    });
  } catch (e) {
    res.status(200).json({ ...etat, albert: false, message: e.message });
  }
}
