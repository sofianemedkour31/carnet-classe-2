// Rédaction d'une phase de fiche de prep par Albert (proposer ou améliorer).
// Le modèle renvoie du JSON structuré ; le HTML est fabriqué côté navigateur à partir de texte échappé :
// aucune balise produite par le modèle n'est injectée telle quelle dans la page.

import { config, chatJSON } from './albert.js';

export const TYPES_ENCADRES = ['professeur', 'differenciation', 'prolongement', 'vigilance'];

const SYSTEME = `Tu es conseiller pédagogique dans le premier degré en France. Tu aides un professeur des écoles à rédiger une phase de sa fiche de préparation.
Principes :
- Enseignement explicite : objectif annoncé, modelage par l'enseignant (« je fais »), pratique guidée (« nous faisons »), pratique autonome (« vous faites »), vérification de la compréhension, synthèse.
- Phrases courtes et concrètes, au présent, centrées sur ce que font l'enseignant et les élèves pendant la durée indiquée. Pas de jargon, pas de généralités.
- Respecte le niveau de classe, la durée de la phase et les objectifs du programme fournis. N'invente pas d'objectif.
- Si le professeur a déjà écrit un texte, garde son intention et ses choix : tu clarifies, tu complètes, tu ne remplaces pas sa démarche par une autre.
- Les élèves à besoins particuliers sont nombreux (classe inclusive) : la différenciation propose des aides concrètes (support, étayage, quantité, outil), pas des étiquettes.

Réponds UNIQUEMENT avec un objet JSON :
{"texte":"description de la phase, paragraphes séparés par \\n","encadres":[{"type":"professeur|differenciation|prolongement|vigilance","contenu":"…"}]}
- « professeur » : les paroles ou la consigne que l'enseignant dit aux élèves, entre guillemets.
- « differenciation » : 2 à 4 pistes, une par ligne, de la forme « Plus simple → … ».
- « prolongement » : une idée pour aller plus loin.
- « vigilance » : une difficulté ou une erreur fréquente à anticiper.
Au plus 3 encadrés, seulement s'ils sont utiles. Texte de 900 caractères au maximum.`;

const nettoyer = (s, max) => String(s ?? '').replace(/\r/g, '').replace(/<[^>]*>/g, '').trim().slice(0, max);

export async function rediger(corps = {}) {
  const phase = corps.phase || {};
  const titreSeance = nettoyer(corps.titreSeance, 200);
  if (!titreSeance && !nettoyer(phase.titre, 120)) return { erreur: 'Donne au moins un titre à la séance ou à la phase.' };
  if (!config.key) return { erreur: 'Albert n’est pas configuré sur le serveur (ALBERT_API_KEY) : la rédaction assistée est indisponible, le reste de la fiche fonctionne.' };

  const texteActuel = nettoyer(phase.texte, 2500);
  const mode = texteActuel ? 'ameliorer' : 'proposer';
  const objectifs = (Array.isArray(corps.objectifs) ? corps.objectifs : []).slice(0, 6).map((o) => `- ${nettoyer(o, 300)}`).join('\n');
  const autres = (Array.isArray(corps.autresPhases) ? corps.autresPhases : []).slice(0, 8).map((p) => `- ${nettoyer(p, 120)}`).join('\n');

  const demande = [
    `Séance : ${titreSeance || '(sans titre)'}`,
    `Niveau : ${nettoyer(corps.niveau, 20) || 'CE2'} · Discipline : ${nettoyer(corps.matiere, 60) || 'non précisée'}`,
    corps.objectif ? `Objectif de la séance : ${nettoyer(corps.objectif, 300)}` : '',
    objectifs ? `Objectifs du programme visés :\n${objectifs}` : '',
    autres ? `Phases de la séance (pour situer celle-ci) :\n${autres}` : '',
    `Phase à rédiger : ${nettoyer(phase.titre, 120) || '(sans titre)'} — durée ${Number(phase.duree) || 10} min`,
    texteActuel ? `Texte actuel du professeur (à ${mode === 'ameliorer' ? 'améliorer' : 'compléter'}) :\n${texteActuel}` : 'Le professeur n’a encore rien écrit : propose une première version.',
    corps.consigne ? `Demande particulière du professeur : ${nettoyer(corps.consigne, 400)}` : '',
  ].filter(Boolean).join('\n\n');

  try {
    const { data, model } = await chatJSON([{ role: 'system', content: SYSTEME }, { role: 'user', content: demande }], { maxTokens: 1500, temperature: 0.3 });
    const texte = nettoyer(data?.texte, 1200);
    const encadres = (Array.isArray(data?.encadres) ? data.encadres : [])
      .filter((e) => TYPES_ENCADRES.includes(e?.type) && nettoyer(e.contenu, 600))
      .slice(0, 3)
      .map((e) => ({ type: e.type, contenu: nettoyer(e.contenu, 600) }));
    if (!texte && !encadres.length) return { erreur: 'Albert n’a pas renvoyé de proposition exploitable. Réessaie en précisant le titre de la phase.' };
    return { mode, modele: model, texte, encadres };
  } catch (e) {
    console.error('[rediger]', e.message);
    return { erreur: `Albert indisponible (${e.status || 'réseau'}). Réessaie dans un instant.` };
  }
}
