import { test } from 'node:test';
import assert from 'node:assert/strict';
import { creerSynchronisation } from '../public/js/cloud-engine.js';
import { donneesCloud, tetesVersions } from '../public/js/donnees-cloud.js';

const copie = (x) => JSON.parse(JSON.stringify(x));
const carnet = (classe = 'CE2') => ({ v: 4, reglages: { classe, codeAcces: 'secret-local' }, matieres: [], edt: { creneaux: [] },
  journal: {}, eleves: [{ prenom: 'Exemple' }], ulis: {}, sequences: [], programmations: [], planner108: { categories: [] } });
const memoire = () => { const m = new Map(); return { getItem: (k) => m.get(k) || null, setItem: (k, v) => m.set(k, v) }; };
function appareil({ legacy = null, cache = {}, actif = null, stockage = memoire(), compte = 'A', versions = [], panne = false } = {}) {
  let etat = copie(cache[actif] || legacy || carnet('Neuf'));
  let ecouter;
  const locaux = new Map(Object.entries(cache));
  if (legacy) locaux.set(null, legacy);
  const store = { get etat() { return etat; }, compteLocal: () => actif,
    lireCarnetLocal: (id = null) => locaux.has(id) ? copie(locaux.get(id)) : null,
    choisirCompte(id) { actif = id; etat = copie(locaux.get(id) || carnet('Neuf')); },
    abonnerModifications(fn) { ecouter = fn; },
    remplacer(e, { distant = false } = {}) { etat = copie(e); locaux.set(actif, copie(e)); if (!distant) ecouter({ persiste: true }); },
    modifier(classe) { etat.reglages.classe = classe; locaux.set(actif, copie(etat)); ecouter({ persiste: true }); } };
  const appels = [];
  const reseau = { compte, versions, panne, avantPost: null, attendreStatut: null };
  let i = versions.length;
  const requete = async (url, opts = {}) => {
    appels.push({ url, opts });
    if (reseau.panne) throw new Error('Hors ligne');
    if (url === '/api/google') { if (reseau.attendreStatut) await reseau.attendreStatut; return { configure: true, utilisateur: { id: reseau.compte, email: `${reseau.compte}@example.test` } }; }
    if (url.includes('deconnexion')) return { ok: true };
    const r = () => ({ compteId: reseau.compte, versions: reseau.versions.map(({ donnees, ...v }) => v), dossierId: 'dossier' });
    if (opts.method === 'POST') {
      assert.deepEqual([...opts.body.precedentes].sort(), reseau.versions.map((v) => v.id).sort());
      if (reseau.avantPost) await reseau.avantPost();
      reseau.versions = [{ id: `v${++i}`, createdTime: new Date().toISOString(), donnees: copie(opts.body.donnees) }];
      return r();
    }
    const id = new URL(url, 'https://test').searchParams.get('version');
    return { ...r(), donnees: copie(reseau.versions.find((v) => v.id === id)?.donnees || (reseau.versions.length === 1 ? reseau.versions[0].donnees : null)) };
  };
  const sync = creerSynchronisation({ store, requete, stockage, programmer: () => 1, annuler() {} });
  return { sync, store, reseau, appels, locaux, stockage };
}
const version = (id, classe) => ({ id, createdTime: '2026-12-17T10:00:00Z', donnees: carnet(classe) });

test('première connexion : transfert explicite, carnet local d’origine intact', async () => {
  const a = appareil({ legacy: carnet('Mon ancien carnet') });
  await a.sync.initialiser();
  assert.equal(a.sync.statut.phase, 'transfert');
  assert.equal(a.appels.filter((r) => r.opts.method === 'POST').length, 0);
  await a.sync.conserverLocale({ transfert: true });
  assert.equal(a.reseau.versions[0].donnees.reglages.classe, 'Mon ancien carnet');
  assert.equal(a.locaux.get(null).reglages.classe, 'Mon ancien carnet');
  assert.equal(a.reseau.versions[0].donnees.reglages.codeAcces, undefined);
});

test('nouvel appareil : récupération automatique du carnet Drive et des images', async () => {
  const v = version('v1', 'Mon carnet cloud');
  v.donnees.ulis.photo = 'data:image/png;base64,EXEMPLE';
  const a = appareil({ versions: [v], legacy: carnet('Ancien navigateur') });
  await a.sync.initialiser();
  assert.equal(a.store.etat.reglages.classe, 'Mon carnet cloud');
  assert.equal(a.store.etat.ulis.photo, v.donnees.ulis.photo);
  assert.equal(a.appels.filter((r) => r.opts.method === 'POST').length, 0);
});

test('saisie sans rendu : envoyée, code Albert exclu', async () => {
  const a = appareil({ versions: [version('v1', 'Cloud')] });
  await a.sync.initialiser();
  a.store.modifier('Modifié au clavier');
  assert.equal(a.sync.statut.attente, true);
  await a.sync.synchroniser();
  assert.equal(a.reseau.versions[0].donnees.reglages.classe, 'Modifié au clavier');
  assert.equal(a.sync.statut.attente, false);
});

test('coupure réseau puis reprise : modifications conservées et envoyées', async () => {
  const a = appareil({ versions: [version('v1', 'Cloud')] });
  await a.sync.initialiser();
  a.reseau.panne = true;
  a.store.modifier('Hors ligne');
  await a.sync.synchroniser();
  assert.equal(a.sync.statut.attente, true);
  assert.equal(a.store.etat.reglages.classe, 'Hors ligne');
  a.reseau.panne = false;
  await a.sync.initialiser();
  assert.equal(a.reseau.versions[0].donnees.reglages.classe, 'Hors ligne');
  assert.equal(a.sync.statut.attente, false);
});

