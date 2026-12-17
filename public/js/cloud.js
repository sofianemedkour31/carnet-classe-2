import * as store from './store.js';
import { creerSynchronisation } from './cloud-engine.js';

async function requete(url, { method = 'GET', body } = {}) {
  const r = await fetch(url, { method, credentials: 'same-origin', cache: 'no-store', signal: AbortSignal.timeout(60000),
    headers: method === 'POST' ? { 'Content-Type': 'application/json', 'X-Carnet-Request': '1' } : {},
    ...(body ? { body: JSON.stringify(body) } : {}) });
  let data;
  try { data = await r.json(); } catch { throw new Error('Serveur indisponible. Votre carnet reste sur cet appareil.'); }
  if (!r.ok) throw Object.assign(new Error(data.erreur || 'Synchronisation indisponible.'), { status: r.status });
  return data;
}

const ecouteurs = new Set();
export const cloud = creerSynchronisation({ store, requete, stockage: localStorage,
  notifier: () => ecouteurs.forEach((f) => f()) });
export const abonnerCloud = (f) => { ecouteurs.add(f); return () => ecouteurs.delete(f); };

export function libelleCloud() {
  const s = cloud.statut;
  if (s.occupe) return 'Synchronisation…';
  if (s.phase === 'chargement') return 'Connexion au carnet…';
  if (s.phase === 'reconnexion') return 'Reconnecter Google';
  if (!s.utilisateur) return 'Connecter Google Drive';
  if (s.phase === 'conflit' || s.phase === 'onglet') return 'Versions à vérifier';
  if (s.phase === 'transfert') return 'Configurer mon carnet Drive';
  if (s.phase === 'erreur') return 'Sauvegarde à réessayer';
  if (s.attente) return 'Modifications à synchroniser';
  return 'Enregistré dans Drive';
}

export function demarrerCloud() {
  cloud.initialiser();
  setInterval(() => { if (!document.hidden) cloud.synchroniser(); }, 30000);
  window.addEventListener('online', () => cloud.initialiser());
  window.addEventListener('focus', () => cloud.synchroniser());
  window.addEventListener('beforeunload', (e) => {
    if (cloud.statut.attente || cloud.statut.occupe) { e.preventDefault(); e.returnValue = ''; }
  });
  window.addEventListener('storage', (e) => {
    if (!e.key || e.key.startsWith('carnet-cloud-') || e.key.startsWith('carnet-classe-v1-google-') || e.key === 'carnet-compte-actif') cloud.autreOnglet();
  });
}
