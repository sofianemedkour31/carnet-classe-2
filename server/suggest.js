// Pipeline de suggestion des compétences pour une séance.
//  1. filtre du référentiel (niveau + matière)
//  2. classement lexical (toujours) + similarité sémantique Albert (si clé)
//  3. choix final par le modèle de chat Albert, contraint aux identifiants proposés
//  4. repli local si Albert est indisponible : l'enseignant obtient toujours une proposition

import { createRequire } from 'node:module';
import { classer, choisirPool } from '../public/js/matcher.js';
import { config, embeddings, chatJSON, cosinus } from './albert.js';

const require = createRequire(import.meta.url);
const REF = require('../public/data/referentiel.json');
const PAR_ID = new Map(REF.items.map((it) => [it.id, it]));

// Ce qui part vers le navigateur : sans les indices de classement
const publier = ({ indices, ...it }) => it;

const vecteurs = new Map(); // cache des embeddings du référentiel (vit tant que l'instance est chaude)

const texteObjectif = (it) => `${it.matiere} ${it.niveau} — ${it.sousDomaine} : ${it.libelle}${it.indices ? ` (${it.indices.split(' ').slice(0, 25).join(' ')})` : ''}`;

async function scoresSemantiques(pool, requete) {
  const manquants = pool.filter((it) => !vecteurs.has(it.id));
  if (manquants.length) {
    const vs = await embeddings(manquants.map(texteObjectif));
    manquants.forEach((it, i) => vecteurs.set(it.id, vs[i]));
  }
  const [q] = await embeddings([requete]);
  return new Map(pool.map((it) => [it.id, cosinus(q, vecteurs.get(it.id))]));
}

const normaliserScores = (m) => {
  const v = [...m.values()];
  const min = Math.min(...v), max = Math.max(...v);
  return new Map([...m].map(([k, x]) => [k, max > min ? (x - min) / (max - min) : 0]));
};

const SYSTEME = `Tu es conseiller pédagogique dans le premier degré en France. Tu aides un professeur des écoles à remplir son cahier journal.
On te donne le titre d'une séance (et parfois des précisions) et une liste d'objectifs d'apprentissage OFFICIELS issus des programmes 2024 du cycle 2 (BO n°41 du 31 octobre 2024), chacun précédé de son identifiant.

Ta tâche :
- Choisir de 1 à 3 objectifs qui décrivent ce que les élèves apprennent réellement pendant cette séance, du plus pertinent au moins pertinent.
- Tu n'utilises QUE des identifiants présents dans la liste. Tu ne reformules jamais un objectif et tu n'en inventes aucun.
- Si aucun objectif ne convient vraiment, renvoie une liste vide.
- En résolution de problèmes, raisonne sur la structure du problème et non sur les mots de l'énoncé : une transformation (ajout, retrait, « ce qu'il reste », « combien avant ») est un problème de type parties-tout (recherche d'une partie ou du tout) ; « combien de plus / de moins que » relève de la comparaison ; « fois plus » de la comparaison multiplicative.
- Propose aussi un objectif de séance concret, court (15 mots maximum), qui commence par un verbe à l'infinitif.
- « precision » : une courte mention utile au cahier journal (ex. « parties-tout, recherche d'une partie »), ou null.

Réponds UNIQUEMENT avec un objet JSON de la forme :
{"competences":[{"id":"…","justification":"une phrase courte"}],"objectif_seance":"…","precision":"…"}`;

export async function suggerer({ titre, details = '', matiere = '', niveau = 'CE2' }) {
  titre = String(titre || '').trim().slice(0, 300);
  details = String(details || '').trim().slice(0, 1200);
  if (!titre) return { erreur: 'Titre de séance manquant.' };

  const requete = `${titre}${details ? `. ${details}` : ''}`;
  const { pool, matiere: matiereRef, avertissement } = choisirPool(REF.items, { niveau, matiere, requete });
  const lexical = classer(pool, `${requete} ${matiere}`, 40);

  const base = { matiere: matiereRef, niveau, avertissements: avertissement ? [avertissement] : [] };
  if (!matiereRef) base.avertissements.push(`La discipline « ${matiere || 'non précisée'} » n'est pas encore dans le référentiel (français et mathématiques cycle 2 pour l'instant) : recherche élargie aux deux.`);

  // ── Mode local (pas de clé, ou en cas d'erreur Albert)
  const local = (raison) => ({
    ...base,
    mode: 'local',
    raison,
    suggestions: lexical.slice(0, 3).map(({ item, score }) => ({ ...publier(item), score: +score.toFixed(2), justification: 'Correspondance par mots-clés.' })),
    candidats: lexical.slice(3, 12).map(({ item }) => publier(item)),
    objectif: null,
    precision: null,
  });

  if (!config.key) return local('Clé Albert non configurée sur le serveur.');

  try {
    // ── Pré-sélection hybride : lexical + sémantique
    const lex = new Map(pool.map((it) => [it.id, 0]));
    lexical.forEach(({ item, score }) => lex.set(item.id, score));
    let fusion;
    try {
      const sem = await scoresSemantiques(pool, `${matiereRef || ''} ${niveau} — séance : ${requete}`);
      const L = normaliserScores(lex), S = normaliserScores(sem);
      fusion = pool.map((it) => ({ item: it, score: 0.55 * S.get(it.id) + 0.45 * L.get(it.id) }));
    } catch (e) {
      base.avertissements.push('Similarité sémantique indisponible, pré-sélection par mots-clés.');
      fusion = pool.map((it) => ({ item: it, score: lex.get(it.id) }));
    }
    fusion.sort((a, b) => b.score - a.score);
    const candidats = fusion.slice(0, 14).map((x) => x.item);

    // ── Choix contraint par le modèle de chat
    const liste = candidats.map((it) => `${it.id} | ${it.sousDomaine} | ${it.libelle}`).join('\n');
    const { data, model } = await chatJSON([
      { role: 'system', content: SYSTEME },
      { role: 'user', content: `Niveau : ${niveau}\nDiscipline : ${matiere || matiereRef || 'non précisée'}\nTitre de la séance : ${titre}${details ? `\nPrécisions : ${details}` : ''}\n\nObjectifs possibles :\n${liste}` },
    ]);

    const autorises = new Set(candidats.map((c) => c.id));
    const vus = new Set();
    const suggestions = [];
    let rejetes = 0;
    for (const c of Array.isArray(data?.competences) ? data.competences : []) {
      const id = String(c?.id || '').trim();
      if (!autorises.has(id) || vus.has(id)) { rejetes++; continue; }
      vus.add(id);
      suggestions.push({ ...publier(PAR_ID.get(id)), justification: String(c.justification || '').slice(0, 240) });
      if (suggestions.length === 3) break;
    }
    if (rejetes) base.avertissements.push(`${rejetes} proposition(s) du modèle écartée(s) : identifiant hors référentiel.`);

    return {
      ...base,
      mode: 'albert',
      modele: model,
      suggestions,
      candidats: candidats.filter((c) => !vus.has(c.id)).slice(0, 9).map(publier),
      objectif: typeof data?.objectif_seance === 'string' ? data.objectif_seance.slice(0, 160) : null,
      precision: typeof data?.precision === 'string' && data.precision !== 'null' ? data.precision.slice(0, 120) : null,
    };
  } catch (e) {
    console.error('[suggest] Albert indisponible :', e.message);
    return local(`Albert indisponible (${e.status || e.code || 'réseau'}) : proposition par mots-clés.`);
  }
}
