import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PERIODES_EPS, sportsDePeriode, modifierSportPeriode, ajouterSportPeriode, supprimerSportPeriode } from '../public/js/eps.js';
import { ulisInitial, indisposEleve, conflits, elevesDisponibles, classesDisponibles } from '../public/js/ulis.js';
import { calendrierEleve, sourcePicto } from '../public/js/ulis-modele.js';
import { donneesCloud } from '../public/js/donnees-cloud.js';

const sport = (extra = {}) => ({ id: 's1', jour: 'lundi', debut: '09:00', fin: '10:00', libelle: 'EPS', periodes: [], ...extra });
const horaires = (cl, p) => sportsDePeriode(cl, p).map(({ sport: s }) => [s.jour, s.debut, s.fin, s.libelle]);

test('ancien créneau annuel : modifier P2 conserve les horaires des quatre autres périodes', () => {
  const cl = { sport: [sport({ details: { materiel: ['ballons'] } })] };
  assert.ok(PERIODES_EPS.every((p) => sportsDePeriode(cl, p).length === 1));
  modifierSportPeriode(cl, 0, 2, { jour: 'jeudi' });
  modifierSportPeriode(cl, 0, 2, { debut: '14:00' });
  modifierSportPeriode(cl, 0, 2, { fin: '15:30', libelle: 'Piscine' });
  assert.deepEqual(horaires(cl, 2), [['jeudi', '14:00', '15:30', 'Piscine']]);
  for (const p of [1, 3, 4, 5]) assert.deepEqual(horaires(cl, p), [['lundi', '09:00', '10:00', 'EPS']]);
  assert.equal(cl.sport.length, 2, 'les saisies suivantes modifient le même créneau de P2');
  assert.notEqual(cl.sport[0].id, cl.sport[1].id);
  cl.sport[0].details.materiel.push('frites');
  assert.deepEqual(cl.sport[1].details.materiel, ['ballons'], 'les copies sont indépendantes');
});

test('ancien créneau limité à P2 et P4 : modifier P4 ne déplace ni P2 ni les périodes vides', () => {
  const cl = { sport: [sport({ periodes: [2, 4] })] };
  modifierSportPeriode(cl, 0, 4, { debut: '10:15', fin: '11:15' });
  assert.deepEqual(horaires(cl, 2), [['lundi', '09:00', '10:00', 'EPS']]);
  assert.deepEqual(horaires(cl, 4), [['lundi', '10:15', '11:15', 'EPS']]);
  for (const p of [1, 3, 5]) assert.deepEqual(horaires(cl, p), []);
});

test('chaque période peut être modifiée à son tour sans écraser celles déjà réglées', () => {
  const cl = { sport: [sport()] };
  for (const p of PERIODES_EPS) {
    const { index } = sportsDePeriode(cl, p)[0];
    modifierSportPeriode(cl, index, p, { debut: `${String(p + 7).padStart(2, '0')}:00`, fin: `${String(p + 8).padStart(2, '0')}:00` });
  }
  for (const p of PERIODES_EPS) assert.equal(sportsDePeriode(cl, p)[0].sport.debut, `${String(p + 7).padStart(2, '0')}:00`);
  assert.equal(cl.sport.length, 5);
});

test('ajouter et supprimer ne concerne que la période et la classe choisies', () => {
  const a = { sport: [sport()] }, b = { sport: [sport()] };
  ajouterSportPeriode(a, 3, 'mardi');
  assert.equal(sportsDePeriode(a, 3).length, 2);
  assert.equal(sportsDePeriode(a, 2).length, 1);
  supprimerSportPeriode(a, 0, 1);
  assert.deepEqual(horaires(a, 1), []);
  assert.equal(sportsDePeriode(a, 2).length, 1);
  const ajoute = sportsDePeriode(a, 3).find(({ sport: s }) => s.jour === 'mardi');
  supprimerSportPeriode(a, ajoute.index, 3);
  assert.deepEqual(horaires(a, 3), [['lundi', '09:00', '10:00', 'EPS']]);
  assert.deepEqual(b.sport, [sport()]);
});

test('lecture sans périodes explicites : aucune mutation ni migration destructive', () => {
  const cl = { sport: [sport()] };
  delete cl.sport[0].periodes;
  const avant = JSON.stringify(cl);
  for (const p of PERIODES_EPS) assert.equal(sportsDePeriode(cl, p).length, 1);
  assert.equal(JSON.stringify(cl), avant);
  assert.deepEqual(sportsDePeriode({}, 1), []);
  assert.throws(() => modifierSportPeriode(cl, 0, 9, { debut: '10:00' }));
  assert.throws(() => modifierSportPeriode(cl, 0, 1, { periodes: [2] }));
  assert.equal(JSON.stringify(cl), avant, 'une erreur ne laisse pas de modification partielle');
});

test('conflits, disponibilités et pictogrammes suivent les horaires de la bonne période', () => {
  const u = ulisInitial();
  const cl = { id: 'cl', nom: 'CE2', sport: [sport()] };
  u.classes = [cl];
  u.eleves = [{ id: 'e', prenom: 'Exemple', classeId: 'cl' }];
  u.creneaux = [1, 2].map((periode) => ({ id: `ru${periode}`, periode, jour: 'lundi', debut: '09:00', fin: '10:00', type: 'RU', coordo: true, aesh: [], eleves: ['e'] }));
  modifierSportPeriode(cl, 0, 2, { debut: '10:15', fin: '11:15' });
  assert.equal(indisposEleve(u, u.eleves[0], 1)[0].debut, '09:00');
  assert.equal(indisposEleve(u, u.eleves[0], 2)[0].debut, '10:15');
  assert.ok(conflits(u, 1).get('ru1').some((m) => m.niveau === 'bloquant' && m.message.includes('EPS')));
  assert.ok(!conflits(u, 2).get('ru2').some((m) => m.message.includes('EPS')));
  const plage = { jour: 'lundi', debut: '09:00', fin: '10:00', type: 'RU' };
  assert.ok(elevesDisponibles(u, { ...plage, p: 1, sauf: 'ru1' })[0].raisons.some((r) => r.motif === 'sport'));
  assert.equal(elevesDisponibles(u, { ...plage, p: 2, sauf: 'ru2' })[0].dispo, true);
  assert.equal(classesDisponibles(u, { ...plage, p: 1 })[0].dispo, false);
  assert.equal(classesDisponibles(u, { ...plage, p: 2 })[0].dispo, true);
  const a9h = (p) => calendrierEleve({ ...u, periode: p }, u.eleves[0], []).find((r) => r.jour === 'lundi' && r.debut <= 540 && r.fin > 540);
  assert.ok(a9h(1).sources.includes(sourcePicto('sport')));
  assert.ok(!a9h(2).sources.includes(sourcePicto('sport')));
});

test('sauvegarde Drive : horaires indépendants et sélection de chaque classe conservés', () => {
  const cl = { sport: [sport()], periodeEpsAffichee: 2 };
  modifierSportPeriode(cl, 0, 2, { jour: 'vendredi' });
  const carnet = { v: 4, reglages: {}, matieres: [], edt: { creneaux: [] }, journal: {}, sequences: [], programmations: [], planner108: { categories: [] }, ulis: { classes: [cl] } };
  const sauvegarde = donneesCloud(carnet).ulis.classes[0];
  assert.equal(sauvegarde.periodeEpsAffichee, 2);
  assert.equal(sportsDePeriode(sauvegarde, 1)[0].sport.jour, 'lundi');
  assert.equal(sportsDePeriode(sauvegarde, 2)[0].sport.jour, 'vendredi');
});