test('rechargement avec des modifications en attente : reprise depuis le cache du compte', async () => {
  const stockage = memoire();
  stockage.setItem('carnet-cloud-A', JSON.stringify({ versions: ['v1'], sale: true }));
  const a = appareil({ cache: { A: carnet('Cache non envoyé') }, actif: 'A', stockage, versions: [version('v1', 'Cloud ancien')] });
  await a.sync.initialiser();
  assert.equal(a.reseau.versions[0].donnees.reglages.classe, 'Cache non envoyé');
});

test('modification pendant un envoi : elle reste en attente après la réponse', async () => {
  const a = appareil({ versions: [version('v1', 'Cloud')] });
  await a.sync.initialiser();
  a.store.modifier('Première saisie');
  a.reseau.avantPost = async () => { a.store.modifier('Saisie pendant l’envoi'); };
  await a.sync.synchroniser();
  assert.equal(a.reseau.versions[0].donnees.reglages.classe, 'Première saisie');
  assert.equal(a.sync.statut.attente, true);
  a.reseau.avantPost = null;
  await a.sync.synchroniser();
  assert.equal(a.reseau.versions[0].donnees.reglages.classe, 'Saisie pendant l’envoi');
});

test('modifications concurrentes : aucun remplacement silencieux, résolution explicite', async () => {
  const a = appareil({ versions: [version('v1', 'Cloud')] });
  await a.sync.initialiser();
  a.store.modifier('Ma version');
  a.reseau.versions = [version('v2', 'Autre appareil')];
  await a.sync.synchroniser();
  assert.equal(a.sync.statut.phase, 'conflit');
  assert.equal(a.store.etat.reglages.classe, 'Ma version');
  assert.equal(a.appels.filter((r) => r.opts.method === 'POST').length, 0);
  await a.sync.conserverLocale();
  assert.equal(a.reseau.versions[0].donnees.reglages.classe, 'Ma version');
});

test('deux têtes concurrentes : choix Drive réunit les branches sans écraser un fichier', async () => {
  const a = appareil({ versions: [version('v1', 'Version A'), version('v2', 'Version B')] });
  await a.sync.initialiser();
  assert.equal(a.sync.statut.phase, 'conflit');
  await a.sync.choisirVersion('v2');
  assert.equal(a.store.etat.reglages.classe, 'Version B');
  assert.deepEqual(a.appels.find((r) => r.opts.method === 'POST').opts.body.precedentes, ['v1', 'v2']);
});

test('changement de compte : le cache A ne devient pas le carnet B', async () => {
  const stockage = memoire();
  stockage.setItem('carnet-cloud-A', JSON.stringify({ versions: ['v1'], sale: true }));
  const a = appareil({ cache: { A: carnet('Privé A') }, actif: 'A', stockage, compte: 'B', versions: [version('v2', 'Privé B')] });
  await a.sync.initialiser();
  assert.equal(a.store.etat.reglages.classe, 'Privé B');
  assert.equal(a.locaux.get('A').reglages.classe, 'Privé A');
  assert.equal(a.appels.filter((r) => r.opts.method === 'POST').length, 0);
});

test('compte changé côté serveur : réponse rejetée, aucune donnée appliquée', async () => {
  const a = appareil({ versions: [version('v1', 'Privé A')] });
  await a.sync.initialiser();
  a.reseau.compte = 'B';
  a.reseau.versions = [version('v2', 'Privé B')];
  await a.sync.synchroniser();
  assert.equal(a.sync.statut.phase, 'reconnexion');
  assert.equal(a.store.etat.reglages.classe, 'Privé A');
});

test('saisie pendant la lecture de session au démarrage : conservée', async () => {
  const stockage = memoire();
  stockage.setItem('carnet-cloud-A', JSON.stringify({ versions: ['v1'], sale: false }));
  const a = appareil({ cache: { A: carnet('Cache') }, actif: 'A', stockage, versions: [version('v1', 'Cloud')] });
  let continuer;
  a.reseau.attendreStatut = new Promise((resolve) => { continuer = resolve; });
  const initialisation = a.sync.initialiser();
  a.store.modifier('Saisie immédiate');
  continuer();
  await initialisation;
  assert.equal(a.reseau.versions[0].donnees.reglages.classe, 'Saisie immédiate');
});

test('autre onglet : les envois restent bloqués jusqu’au rechargement', async () => {
  const a = appareil({ versions: [version('v1', 'Cloud')] });
  await a.sync.initialiser();
  a.store.modifier('Ma saisie');
  a.sync.autreOnglet();
  await a.sync.synchroniser();
  await a.sync.initialiser();
  await a.sync.conserverLocale();
  assert.equal(a.sync.statut.phase, 'onglet');
  assert.equal(a.appels.filter((r) => r.opts.method === 'POST').length, 0);
});

test('graphe de versions : les branches restent visibles jusqu’à une résolution', () => {
  const v = (id, precedentes) => ({ id, precedentes, createdTime: '2026-12-17' });
  assert.deepEqual(tetesVersions([v('a', []), v('b', ['a']), v('c', ['a'])]).map((f) => f.id), ['b', 'c']);
  assert.deepEqual(tetesVersions([v('a', []), v('b', ['a']), v('c', ['a']), v('d', ['b', 'c'])]).map((f) => f.id), ['d']);
  assert.throws(() => donneesCloud({ v: 4, edt: {}, journal: {} }));
});
