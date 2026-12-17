import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import google from '../api/google.js';
import drive from '../api/drive.js';
import { configuration, PORTEE_DRIVE } from '../server/google.js';

const originalFetch = globalThis.fetch;
const variables = ['GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET', 'SESSION_SECRET', 'APP_URL'];
let anciennes;
beforeEach(() => {
  anciennes = Object.fromEntries(variables.map((k) => [k, process.env[k]]));
  Object.assign(process.env, { GOOGLE_CLIENT_ID: 'test.apps.googleusercontent.com', GOOGLE_CLIENT_SECRET: 'secret-test', SESSION_SECRET: 'x'.repeat(64), APP_URL: 'https://carnet.example.test' });
});
afterEach(() => {
  globalThis.fetch = originalFetch;
  for (const k of variables) { if (anciennes[k] === undefined) delete process.env[k]; else process.env[k] = anciennes[k]; }
});
function res() {
  const headers = {};
  return { headers, statusCode: 200, setHeader(k, v) { headers[k] = v; }, getHeader(k) { return headers[k]; },
    status(c) { this.statusCode = c; return this; }, json(v) { this.body = v; return this; }, end(v) { this.texte = v; } };
}
const req = (url, headers = {}, method = 'GET', body) => ({ url, method, headers, body });
const cookie = (r, nom) => r.headers['Set-Cookie'].find((c) => c.startsWith(`${nom}=`)).split(';')[0];

async function connecter({ expires = 3600, permission = true } = {}) {
  const debut = res();
  await google(req('/api/google?action=connexion'), debut);
  const url = new URL(debut.headers.Location);
  const oauthCookie = cookie(debut, 'carnet_oauth');
  const appels = [];
  globalThis.fetch = async (url, options) => {
    appels.push({ url: String(url), options });
    if (String(url).includes('/token')) return Response.json({ access_token: 'access-test-confidentiel', refresh_token: 'refresh-test-confidentiel', expires_in: expires, scope: permission ? `openid email profile ${PORTEE_DRIVE}` : 'openid email profile' });
    if (String(url).includes('/userinfo')) return Response.json({ sub: 'compte-A', email: 'enseignant@example.test', email_verified: true, name: 'Enseignant' });
    return Response.json({ files: [] });
  };
  const fin = res();
  await google(req(`/api/google?action=callback&code=code-test&state=${url.searchParams.get('state')}`, { cookie: oauthCookie }), fin);
  return { debut, url, fin, appels, session: fin.headers['Set-Cookie']?.some((c) => c.startsWith('carnet_session=')) ? cookie(fin, 'carnet_session') : null };
}

test('configuration absente : état lisible sans exposer de secrets', async () => {
  delete process.env.GOOGLE_CLIENT_SECRET;
  const r = res();
  await google(req('/api/google'), r);
  assert.deepEqual(r.body, { configure: false, utilisateur: null });
  assert.equal(configuration(), null);
});

test('origine de production fixe et HTTPS ; localhost autorisé pour le développement', () => {
  process.env.APP_URL = 'http://example.test';
  assert.equal(configuration(), null);
  process.env.APP_URL = 'https://example.test/chemin';
  assert.equal(configuration(), null);
  process.env.APP_URL = 'http://localhost:5173';
  assert.equal(configuration().secure, false);
});

test('OAuth : state aléatoire, PKCE, accès limité aux fichiers de l’application', async () => {
  const { url, debut } = await connecter();
  assert.equal(url.origin, 'https://accounts.google.com');
  assert.equal(url.searchParams.get('redirect_uri'), 'https://carnet.example.test/api/google?action=callback');
  assert.equal(url.searchParams.get('code_challenge_method'), 'S256');
  assert.ok(url.searchParams.get('state').length > 32);
  assert.ok(url.searchParams.get('scope').includes(PORTEE_DRIVE));
  assert.equal(url.searchParams.get('access_type'), 'offline');
  assert.match(debut.headers['Set-Cookie'][0], /HttpOnly; SameSite=Lax; Max-Age=600; Secure/);
});

test('callback forgé : aucun échange de code ni session créée', async () => {
  let appels = 0;
  globalThis.fetch = async () => { appels++; throw new Error('Ne doit pas être appelé'); };
  const r = res();
  await google(req('/api/google?action=callback&code=vole&state=faux'), r);
  assert.equal(appels, 0);
  assert.equal(r.headers.Location, '/?google=erreur#/reglages');
  assert.equal(r.headers['Set-Cookie'], undefined);
});

test('session chiffrée, HttpOnly et Secure ; aucun jeton dans le statut JSON', async () => {
  const { fin, session } = await connecter();
  assert.ok(session);
  assert.ok(!session.includes('refresh-test-confidentiel'));
  assert.match(fin.headers['Set-Cookie'].find((c) => c.startsWith('carnet_session=')), /HttpOnly.*Secure/);
  const r = res();
  await google(req('/api/google', { cookie: session }), r);
  assert.equal(r.body.utilisateur.id, 'compte-A');
  assert.ok(!JSON.stringify(r.body).includes('confidentiel'));
  assert.equal(r.headers['Cache-Control'], 'no-store');
});

test('cookie altéré : refus de lire les données Drive', async () => {
  const { session } = await connecter();
  const r = res();
  await drive(req('/api/drive', { cookie: `${session.slice(0, -8)}tampered` }), r);
  assert.equal(r.statusCode, 401);
});

test('Drive non autorisé par Google : aucune session de synchronisation', async () => {
  const { session, fin } = await connecter({ permission: false });
  assert.equal(session, null);
  assert.equal(fin.headers.Location, '/?google=erreur#/reglages');
});

test('POST intersite et origine absente : refus avant toute écriture', async () => {
  const { session } = await connecter();
  for (const origin of ['https://pirate.example', undefined]) {
    const r = res();
    await drive(req('/api/drive', { cookie: session, origin, 'x-carnet-request': '1' }, 'POST', {}), r);
    assert.equal(r.statusCode, 403);
  }
  const r = res();
  await google(req('/api/google?action=deconnexion', { cookie: session, origin: 'https://pirate.example', 'x-carnet-request': '1' }, 'POST'), r);
  assert.equal(r.statusCode, 403);
});

test('jeton expiré : renouvellement serveur avec le refresh token chiffré', async () => {
  const { session, appels } = await connecter({ expires: -1 });
  const r = res();
  await drive(req('/api/drive', { cookie: session }), r);
  assert.equal(r.statusCode, 200);
  assert.equal(r.body.compteId, 'compte-A');
  const renouvellement = appels.filter((a) => a.url.includes('/token'))[1];
  assert.equal(renouvellement.options.body.get('grant_type'), 'refresh_token');
  assert.equal(renouvellement.options.body.get('refresh_token'), 'refresh-test-confidentiel');
  assert.ok(r.headers['Set-Cookie'].some((c) => c.startsWith('carnet_session=')));
});

test('déconnexion : cookie supprimé sans effacer les fichiers Drive', async () => {
  const { session, appels } = await connecter();
  const avant = appels.length;
  const r = res();
  await google(req('/api/google?action=deconnexion', { cookie: session, origin: process.env.APP_URL, 'x-carnet-request': '1' }, 'POST'), r);
  assert.match(r.headers['Set-Cookie'][0], /carnet_session=;.*Max-Age=0/);
  assert.equal(appels.length, avant);
});
