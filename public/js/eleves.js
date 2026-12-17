// Élèves, profils et carnets de suivi : modèle et fonctions pures (aucun accès au DOM ni au stockage).
// Une seule liste d'élèves pour toute l'application : élèves de la classe et élèves du dispositif ULIS
// (un élève peut être les deux). L'emploi du temps ULIS lit les élèves marqués `ulis`.
import { PERIODES_PRESENCES } from './presences.js';

const uid = () => Math.random().toString(36).slice(2, 9);

export const DISPOSITIFS = ['', 'PPRE', 'PAP', 'PAI', 'PPS'];

export const ADAPTATIONS = [
  'Consignes segmentées', 'Consignes oralisées', 'Pictogrammes', 'Supports agrandis et aérés', 'Police adaptée',
  'Synthèse vocale', 'Temps majoré', 'Quantité réduite', 'Matériel de manipulation', 'Sous-main / référents',
  'Dictée à l’adulte', 'Plan de travail visuel', 'Minuteur visuel', 'Place adaptée', 'Pauses programmées',
  'Casque anti-bruit', 'Tutorat par un pair', 'Exemple résolu fourni',
];

/** Échelle de suivi des objectifs du projet individuel (0 = non abordé pendant la période). */
export const NIVEAUX = [
  { n: 0, court: '—', libelle: 'Non abordé', couleur: '#eef0f5', texte: '#8b93b0' },
  { n: 1, court: 'D', libelle: 'Découverte', couleur: '#fde2e1', texte: '#a5281b' },
  { n: 2, court: 'EC', libelle: 'En cours d’acquisition', couleur: '#fdecc8', texte: '#8a5a0b' },
  { n: 3, court: 'AA', libelle: 'Réussi avec aide', couleur: '#d9f0e2', texte: '#1f7a50' },
  { n: 4, court: 'A', libelle: 'Réussi seul', couleur: '#9fd9b8', texte: '#0f5132' },
];

export const DOMAINES_SUIVI = [
  'Langage oral', 'Lecture et compréhension', 'Écriture', 'Étude de la langue', 'Nombres et calcul',
  'Résolution de problèmes', 'Grandeurs et mesures', 'Espace et géométrie', 'Autonomie et méthodes de travail',
  'Communication et relations aux autres', 'Attention et engagement dans la tâche', 'Motricité',
];

export function nouvelEleve(extra = {}) {
  return normaliserEleve({ id: uid(), prenom: 'Nouvel élève', ...extra });
}

/** Complète un élève (ancien format ULIS, import…) avec tous les champs attendus. */
export function normaliserEleve(x = {}) {
  const e = {
    id: x.id || uid(),
    prenom: x.prenom || '',
    nom: x.nom || '',
    niveau: x.niveau || '',
    dansClasse: Boolean(x.dansClasse),
    ulis: Boolean(x.ulis),
    classeId: x.classeId || '',
    tempsPartiel: Boolean(x.tempsPartiel),
    presences: Array.isArray(x.presences) ? x.presences : [],
    dispositif: x.dispositif || (x.ulis ? 'PPS' : ''),
    profil: {
      pointsAppui: '', difficultes: '', besoins: '', adaptations: [], aesh: '', aeshHeures: 0, echeance: '', partenaires: '',
      ...(x.profil || {}),
    },
    observations: Array.isArray(x.observations) ? x.observations : [],
    carnet: { objectifs: [], bilans: {}, ...(x.carnet || {}) },
  };
  if (x.exemple) e.exemple = true;
  if (x.tempsPartielParPeriode && typeof x.tempsPartielParPeriode === 'object') {
    e.tempsPartielParPeriode = Object.fromEntries(PERIODES_PRESENCES
      .filter((p) => typeof x.tempsPartielParPeriode[p] === 'boolean').map((p) => [p, x.tempsPartielParPeriode[p]]));
  }
  if (PERIODES_PRESENCES.includes(x.periodePresencesAffichee)) e.periodePresencesAffichee = x.periodePresencesAffichee;
  return e;
}

