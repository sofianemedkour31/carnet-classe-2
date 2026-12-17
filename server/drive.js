import { randomUUID } from 'node:crypto';
import { requeteGoogle, erreurHTTP } from './google.js';
import { donneesCloud, memesVersions, tetesVersions } from '../public/js/donnees-cloud.js';

const API = 'https://www.googleapis.com/drive/v3/files';
const MARQUE = 'carnet-classe-2';
export const MAX_OCTETS = 3 * 1024 * 1024;
const idValide = (id) => typeof id === 'string' && /^[a-zA-Z0-9_-]{1,200}$/.test(id);

function client(token) {
  return async (url, options = {}) => requeteGoogle(url, { ...options, headers: { Authorization: `Bearer ${token}`, ...options.headers } });
}

async function lister(call, type) {
  const fichiers = [];
  let pageToken;
  do {
    const params = new URLSearchParams({ q: `trashed = false and appProperties has { key='application' and value='${MARQUE}' } and appProperties has { key='type' and value='${type}' }`,
      fields: 'nextPageToken,files(id,createdTime,description,mimeType)', pageSize: '1000', ...(pageToken ? { pageToken } : {}) });
    const page = await (await call(`${API}?${params}`)).json();
    fichiers.push(...(page.files || []));
    pageToken = page.nextPageToken;
  } while (pageToken);
  return fichiers;
}

function lireVersion(f) {
  try {
    const meta = JSON.parse(f.description);
    if (meta.format !== MARQUE || !Array.isArray(meta.precedentes) || !meta.precedentes.every(idValide)) throw new Error();
    return { id: f.id, createdTime: f.createdTime, precedentes: meta.precedentes };
  } catch { throw erreurHTTP('Une version Drive est endommagée. Téléchargez votre copie locale avant de modifier les fichiers du dossier.', 409); }
}

async function dossier(call, creer = false) {
  const dossiers = (await lister(call, 'dossier')).filter((f) => f.mimeType === 'application/vnd.google-apps.folder')
    .sort((a, b) => a.createdTime.localeCompare(b.createdTime) || a.id.localeCompare(b.id));
  if (dossiers.length) return dossiers[0].id;
  if (!creer) return null;
  const f = await (await call(API, { method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Carnet de classe', mimeType: 'application/vnd.google-apps.folder', appProperties: { application: MARQUE, type: 'dossier' } }) })).json();
  return f.id;
}

async function inventaire(call) {
  return tetesVersions((await lister(call, 'version')).map(lireVersion));
}

async function lireDonnees(call, id) {
  const reponse = await call(`${API}/${id}?alt=media`);
  // Les fichiers de l'application sont limités à 3 Mio à l'écriture.
  const texte = await reponse.text();
  if (Buffer.byteLength(texte) > MAX_OCTETS + 65536) throw erreurHTTP('Version Drive trop volumineuse.', 413);
  let version;
  try { version = JSON.parse(texte); } catch { throw erreurHTTP('La version Drive ne contient pas de JSON valide.', 422); }
  if (version.format !== MARQUE) throw erreurHTTP('Format de sauvegarde Drive non reconnu.', 422);
  return donneesCloud(version.donnees);
}

export async function lireDrive(token, id) {
  const call = client(token);
  const versions = await inventaire(call);
  if (id && (!idValide(id) || !versions.some((v) => v.id === id))) throw erreurHTTP('Cette version ne fait pas partie des versions actuelles de ce carnet.', 404);
  const choisie = id || (versions.length === 1 ? versions[0].id : null);
  return { versions, dossierId: await dossier(call), donnees: choisie ? await lireDonnees(call, choisie) : null };
}

export async function ecrireDrive(token, corps) {
  const donnees = donneesCloud(corps.donnees);
  if (!Array.isArray(corps.precedentes) || corps.precedentes.length > 100 || !corps.precedentes.every(idValide)
    || new Set(corps.precedentes).size !== corps.precedentes.length) throw erreurHTTP('Versions de départ invalides.');
  const contenu = JSON.stringify({ format: MARQUE, precedentes: corps.precedentes, date: new Date().toISOString(), donnees });
  if (Buffer.byteLength(contenu) > MAX_OCTETS) throw erreurHTTP('Le carnet dépasse 3 Mio. Exportez une sauvegarde et réduisez les images avant de réessayer.', 413);
  const call = client(token);
  const avant = await inventaire(call);
  if (!memesVersions(avant.map((v) => v.id), corps.precedentes)) {
    throw erreurHTTP('Le carnet a changé sur un autre appareil. Choisissez la version à conserver dans Réglages.', 409);
  }
  const dossierId = await dossier(call, true);
  const boundary = `carnet_${randomUUID()}`;
  const metadata = { name: `carnet-${new Date().toISOString().replace(/[:.]/g, '-')}-${randomUUID().slice(0, 8)}.json`,
    parents: [dossierId], mimeType: 'application/json', description: JSON.stringify({ format: MARQUE, precedentes: corps.precedentes }),
    appProperties: { application: MARQUE, type: 'version' } };
  const body = `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(metadata)}\r\n--${boundary}\r\nContent-Type: application/json\r\n\r\n${contenu}\r\n--${boundary}--`;
  const fichier = await (await call('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,createdTime', {
    method: 'POST', headers: { 'Content-Type': `multipart/related; boundary=${boundary}` }, body,
  })).json();
  return { versions: [{ id: fichier.id, createdTime: fichier.createdTime, precedentes: corps.precedentes }], dossierId };
}
