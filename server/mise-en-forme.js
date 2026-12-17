// Mise en forme institutionnelle par Albert :
//  - « cointervention » : texte de co-intervention du coordonnateur ULIS, à conserver au cahier journal
//    et à transmettre à l'enseignant·e de la classe de référence ;
//  - « bilan » : brouillon de bilan périodique du projet individuel d'un élève.
// Le navigateur anonymise avant l'envoi (aucun prénom : l'élève concerné est noté [PRÉNOM]).
// Le modèle renvoie du JSON ; on ne garde que du texte brut, sans balises.

import { config, chatJSON } from './albert.js';

const nettoyer = (s, max) => String(s ?? '').replace(/\r/g, '').replace(/<[^>]*>/g, '').replace(/[ \t]+\n/g, '\n').trim().slice(0, max);
const liste = (v, n = 12, max = 200) => (Array.isArray(v) ? v : []).map((x) => nettoyer(x, max)).filter(Boolean).slice(0, n);

const COMMUN = `Tu es conseiller pédagogique ASH (adaptation scolaire et scolarisation des élèves handicapés) dans le premier degré en France.
Règles absolues :
- Tu n'utilises QUE les informations fournies. Tu n'inventes ni fait, ni progrès, ni difficulté, ni outil, ni chiffre.
- Registre institutionnel, sobre et bienveillant, phrases complètes. Pas de jargon inutile, pas de formule creuse (« il est important de… »).
- Aucun diagnostic, aucun terme médical, aucune supposition sur la santé ou la famille.
- Aucun nom propre d'élève. Si tu dois désigner l'élève concerné, écris exactement [PRÉNOM].
- Pas de markdown (ni #, ni **, ni tableaux). Texte brut ; paragraphes séparés par une ligne vide ; une rubrique peut commencer par un intitulé court suivi de « : ».`;

const SYSTEME_COINT = `${COMMUN}
Tâche : à partir des notes du coordonnateur ULIS, rédige le texte d'une co-intervention en classe de référence, destiné à l'enseignant·e de la classe et conservé au cahier journal.
Le texte s'appuie sur la conception universelle des apprentissages (CUA) : l'objectif de la séance reste le même pour tous ; le coordonnateur en augmente l'accessibilité en levant les obstacles anticipés, selon trois principes : moyens multiples de représentation (le « quoi »), d'action et d'expression (le « comment »), d'engagement (le « pourquoi »).
Structure attendue (omets une rubrique si rien n'est fourni pour elle) :
Objet de la co-intervention : (discipline, domaine, séance, objectif visé, en une ou deux phrases)
Obstacles anticipés :
Aménagements proposés (CUA) : (une phrase par principe renseigné, en disant à quel obstacle chaque aménagement répond)
Outils et supports préparés en amont :
Organisation de la co-intervention : (modalité, rôle de chacun)
Points à échanger :
Longueur : 900 à 1 600 caractères. Tu t'adresses à un collègue : ton collégial, jamais prescriptif ni condescendant.
Réponds UNIQUEMENT avec un objet JSON : {"texte":"…"}`;

const SYSTEME_BILAN = `${COMMUN}
Tâche : rédige le brouillon du bilan de période du projet individuel d'un élève scolarisé avec un dispositif ULIS école (ou un plan d'accompagnement), à partir du suivi des objectifs, des observations et des notes du coordonnateur.
Principes :
- Commence par les progrès et les points d'appui, puis ce qui reste en cours, puis les perspectives pour la période suivante.
- Appuie chaque constat sur un objectif fourni et son niveau (« Réussi seul », « Réussi avec aide »…) ; signale l'évolution par rapport à la période précédente quand elle est fournie, et le transfert en classe de référence quand il est indiqué.
- « Réussi avec aide » signifie que l'étayage reste nécessaire : les perspectives peuvent viser le désétayage progressif.
- Les perspectives reprennent les objectifs « En cours » ou « Découverte » ; n'ajoute pas d'objectif nouveau.
- Écris au présent, à la troisième personne, en désignant l'élève par [PRÉNOM].
Longueur : 700 à 1 400 caractères, en 2 à 4 paragraphes, sans intitulés.
Réponds UNIQUEMENT avec un objet JSON : {"texte":"…"}`;

