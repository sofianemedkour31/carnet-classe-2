// Cache local du carnet. La synchronisation Drive est orchestrée par cloud.js.

import { ulisInitial } from './ulis.js';
import { normaliserEleve } from './eleves.js';
import { validerCarnet } from './donnees-cloud.js';

const CLE = 'carnet-classe-v1';
const ecouteurs = new Set();
const modifications = new Set();
let compte = null;
try { compte = localStorage.getItem('carnet-compte-actif') || null; } catch { /* mode privé */ }
const cleCourante = () => compte ? `${CLE}-google-${compte}` : CLE;
export const compteLocal = () => compte;
export function lireCarnetLocal(id = null) {
  try {
    const brut = localStorage.getItem(id ? `${CLE}-google-${id}` : CLE);
    return brut ? migrer(validerCarnet(JSON.parse(brut))) : null;
  } catch { return null; }
}

export const JOURS = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi'];

export const COULEURS = ['#4f6bed', '#e0864a', '#2fa37a', '#c2569b', '#d4a72c', '#3aa0c9', '#8a63d2', '#d0574f', '#6b8e3d', '#7a869a'];

const uid = () => Math.random().toString(36).slice(2, 9);
export { uid };

function etatInitial() {
  const m = (nom, couleur, extra = {}) => ({ id: uid(), nom, couleur, ...extra });
  const matieres = [
    m('Français', '#4f6bed'),
    m('Mathématiques', '#e0864a'),
    m('Questionner le monde', '#2fa37a'),
    m('EMC', '#c2569b'),
    m('Anglais', '#3aa0c9'),
    m('EPS', '#d0574f'),
    m('Arts', '#8a63d2'),
    m('Rituels', '#7a869a'),
    m('Récréation', '#b9c0cf', { pause: true }),
    m('Pause méridienne', '#b9c0cf', { pause: true }),
  ];
  const id = (nom) => matieres.find((x) => x.nom === nom).id;
  // Trame de départ d'une journée de CE2 sur 4 jours — à adapter dans « Emploi du temps »
  const trame = [
    ['08:30', '08:45', 'Rituels', 'Accueil, date, météo'],
    ['08:45', '09:45', 'Français', 'Lecture'],
    ['09:45', '10:15', 'Mathématiques', 'Calcul mental'],
    ['10:15', '10:30', 'Récréation', ''],
    ['10:30', '11:30', 'Mathématiques', ''],
    ['11:30', '12:00', 'Français', 'Dictée'],
    ['12:00', '13:30', 'Pause méridienne', ''],
    ['13:30', '14:30', 'Français', 'Étude de la langue'],
    ['14:30', '15:00', 'Récréation', ''],
    ['15:00', '16:30', 'Questionner le monde', ''],
  ];
  const creneaux = [];
  for (const jour of ['lundi', 'mardi', 'jeudi', 'vendredi']) {
    for (const [debut, fin, nom, intitule] of trame) {
      let matiere = nom, label = intitule;
      if (jour === 'mardi' && debut === '15:00') { matiere = 'EPS'; label = ''; }
      if (jour === 'jeudi' && debut === '15:00') { matiere = 'Anglais'; label = ''; }
      if (jour === 'vendredi' && debut === '15:00') { matiere = 'Arts'; label = ''; }
      if (jour === 'vendredi' && debut === '13:30') { matiere = 'EMC'; label = ''; }
      creneaux.push({ id: uid(), jour, debut, fin, matiereId: id(matiere), intitule: label });
    }
  }
  return migrer({
    v: 1,
    reglages: { annee: '2026-2027', niveau: 'CE2', classe: 'Ma classe', codeAcces: '', joursClasse: ['lundi', 'mardi', 'jeudi', 'vendredi'] },
    matieres,
    edt: { creneaux },
    journal: {},
    memos: [{ id: uid(), texte: 'Ceci est un mémo. Ajoutez ici vos rappels du moment.' }],
    planner: [],
  });
}

// Périodes 2026-2027, zone B (Lille) — modifiables dans Réglages
export const PERIODES_DEFAUT = [
  { debut: '2026-09-01', fin: '2026-10-16' },
  { debut: '2026-11-02', fin: '2026-12-18' },
  { debut: '2027-01-04', fin: '2027-02-19' },
  { debut: '2027-03-08', fin: '2027-04-16' },
  { debut: '2027-05-03', fin: '2027-07-02' },
];

// Obligations de service hors enseignement des professeurs des écoles : 36 + 48 + 18 + 6 = 108 h
export function categories108() {
  const concert = uid();
  return [
    { id: uid(), nom: 'A.P.C', couleur: '#7ccfa3', budget: 36 * 60 },
    { id: concert, nom: 'Concertations', couleur: '#8fcbe8', budget: 48 * 60 },
    { id: uid(), nom: 'Animations pédagogiques', couleur: '#f6c177', budget: 18 * 60 },
    { id: uid(), nom: "Conseils d'école", couleur: '#f4a7b9', budget: 6 * 60 },
    { id: uid(), nom: 'Réunions parents', couleur: '#9aa8f0', budget: 0, inclusDans: concert },
  ];
}

