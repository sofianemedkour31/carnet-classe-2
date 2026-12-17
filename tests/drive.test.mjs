import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { lireDrive, ecrireDrive, MAX_OCTETS } from '../server/drive.js';

const originalFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = originalFetch; });
const carnet = (classe = 'Exemple') => ({ v: 4, reglages: { classe, codeAcces: 'secret' }, matieres: [], edt: { creneaux: [] }, journal: {}, ulis: {}, sequences: [], programmations: [], planner108: { categories: [] } });
function simulerDrive() {
  const fichiers = new Map();
  const appels = [];
  let numero = 0;
  globalThis.fetch = async (input, options = {}) => {
    const url = new URL(input);
    appels.push({ url, options });
    if (url.pathname.includes('/upload/')) {
      const boundary = options.headers['Content-Type'].split('boundary=')[1];
      const parts = options.body.split(`--${boundary}`);
      const metadata = JSON.parse(parts[1].split('\r\n\r\n')[1].trim());
      const data = parts[2].split('\r\n\r\n')[1].trim();
      const f = { ...metadata, id: `version${++numero}`, createdTime: new Date().toISOString(), data };
      fichiers.set(f.id, f);
      return Response.json({ id: f.id, createdTime: f.createdTime });
    }
    if (options.method === 'POST') {
      const f = { ...JSON.parse(options.body), id: `dossier${++numero}`, createdTime: new Date().toISOString() };
      fichiers.set(f.id, f);
      return Response.json(f);
    }
    if (url.searchParams.get('alt') === 'media') {
      const f = fichiers.get(url.pathname.split('/').pop());
      return f ? new Response(f.data) : new Response('', { status: 404 });
    }
    const type = url.searchParams.get('q').includes("value='version'") ? 'version' : 'dossier';
    return Response.json({ files: [...fichiers.values()].filter((f) => f.appProperties?.type === type && !f.trashed) });
  };
  return { fichiers, appels };
}

test('première sauvegarde : dossier privé, JSON complet et aucun code Albert', async () => {
  const { fichiers, appels } = simulerDrive();
  const e = carnet();
  e.ulis.photo = 'data:image/png;base64,IMAGE';
  const r = await ecrireDrive('token', { donnees: e, precedentes: [] });
  assert.ok(r.dossierId);
  assert.equal(fichiers.size, 2);
  const v = fichiers.get(r.versions[0].id);
  const contenu = JSON.parse(v.data);
  assert.equal(contenu.donnees.ulis.photo, e.ulis.photo);
  assert.equal(contenu.donnees.reglages.codeAcces, undefined);
  assert.deepEqual(v.parents, [r.dossierId]);
  assert.ok(appels.every((a) => !a.url.pathname.includes('permissions')));
  const lu = await lireDrive('token');
  assert.equal(lu.donnees.reglages.classe, 'Exemple');
  assert.deepEqual(lu.versions.map((v) => v.id), r.versions.map((v) => v.id));
});

test('nouvelle sauvegarde : la précédente reste disponible comme fichier, jamais de PATCH ni DELETE', async () => {
  const { fichiers, appels } = simulerDrive();
  const a = await ecrireDrive('token', { donnees: carnet('Avant'), precedentes: [] });
  const b = await ecrireDrive('token', { donnees: carnet('Après'), precedentes: [a.versions[0].id] });
  assert.equal(fichiers.size, 3);
  assert.equal(JSON.parse(fichiers.get(a.versions[0].id).data).donnees.reglages.classe, 'Avant');
  assert.equal((await lireDrive('token')).donnees.reglages.classe, 'Après');
  assert.deepEqual(b.versions[0].precedentes, [a.versions[0].id]);
  assert.ok(appels.every((a) => !['PATCH', 'DELETE'].includes(a.options.method)));
});

test('base obsolète : réponse de conflit avant tout nouvel envoi', async () => {
  const { fichiers } = simulerDrive();
  await ecrireDrive('token', { donnees: carnet(), precedentes: [] });
  await assert.rejects(ecrireDrive('token', { donnees: carnet('À ne pas envoyer'), precedentes: [] }), (e) => e.status === 409);
  assert.equal(fichiers.size, 2);
});

test('deux envois simultanés : les deux fichiers sont conservés et les branches détectées', async () => {
  const { fichiers } = simulerDrive();
  const [a, b] = await Promise.all([
    ecrireDrive('A', { donnees: carnet('Appareil A'), precedentes: [] }),
    ecrireDrive('B', { donnees: carnet('Appareil B'), precedentes: [] }),
  ]);
  const r = await lireDrive('token');
  assert.equal(r.versions.length, 2);
  assert.equal(r.donnees, null);
  assert.ok(fichiers.has(a.versions[0].id));
  assert.ok(fichiers.has(b.versions[0].id));
  const choix = await lireDrive('token', b.versions[0].id);
  assert.equal(choix.donnees.reglages.classe, 'Appareil B');
  await ecrireDrive('token', { donnees: choix.donnees, precedentes: r.versions.map((v) => v.id) });
  assert.equal((await lireDrive('token')).versions.length, 1);
  assert.equal([...fichiers.values()].filter((f) => f.appProperties.type === 'version').length, 3);
});

test('identifiant Drive arbitraire : pas de lecture hors du carnet de ce compte', async () => {
  const { appels } = simulerDrive();
  await assert.rejects(lireDrive('token', 'fichierAutreApplication'), (e) => e.status === 404);
  assert.ok(!appels.some((a) => a.url.searchParams.get('alt') === 'media'));
});

test('version endommagée, références invalides et limite de taille : refus sans écriture', async () => {
  const { fichiers } = simulerDrive();
  await assert.rejects(ecrireDrive('token', { donnees: carnet(), precedentes: ['../autre'] }));
  const trop = carnet();
  trop.image = 'x'.repeat(MAX_OCTETS);
  await assert.rejects(ecrireDrive('token', { donnees: trop, precedentes: [] }), (e) => e.status === 413);
  assert.equal(fichiers.size, 0);
  const r = await ecrireDrive('token', { donnees: carnet(), precedentes: [] });
  fichiers.get(r.versions[0].id).data = 'contenu modifié accidentellement';
  await assert.rejects(lireDrive('token'), (e) => e.status === 422);
});

test('pagination Drive : toutes les branches sont examinées', async () => {
  const dates = ['2026-12-17T10:00:00Z', '2026-12-17T11:00:00Z'];
  const v = (id, parents, i) => ({ id, createdTime: dates[i], description: JSON.stringify({ format: 'carnet-classe-2', precedentes: parents }) });
  let pages = 0;
  globalThis.fetch = async (input) => {
    const u = new URL(input);
    if (u.searchParams.get('q')?.includes("value='dossier'")) return Response.json({ files: [] });
    pages++;
    return Response.json(u.searchParams.has('pageToken') ? { files: [v('b', ['a'], 1)] } : { files: [v('a', [], 0), v('c', [], 0)], nextPageToken: 'suite' });
  };
  const r = await lireDrive('token');
  assert.equal(pages, 2);
  assert.deepEqual(r.versions.map((v) => v.id), ['b', 'c']);
});
