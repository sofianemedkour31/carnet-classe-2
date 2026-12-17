// Classement lexical des objectifs du référentiel (BM25 simplifié, sans dépendance).
// Module isomorphe : utilisé par le relais Albert (pré-sélection + repli) ET par le navigateur
// (mode hors-ligne, recherche manuelle dans le référentiel).

const STOP = new Set(`a à au aux avec ce ces cet cette d de des du elle elles en et est être il ils je la le les leur leurs lui ma mais me mes moi mon ne nos notre nous on ou où par pas pour qu que qui sa se ses son sur ta te tes toi ton tu un une vos votre vous y l s c j n m t qu' d' l'
  séance seance séances leçon lecon atelier travail travailler activité activite découverte decouverte entrainement entraînement consolidation révision revision évaluation evaluation exercice exercices
  savoir faire fait sont cela ça ca dont comme quand puis aussi très tres`.split(/\s+/).filter(Boolean));

// Mots qui gardent du sens même s'ils sont courts / fréquents
const KEEP = new Set(['reste', 'tout', 'parts', 'fois', 'moins', 'plus', 'son', 'sons']);

export function normaliser(str = '') {
  return String(str)
    .toLowerCase()
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/œ/g, 'oe').replace(/æ/g, 'ae')
    .replace(/[’`]/g, "'");
}

function stem(w) {
  if (w.length <= 3) return w;
  let s = w;
  s = s.replace(/(aux)$/, 'al');
  s = s.replace(/([^s])(s|x)$/, '$1');
  for (const suf of ['issement', 'ements', 'ement', 'ations', 'ation', 'euses', 'euse', 'eurs', 'eur', 'ions', 'ent', 'ees', 'ee', 'er', 'ir', 're', 'ez', 'es', 'e']) {
    if (s.length - suf.length >= 4 && s.endsWith(suf)) { s = s.slice(0, -suf.length); break; }
  }
  return s;
}

export function tokens(str) {
  const raw = normaliser(str).split(/[^a-z0-9]+/).filter(Boolean);
  const out = [];
  for (const w of raw) {
    if (STOP.has(w) && !KEEP.has(w)) continue;
    if (w.length < 2 && !/\d/.test(w)) continue;
    out.push(stem(w));
  }
  return out;
}

function withBigrams(toks) {
  const out = [...toks];
  for (let i = 0; i < toks.length - 1; i++) out.push(`${toks[i]}_${toks[i + 1]}`);
  return out;
}

// Poids des champs d'un objectif
const FIELDS = [
  ['libelle', 1.0],
  ['indices', 0.9],
  ['sousDomaine', 0.6],
  ['domaine', 0.25],
];

const cache = new WeakMap();
function indexer(items) {
  if (cache.has(items)) return cache.get(items);
  const docs = items.map((it) => {
    const tf = new Map();
    let len = 0;
    for (const [field, w] of FIELDS) {
      for (const t of withBigrams(tokens(it[field] || ''))) {
        tf.set(t, (tf.get(t) || 0) + w);
        len += w;
      }
    }
    return { it, tf, len };
  });
  const df = new Map();
  for (const d of docs) for (const t of d.tf.keys()) df.set(t, (df.get(t) || 0) + 1);
  const avg = docs.reduce((s, d) => s + d.len, 0) / Math.max(docs.length, 1);
  const idx = { docs, df, avg, N: docs.length };
  cache.set(items, idx);
  return idx;
}

/**
 * Classe les objectifs pour une requête.
 * @param {Array} items  objectifs (déjà filtrés par niveau / matière si souhaité)
 * @param {string} query titre de séance (+ précisions)
 * @param {number} limit
 * @returns {Array<{item, score}>} triés par score décroissant, score > 0 uniquement
 */
// Formulations courantes d'enseignants → vocabulaire du programme (utile surtout hors ligne)
const EXPANSIONS = [
  [/\b(le|les|un|des|du) sons?\b|\[[a-z~]{1,4}\]|\bphonolog/, 'correspondances graphophonemiques cgp decoder encoder grapheme phoneme'],
  [/\bconjug/, 'conjuguer conjugaison'],
  [/\bproduction d.ecrit|\bredaction|\brediger/, 'produire des ecrits'],
  [/\bcalcul mental\b/, 'calcul mental procedures'],
];

export function classer(items, query, limit = 15) {
  if (!items.length) return [];
  const idx = indexer(items);
  const n = normaliser(query);
  for (const [re, plus] of EXPANSIONS) if (re.test(n)) query += ` ${plus}`;
  const q = withBigrams(tokens(query));
  if (!q.length) return [];
  const k1 = 1.2, b = 0.35;
  const scored = idx.docs.map((d) => {
    let s = 0;
    for (const t of new Set(q)) {
      const f = d.tf.get(t);
      if (!f) continue;
      const n = idx.df.get(t) || 0;
      const idf = Math.log(1 + (idx.N - n + 0.5) / (n + 0.5));
      // une expression entière pèse plus qu'un mot isolé ; un nombre seul pèse peu
      // (les données d'un énoncé, « 43 cerises », ne doivent pas tirer vers « Ajouter 8, 9, 18… »)
      const bonus = /^\d+$/.test(t) ? 0.2 : t.includes('_') ? 1.6 : 1;
      s += bonus * idf * (f * (k1 + 1)) / (f + k1 * (1 - b + b * d.len / idx.avg));
    }
    return { item: d.it, score: s };
  });
  return scored.filter((x) => x.score > 0).sort((a, b2) => b2.score - a.score).slice(0, limit);
}

// Correspondance entre les matières de l'emploi du temps et celles du référentiel
const MATIERES = {
  'Mathématiques': ['math', 'maths', 'mathematiques', 'calcul', 'numeration', 'geometrie', 'mesures', 'problemes'],
  'Français': ['francais', 'lecture', 'ecriture', 'grammaire', 'orthographe', 'conjugaison', 'vocabulaire', 'dictee', 'production', 'litterature', 'oral', 'poesie', 'etude de la langue', 'edl', 'copie'],
};

export function matiereReferentiel(nom = '') {
  const n = normaliser(nom);
  for (const [m, keys] of Object.entries(MATIERES)) if (keys.some((k) => n.includes(k))) return m;
  return null;
}

export function filtrer(items, { niveau, matiere } = {}) {
  return items.filter((it) => (!niveau || it.niveau === niveau) && (!matiere || it.matiere === matiere));
}

/**
 * Choisit l'ensemble d'objectifs à examiner pour une séance.
 * Par défaut : la discipline du créneau. Si le titre relève nettement de l'autre discipline
 * (ex. « tables de multiplication » saisi sur un créneau de français), on élargit et on le signale.
 */
export function choisirPool(items, { niveau, matiere, requete }) {
  const m = matiereReferentiel(matiere) || matiereReferentiel(requete);
  if (!m) return { pool: filtrer(items, { niveau }), matiere: null, avertissement: null };
  const autre = m === 'Français' ? 'Mathématiques' : 'Français';
  const pool = filtrer(items, { niveau, matiere: m });
  const poolAutre = filtrer(items, { niveau, matiere: autre });
  const a = classer(pool, requete, 1)[0]?.score || 0;
  const b = classer(poolAutre, requete, 1)[0]?.score || 0;
  if (b > 6 && b > 1.8 * a && a < 5) {
    return { pool: [...pool, ...poolAutre], matiere: m, avertissement: `Le titre semble relever ${autre === 'Français' ? 'du français' : 'des mathématiques'} alors que le créneau est en ${m === 'Français' ? 'français' : 'mathématiques'} : les deux disciplines ont été examinées.` };
  }
  return { pool, matiere: m, avertissement: null };
}