/** Fait évoluer un état ancien vers la version courante, sans rien perdre. */
export function migrer(e) {
  if (e.v === 1) {
    e.reglages.periodes ??= PERIODES_DEFAUT.map((p) => ({ ...p }));
    e.reglages.libellesJours ??= {};
    e.planner108 = {
      categories: categories108(),
      // les événements du planner v1 sont repris, sans catégorie
      evenements: (e.planner || []).map((p) => ({ id: p.id, categorieId: null, date: p.date, debut: '', duree: 0, titre: p.titre, description: '' })),
    };
    delete e.planner;
    e.sequences ??= [];
    e.programmations ??= [];
    e.v = 2;
  }
  if (e.v === 2) {
    e.ulis ??= ulisInitial();
    e.v = 3;
  }
  if (e.v === 3) {
    // une seule liste d'élèves pour toute l'application : les élèves de l'EDT ULIS y sont repris
    e.eleves = (e.eleves || e.ulis?.eleves || []).map((x) => normaliserEleve({ ...x, ulis: x.ulis ?? true }));
    if (e.ulis) delete e.ulis.eleves;
    e.v = 4;
  }
  e.eleves ??= [];
  return e;
}

function charger() {
  return lireCarnetLocal(compte) || etatInitial();
}

export let etat = charger();

function sauver() {
  try { localStorage.setItem(cleCourante(), JSON.stringify(etat)); return true; }
  catch (e) { console.warn('Sauvegarde locale impossible', e); return false; }
}

/** Modifie l'état. `rendu: false` pour les saisies au clavier (pas de re-rendu, on garde le focus). */
export function maj(fn, { rendu = true } = {}) {
  fn(etat);
  const persiste = sauver();
  modifications.forEach((f) => f({ persiste }));
  if (rendu) ecouteurs.forEach((f) => f(etat));
}

export const abonner = (f) => { ecouteurs.add(f); return () => ecouteurs.delete(f); };
export const abonnerModifications = (f) => { modifications.add(f); return () => modifications.delete(f); };

export function choisirCompte(id) {
  compte = id;
  try {
    if (id) localStorage.setItem('carnet-compte-actif', id);
    else localStorage.removeItem('carnet-compte-actif');
  } catch { /* le cloud peut fonctionner sans cache */ }
  etat = charger();
  ecouteurs.forEach((f) => f(etat));
}

export function remplacer(nouvel, { distant = false } = {}) {
  etat = migrer(validerCarnet(nouvel));
  const persiste = sauver();
  if (!distant) modifications.forEach((f) => f({ persiste }));
  ecouteurs.forEach((f) => f(etat));
}

export function reinitialiser() { remplacer(etatInitial()); }

// ─── Sélecteurs ───
export const matiere = (id) => etat.matieres.find((m) => m.id === id) || { nom: '—', couleur: '#b9c0cf' };

export function creneauxDuJour(jour) {
  return etat.edt.creneaux.filter((c) => c.jour === jour).sort((a, b) => a.debut.localeCompare(b.debut));
}

export function seance(date, creneauId) {
  return etat.journal[date]?.seances?.[creneauId];
}

/** Retourne (en la créant si besoin) la séance d'un créneau pour une date. À appeler dans maj(). */
export function seanceMutable(e, date, creneauId) {
  e.journal[date] ??= { seances: {} };
  e.journal[date].seances[creneauId] ??= { titre: '', details: '', competences: [], objectif: '', deroulement: '', materiel: '', bilan: '' };
  return e.journal[date].seances[creneauId];
}

// ─── Couverture du programme : ce qui a réellement été travaillé (cahier journal) ───
export function couverture() {
  const m = new Map();
  for (const [date, j] of Object.entries(etat.journal)) {
    for (const se of Object.values(j.seances || {})) {
      for (const id of se.competences || []) {
        const c = m.get(id) || { n: 0, dates: [] };
        c.n++; c.dates.push(date);
        m.set(id, c);
      }
    }
  }
  for (const c of m.values()) c.dates.sort();
  return m;
}

// ─── Élèves ───
export const eleve = (id) => etat.eleves.find((x) => x.id === id);
export const elevesUlis = (e = etat) => e.eleves.filter((x) => x.ulis);
/** Vue de l'emploi du temps ULIS avec ses élèves (lecture seule : les élèves vivent dans etat.eleves). */
export const ulisEtat = (e = etat) => ({ ...e.ulis, eleves: elevesUlis(e) });

export const niveauCreneau = (c) => c?.niveau || etat.reglages.niveau;

// ─── Séquences / fiches ───
export const nouvellePhase = (titre = 'Nouvelle phase', duree = 10) => ({ id: uid(), titre, duree, html: '' });
export const nouvelleSeance = (titre = 'Nouvelle séance') => ({
  id: uid(), titre, niveaux: [etat.reglages.niveau], competences: [], objectif: '', materiel: [],
  phases: [nouvellePhase('Phase 1 : Mise en route', 5), nouvellePhase('Phase 2 : Activité', 20), nouvellePhase('Phase 3 : Bilan', 5)],
});
export const trouverSequence = (id) => etat.sequences.find((s) => s.id === id);
