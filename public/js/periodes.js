// Périodes et semaines de l'année scolaire (dates réglables dans Réglages).
import { etat, PERIODES_DEFAUT } from './store.js';
import { parseISO, isoDate, ajouterJours, lundiDe } from './util.js';

export const periodes = () => (etat.reglages.periodes?.length ? etat.reglages.periodes : PERIODES_DEFAUT);

export const COULEURS_PERIODES = ['#fde68a', '#fdba8c', '#a5b4fc', '#99f6e4', '#f9a8d4'];

/** Semaines de classe : chaque lundi dont la semaine recoupe une période. */
export function semaines() {
  const ps = periodes();
  const out = [];
  ps.forEach((p, i) => {
    for (let l = lundiDe(p.debut); l <= p.fin; l = ajouterJours(l, 7)) {
      const ven = ajouterJours(l, 4);
      if (ven < p.debut) continue;
      out.push({ lundi: l, vendredi: ven, periode: i + 1 });
    }
  });
  return out.map((s, i) => ({ ...s, index: i + 1 }));
}

const court = (d) => parseISO(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }).replace('.', '');

/** Colonnes d'une programmation (périodes) ou d'une progression (semaines). */
export function colonnes(type) {
  if (type === 'semaines') {
    return semaines().map((s) => ({ id: `S${s.index}`, libelle: `S${s.index}`, sous: court(s.lundi), debut: s.lundi, fin: s.vendredi, periode: s.periode }));
  }
  return periodes().map((p, i) => ({ id: `P${i + 1}`, libelle: `Période ${i + 1}`, sous: `${court(p.debut)} → ${court(p.fin)}`, debut: p.debut, fin: p.fin, periode: i + 1 }));
}

export function periodeDe(date = isoDate()) {
  const i = periodes().findIndex((p) => date >= p.debut && date <= p.fin);
  return i >= 0 ? i + 1 : null;
}

export const estEnVacances = (date) => periodeDe(date) === null;

/** Période en cours, ou celle qui vient de se terminer pendant les vacances (utile pour les bilans). */
export function periodeProche(date = isoDate()) {
  const p = periodeDe(date);
  if (p) return p;
  const ps = periodes();
  let derniere = 1;
  ps.forEach((x, i) => { if (x.fin < date) derniere = i + 1; });
  return derniere;
}