export const nomComplet = (e) => [e.prenom, e.nom].filter(Boolean).join(' ') || 'Sans nom';

export function nouvelObjectif(domaine = '') {
  return { id: uid(), domaine, libelle: '', critere: '', periodes: [], suivi: {} };
}

/** Niveau d'un objectif pour une période (0 si rien n'est noté). */
export const niveauObjectif = (o, p) => Number(o.suivi?.[p]?.niveau || 0);

/** Résumé d'une période : nombre d'objectifs par niveau. */
export function resumePeriode(eleve, p) {
  const compte = [0, 0, 0, 0, 0];
  for (const o of eleve.carnet?.objectifs || []) compte[niveauObjectif(o, p)]++;
  return compte;
}

/** Objectifs regroupés par domaine, dans l'ordre d'apparition. */
export function parDomaine(objectifs = []) {
  const m = new Map();
  for (const o of objectifs) {
    const d = o.domaine?.trim() || 'Sans domaine';
    if (!m.has(d)) m.set(d, []);
    m.get(d).push(o);
  }
  return [...m.entries()].map(([domaine, liste]) => ({ domaine, liste }));
}

export function etatBilan(eleve, p) {
  const b = eleve.carnet?.bilans?.[p];
  if (b?.valide) return 'valide';
  if (b?.texte?.trim()) return 'redige';
  if (b?.notes?.trim()) return 'notes';
  return 'vide';
}

// ───────────────────────── Anonymisation ─────────────────────────
// Avant tout envoi à Albert, les prénoms et noms de TOUS les élèves sont remplacés.
// L'élève concerné devient [PRÉNOM] ; le navigateur remet son prénom dans la réponse.

const echapper = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export function anonymiser(texte, eleves = [], cible = null, autre = 'un camarade') {
  let t = String(texte ?? '');
  const motifs = [];
  for (const e of eleves) {
    for (const mot of [e.prenom, e.nom]) {
      const m = String(mot || '').trim();
      if (m.length >= 2) motifs.push({ m, rempl: cible && e.id === cible.id ? '[PRÉNOM]' : autre });
    }
  }
  // les noms les plus longs d'abord (« Marie-Lou » avant « Marie »)
  motifs.sort((a, b) => b.m.length - a.m.length);
  for (const { m, rempl } of motifs) {
    t = t.replace(new RegExp(`(^|[^\\p{L}])(${echapper(m)})(?=$|[^\\p{L}])`, 'giu'), (_, avant) => `${avant}${rempl}`);
  }
  return t;
}

/** Remet le prénom de l'élève à la place de [PRÉNOM] dans un texte rédigé par Albert. */
export const reinjecter = (texte, eleve) => String(texte ?? '').replace(/\[\s*PR[ÉE]NOM\s*\]/gi, eleve?.prenom || 'l’élève');

/** Données envoyées à Albert pour un bilan de période : aucun nom, aucune date de naissance, aucun diagnostic. */
export function donneesBilan(eleve, p, tous = []) {
  const a = (t) => anonymiser(t, tous, eleve).trim();
  const per = (n) => (n >= 1 && n <= 5 ? n : null);
  return {
    periode: p,
    niveau: eleve.niveau || '',
    dispositif: eleve.ulis ? 'ULIS école' : eleve.dispositif || '',
    objectifs: (eleve.carnet?.objectifs || []).filter((o) => o.libelle?.trim()).map((o) => ({
      domaine: a(o.domaine || ''),
      objectif: a(o.libelle),
      critere: a(o.critere || ''),
      niveau: NIVEAUX[niveauObjectif(o, p)].libelle,
      niveauPrecedent: per(p - 1) ? NIVEAUX[niveauObjectif(o, p - 1)].libelle : null,
      transfertClasse: Boolean(o.suivi?.[p]?.transfert),
      observation: a(o.suivi?.[p]?.obs || ''),
    })),
    observations: (eleve.observations || []).filter((o) => o.periode === p && o.texte?.trim()).map((o) => a(o.texte)),
    notes: a(eleve.carnet?.bilans?.[p]?.notes || ''),
  };
}
