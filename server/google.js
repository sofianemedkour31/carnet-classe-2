import { randomBytes, createHash, createCipheriv, createDecipheriv, timingSafeEqual } from 'node:crypto';

export const PORTEE_DRIVE = 'https://www.googleapis.com/auth/drive.file';
const SESSION = 'carnet_session';
const OAUTH = 'carnet_oauth';
const DUREE = 30 * 24 * 3600;

export function configuration() {
  const { GOOGLE_CLIENT_ID: id, GOOGLE_CLIENT_SECRET: secret, SESSION_SECRET: cle, APP_URL: origine } = process.env;
  if (!id || !secret || !cle || cle.length < 32 || !origine) return null;
  try {
    const url = new URL(origine);
    if (url.origin !== origine || (url.protocol !== 'https:' && !(url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname)))) return null;
    return { id, secret, cle, origine, callback: `${origine}/api/google?action=callback`, secure: url.protocol === 'https:' };
  } catch { return null; }
}

function chiffrer(objet, cfg) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', createHash('sha256').update(cfg.cle).digest(), iv);
  return Buffer.concat([iv, cipher.update(JSON.stringify(objet)), cipher.final(), cipher.getAuthTag()]).toString('base64url');
}

function dechiffrer(valeur, cfg) {
  try {
    const b = Buffer.from(valeur, 'base64url');
    const d = createDecipheriv('aes-256-gcm', createHash('sha256').update(cfg.cle).digest(), b.subarray(0, 12));
    d.setAuthTag(b.subarray(-16));
    const objet = JSON.parse(Buffer.concat([d.update(b.subarray(12, -16)), d.final()]).toString());
    return objet.exp > Date.now() ? objet : null;
  } catch { return null; }
}

function lireCookie(req, nom, cfg) {
  const valeur = (req.headers.cookie || '').split(';').map((x) => x.trim()).find((x) => x.startsWith(`${nom}=`))?.slice(nom.length + 1);
  return valeur ? dechiffrer(valeur, cfg) : null;
}

function cookie(res, nom, objet, cfg, age) {
  const valeur = objet ? chiffrer(objet, cfg) : '';
  if (valeur.length > 3800) throw new Error('Session Google trop volumineuse.');
  const avant = res.getHeader('Set-Cookie') || [];
  res.setHeader('Set-Cookie', [...(Array.isArray(avant) ? avant : [avant]), `${nom}=${valeur}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${age}${cfg.secure ? '; Secure' : ''}`]);
}

export const lireSession = (req, cfg) => lireCookie(req, SESSION, cfg);
export const sauverSession = (res, session, cfg) => cookie(res, SESSION, session, cfg, Math.max(0, Math.floor((session.exp - Date.now()) / 1000)));
export const effacerSession = (res, cfg) => cookie(res, SESSION, null, cfg, 0);

export function erreurHTTP(message, status = 400) {
  return Object.assign(new Error(message), { status });
}

export function verifierOrigine(req, cfg) {
  if (req.headers.origin !== cfg.origine || req.headers['x-carnet-request'] !== '1') {
    throw erreurHTTP('Requête refusée : origine incorrecte.', 403);
  }
}

export function rediriger(res, destination) {
  res.statusCode = 302;
  res.setHeader('Location', destination);
  res.end();
}

export function commencerConnexion(res, cfg) {
  const state = randomBytes(32).toString('base64url');
  const verifier = randomBytes(48).toString('base64url');
  cookie(res, OAUTH, { state, verifier, exp: Date.now() + 10 * 60000 }, cfg, 600);
  const url = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  url.search = new URLSearchParams({ client_id: cfg.id, redirect_uri: cfg.callback,
    response_type: 'code', scope: `openid email profile ${PORTEE_DRIVE}`, access_type: 'offline',
    prompt: 'consent select_account', state, code_challenge_method: 'S256',
    code_challenge: createHash('sha256').update(verifier).digest('base64url') }).toString();
  rediriger(res, url.href);
}

export async function requeteGoogle(url, options = {}) {
  let reponse;
  try { reponse = await fetch(url, { ...options, signal: AbortSignal.timeout(20000) }); }
  catch { throw erreurHTTP('Google est injoignable. Vos données restent sur cet appareil ; réessayez.', 502); }
  if (!reponse.ok) {
    if (reponse.status === 401) throw erreurHTTP('La connexion Google a expiré. Reconnectez-vous.', 401);
    if (reponse.status === 403) throw erreurHTTP('Accès Drive refusé : vérifiez les autorisations Google, l’activation de l’API et l’espace disponible.', 403);
    if (reponse.status === 404) throw erreurHTTP('Cette version Drive n’est plus disponible.', 404);
    throw erreurHTTP('Google n’a pas pu terminer la demande. Réessayez sans effacer votre copie locale.', 502);
  }
  return reponse;
}

async function demanderJeton(cfg, params) {
  const reponse = await fetch('https://oauth2.googleapis.com/token', { method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: cfg.id, client_secret: cfg.secret, ...params }),
    signal: AbortSignal.timeout(20000) });
  if (!reponse.ok) throw erreurHTTP('Autorisation Google expirée ou configuration incorrecte. Reconnectez-vous.', 401);
  return reponse.json();
}

export async function terminerConnexion(req, res, cfg, params) {
  const attente = lireCookie(req, OAUTH, cfg);
  const recu = params.get('state') || '';
  if (!attente || recu.length !== attente.state.length || !timingSafeEqual(Buffer.from(recu), Buffer.from(attente.state))) {
    throw erreurHTTP('Connexion Google refusée : état de sécurité invalide. Recommencez.', 400);
  }
  cookie(res, OAUTH, null, cfg, 0);
  if (params.get('error')) return rediriger(res, '/?google=annule#/reglages');
  if (!params.get('code')) throw erreurHTTP('Code de connexion Google absent.');
  const jeton = await demanderJeton(cfg, { code: params.get('code'), grant_type: 'authorization_code', redirect_uri: cfg.callback, code_verifier: attente.verifier });
  if (!jeton.refresh_token || !jeton.access_token || !jeton.scope?.split(' ').includes(PORTEE_DRIVE)) {
    throw erreurHTTP('Autorisez l’accès aux fichiers de l’application dans Drive pour activer la sauvegarde.');
  }
  const profil = await (await requeteGoogle('https://openidconnect.googleapis.com/v1/userinfo', {
    headers: { Authorization: `Bearer ${jeton.access_token}` },
  })).json();
  if (!profil.sub || !profil.email_verified) throw erreurHTTP('Compte Google non vérifié.', 401);
  const session = { utilisateur: { id: profil.sub, email: profil.email, nom: (profil.name || profil.email).slice(0, 120) },
    refresh: jeton.refresh_token, access: jeton.access_token, accessExp: Date.now() + jeton.expires_in * 1000,
    exp: Date.now() + DUREE * 1000 };
  sauverSession(res, session, cfg);
  rediriger(res, '/#/reglages');
}

export async function jetonSession(req, res, cfg) {
  const session = lireSession(req, cfg);
  if (!session) throw erreurHTTP('Connectez votre compte Google pour retrouver votre carnet.', 401);
  if (session.accessExp < Date.now() + 60000) {
    const jeton = await demanderJeton(cfg, { grant_type: 'refresh_token', refresh_token: session.refresh });
    session.access = jeton.access_token;
    session.accessExp = Date.now() + jeton.expires_in * 1000;
    if (jeton.refresh_token) session.refresh = jeton.refresh_token;
    sauverSession(res, session, cfg);
  }
  return session;
}