function demandeCointervention(d) {
  const lev = d.leviers || {};
  const leviers = [
    ['Représentation', liste(lev.representation)],
    ['Action et expression', liste(lev.action)],
    ['Engagement', liste(lev.engagement)],
  ].filter(([, l]) => l.length).map(([t, l]) => `- ${t} : ${l.join(' ; ')}`).join('\n');
  return [
    `Niveau de la classe : ${nettoyer(d.niveau, 20) || 'non précisé'} · Durée : ${Number(d.duree) || 'non précisée'} min`,
    `Discipline : ${nettoyer(d.discipline, 60) || 'non précisée'} · Domaine travaillé : ${nettoyer(d.domaine, 120) || 'non précisé'}`,
    d.titre ? `Séance de la classe : ${nettoyer(d.titre, 200)}` : '',
    liste(d.competences, 4, 300).length ? `Compétences du programme visées :\n${liste(d.competences, 4, 300).map((c) => `- ${c}`).join('\n')}` : '',
    d.objectif ? `Objectif visé : ${nettoyer(d.objectif, 300)}` : '',
    d.modalite ? `Modalité de co-intervention : ${nettoyer(d.modalite, 120)}` : '',
    `Nombre d'élèves du dispositif concernés : ${Number(d.nbEleves) || 0}`,
    d.obstacles ? `Obstacles anticipés (notes du coordonnateur) :\n${nettoyer(d.obstacles, 1200)}` : '',
    leviers ? `Leviers CUA retenus :\n${leviers}` : '',
    d.outils ? `Outils et supports proposés en amont :\n${nettoyer(d.outils, 1200)}` : '',
    d.reflexions ? `Réflexions à partager avec l'enseignant·e :\n${nettoyer(d.reflexions, 1200)}` : '',
    d.texte ? `Texte déjà écrit par le coordonnateur (garde son intention, améliore la forme) :\n${nettoyer(d.texte, 2500)}` : '',
  ].filter(Boolean).join('\n\n');
}

function demandeBilan(d) {
  const objectifs = (Array.isArray(d.objectifs) ? d.objectifs : []).slice(0, 20).map((o) => [
    `- [${nettoyer(o.domaine, 80) || 'Sans domaine'}] ${nettoyer(o.objectif, 250)}`,
    o.critere ? `  critère de réussite : ${nettoyer(o.critere, 200)}` : '',
    `  niveau cette période : ${nettoyer(o.niveau, 40)}${o.niveauPrecedent ? ` (période précédente : ${nettoyer(o.niveauPrecedent, 40)})` : ''}${o.transfertClasse ? ' · réinvesti en classe de référence' : ''}`,
    o.observation ? `  observation : ${nettoyer(o.observation, 400)}` : '',
  ].filter(Boolean).join('\n')).join('\n');
  return [
    `Période ${Number(d.periode) || ''} · Niveau de référence : ${nettoyer(d.niveau, 20) || 'non précisé'} · ${nettoyer(d.dispositif, 40)}`,
    objectifs ? `Objectifs du projet individuel :\n${objectifs}` : 'Aucun objectif renseigné.',
    liste(d.observations, 15, 400).length ? `Observations datées de la période :\n${liste(d.observations, 15, 400).map((o) => `- ${o}`).join('\n')}` : '',
    d.notes ? `Notes du coordonnateur :\n${nettoyer(d.notes, 2000)}` : '',
  ].filter(Boolean).join('\n\n');
}

export async function mettreEnForme(corps = {}) {
  const genre = corps.genre;
  const d = corps.donnees || {};
  if (!['cointervention', 'bilan'].includes(genre)) return { erreur: 'Type de texte inconnu.' };
  const vide = genre === 'bilan'
    ? !(d.objectifs?.length || d.observations?.length || nettoyer(d.notes, 10))
    : !(nettoyer(d.objectif, 10) || nettoyer(d.obstacles, 10) || nettoyer(d.outils, 10) || nettoyer(d.texte, 10) || Object.values(d.leviers || {}).some((l) => l?.length));
  if (vide) return { erreur: genre === 'bilan' ? 'Renseigne au moins un objectif suivi ou quelques notes avant de demander un brouillon.' : 'Renseigne au moins l’objectif, les obstacles ou les aménagements avant la mise en forme.' };
  if (!config.key) return { erreur: 'Albert n’est pas configuré sur le serveur (ALBERT_API_KEY) : la mise en forme est indisponible, tes notes restent enregistrées.' };

  const systeme = genre === 'bilan' ? SYSTEME_BILAN : SYSTEME_COINT;
  const demande = genre === 'bilan' ? demandeBilan(d) : demandeCointervention(d);
  try {
    const { data, model } = await chatJSON([{ role: 'system', content: systeme }, { role: 'user', content: demande }], { maxTokens: 1600, temperature: 0.3 });
    const texte = nettoyer(data?.texte, 2400).replace(/\*\*|^#+\s*/gm, '');
    if (!texte) return { erreur: 'Albert n’a pas renvoyé de texte exploitable. Réessaie.' };
    return { genre, modele: model, texte };
  } catch (e) {
    console.error('[mise-en-forme]', e.message);
    return { erreur: `Albert indisponible (${e.status || 'réseau'}). Réessaie dans un instant.` };
  }
}

export const _test = { demandeCointervention, demandeBilan };
