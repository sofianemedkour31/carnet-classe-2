// Appels au relais /api. Si le relais est injoignable (fichier ouvert hors serveur, hors ligne…),
// on calcule une proposition par mots-clés directement dans le navigateur.

import { etat } from './store.js';
import { classer, choisirPool } from './matcher.js';

let REF = null;
export async function referentiel() {
  if (!REF) REF = await fetch('/data/referentiel.json').then((r) => r.json());
  return REF;
}

const entetes = () => ({ 'Content-Type': 'application/json', ...(etat.reglages.codeAcces ? { 'x-access-code': etat.reglages.codeAcces } : {}) });

export async function suggererCompetences({ titre, details, matiere, niveau }) {
  try {
    const r = await fetch('/api/suggest', { method: 'POST', headers: entetes(), body: JSON.stringify({ titre, details, matiere, niveau }) });
    const j = await r.json().catch(() => ({}));
    if (r.status === 401) return { erreur: j.erreur || "Code d'accès requis." };
    if (r.ok) return j;
    if (j.erreur) return { erreur: j.erreur };
    throw new Error(`HTTP ${r.status}`);
  } catch (e) {
    return suggestionLocale({ titre, details, matiere, niveau }, 'Relais injoignable : proposition calculée dans le navigateur.');
  }
}

export async function suggestionLocale({ titre, details = '', matiere, niveau }, raison) {
  const ref = await referentiel();
  const requete = `${titre} ${details}`;
  const { pool, matiere: m, avertissement } = choisirPool(ref.items, { niveau, matiere, requete });
  const res = classer(pool, `${requete} ${matiere || ''}`, 12);
  const sansIndices = ({ indices, ...it }) => it;
  return {
    mode: 'local', raison, matiere: m, niveau, avertissements: avertissement ? [avertissement] : [],
    suggestions: res.slice(0, 3).map(({ item }) => ({ ...sansIndices(item), justification: 'Correspondance par mots-clés.' })),
    candidats: res.slice(3).map(({ item }) => sansIndices(item)),
    objectif: null, precision: null,
  };
}

export async function sante() {
  const r = await fetch('/api/sante', { headers: entetes() });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.erreur || `HTTP ${r.status}`);
  return j;
}

/** Mise en forme institutionnelle (co-intervention, bilan). `donnees` doit déjà être anonymisé. */
export async function mettreEnForme(genre, donnees) {
  try {
    const r = await fetch('/api/mise-en-forme', { method: 'POST', headers: entetes(), body: JSON.stringify({ genre, donnees }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) return { erreur: j.erreur || `Erreur ${r.status}` };
    return j;
  } catch {
    return { erreur: 'Relais injoignable : la mise en forme par Albert a besoin du serveur (npm run dev ou Vercel).' };
  }
}

export async function redigerPhase(corps) {
  try {
    const r = await fetch('/api/rediger', { method: 'POST', headers: entetes(), body: JSON.stringify(corps) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) return { erreur: j.erreur || `Erreur ${r.status}` };
    return j;
  } catch {
    return { erreur: 'Relais injoignable : la rédaction assistée a besoin du serveur (npm run dev ou Vercel).' };
  }
}
