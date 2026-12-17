// Moteur de contraintes de l'emploi du temps ULIS.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { exemple, conflits, disponibilites, indisposEleve, totauxEleve, totalIntervenant, couloirs, ulisInitial, elevesDisponibles, classesDisponibles } from '../public/js/ulis.js';

const trouver = (u, prenom) => u.eleves.find((e) => e.prenom === prenom);
const messages = (u) => [...conflits(u).entries()].flatMap(([id, l]) => l.map((x) => ({ id, ...x })));

test('exemple : les deux conflits volontaires sont détectés, rien d’autre de bloquant', () => {
  const u = exemple();
  const bl = messages(u).filter((m) => m.niveau === 'bloquant').map((m) => m.message);
  assert.ok(bl.some((m) => m.startsWith('Adam a EPS de CE2 A')), 'RU pendant l’EPS de la classe');
  assert.ok(bl.some((m) => m.startsWith('Noah est absent·e')), 'temps partiel absent l’après-midi');
  assert.equal(bl.length, 3); // Adam (EPS), Noah (absent), Noah (EPS de sa classe le jeudi 14h)
});

test('l’EPS de la classe ne bloque que le RU, pas l’inclusion ni l’AESH', () => {
  const u = exemple();
  const adam = trouver(u, 'Adam');
  const cr = { id: 'x', periode: 1, jour: 'mardi', debut: '09:00', fin: '10:00', type: 'CR', eleves: [adam.id], classeId: adam.classeId, coordo: false, aesh: [] };
  u.creneaux.push(cr);
  const l = conflits(u).get('x');
  assert.ok(!l.some((m) => m.message.includes('EPS')));
});

test('un élève en RU et en CR en même temps : bloquant ; AESH superposée : accepté', () => {
  const u = exemple();
  const rayan = trouver(u, 'Rayan');
  u.creneaux.push({ id: 'y', periode: 1, jour: 'lundi', debut: '09:30', fin: '10:30', type: 'CR', eleves: [rayan.id], classeId: rayan.classeId, coordo: false, aesh: [] });
  assert.ok(conflits(u).get('y').some((m) => m.message.includes('aussi en RU')));
  u.creneaux.pop();
  u.creneaux.push({ id: 'z', periode: 1, jour: 'lundi', debut: '09:00', fin: '10:00', type: 'AESH', eleves: [rayan.id], classeId: rayan.classeId, coordo: false, aesh: [] });
  assert.ok(!conflits(u).get('z').some((m) => m.message.includes('aussi en')));
});

test('intervenant à deux endroits : bloquant des deux côtés', () => {
  const u = exemple();
  const inès = trouver(u, 'Inès');
  u.creneaux.push({ id: 'w', periode: 1, jour: 'lundi', debut: '09:30', fin: '10:00', type: 'CR', eleves: [inès.id], classeId: inès.classeId, coordo: true, aesh: [] });
  assert.ok(conflits(u).get('w').some((m) => m.message.includes('Coordonnateur ULIS est déjà')));
});

test('changement de site trop rapide : attention', () => {
  const u = exemple();
  const adam = trouver(u, 'Adam');
  // le coordonnateur finit un RU à 10:00 (site principal) et commence à 10:05 dans la classe de l'annexe
  u.creneaux.push({ id: 's', periode: 1, jour: 'mardi', debut: '10:05', fin: '10:30', type: 'CR', eleves: [adam.id], classeId: adam.classeId, coordo: true, aesh: [] });
  assert.ok(conflits(u).get('s').some((m) => m.niveau === 'attention' && m.message.includes('change de site')));
});

test('temps partiel : indisponible hors des présences', () => {
  const u = exemple();
  const noah = trouver(u, 'Noah');
  const ind = indisposEleve(u, noah).filter((x) => x.motif === 'absent' && x.jour === 'lundi');
  assert.deepEqual(ind.map((x) => [x.debut, x.fin]), [['08:20', '08:30'], ['12:00', '16:30']]);
});

test('disponibilités communes : pauses, EPS, absences, intervenant occupé', () => {
  const u = exemple();
  const noah = trouver(u, 'Noah'), adam = trouver(u, 'Adam');
  const d = disponibilites(u, { jour: 'mardi', eleves: [noah.id, adam.id], intervenantsIds: ['coordo'], type: 'RU' });
  // EPS CE2 mardi 9-10, coordo en RU 9-10 ; trame PowerPoint : récréation 10h-10h15, repas dès 11h30.
  assert.deepEqual(d.libres.map((x) => [x.debut, x.fin]), [[510, 540], [615, 690]]);
  assert.ok(d.bloques.some((b) => b.raison.includes('EPS')));
});

test('totaux par élève et par intervenant', () => {
  const u = exemple();
  const rayan = trouver(u, 'Rayan');
  assert.deepEqual(totauxEleve(u, rayan.id), { RU: 120, CR: 60, AESH: 60 });
  assert.equal(totalIntervenant(u, 'coordo'), 6 * 60);
});

test('couloirs : créneaux qui se chevauchent côte à côte', () => {
  const { place, largeur } = couloirs([
    { id: 'a', debut: '09:00', fin: '10:00' }, { id: 'b', debut: '09:00', fin: '10:00' }, { id: 'c', debut: '10:30', fin: '11:00' },
  ]);
  assert.deepEqual([place.get('a'), place.get('b'), place.get('c')], [0, 1, 0]);
  assert.deepEqual([largeur.get('a'), largeur.get('c')], [2, 1]);
});

test('état vide valide', () => {
  const u = ulisInitial();
  assert.equal(conflits(u).size, 0);
  assert.equal(disponibilites(u, { jour: 'lundi' }).libres.length, 4);
});

test('élèves disponibles pour un RU : EPS, absence et autre prise en charge écartées, avec la raison', () => {
  const u = exemple();
  const d = elevesDisponibles(u, { jour: 'mardi', debut: '09:00', fin: '10:00', type: 'RU' });
  const etat = Object.fromEntries(d.map((x) => [x.eleve.prenom, x]));
  assert.equal(etat.Adam.dispo, false);
  assert.ok(etat.Adam.raisons.some((r) => r.motif === 'sport'));
  assert.ok(etat.Inès.raisons.some((r) => r.motif === 'occupe'), 'Inès est déjà en RU mardi 9h');
  assert.equal(etat.Rayan.dispo, true);
  assert.ok(etat.Noah.raisons.some((r) => r.motif === 'sport'), 'Noah est aussi en CE2 A');
  assert.equal(elevesDisponibles(u, { jour: 'lundi', debut: '09:00', fin: '10:00', type: 'RU' }).find((x) => x.eleve.prenom === 'Noah').dispo, true, 'présent le matin ; l’AESH ne bloque pas');
  const apresMidi = elevesDisponibles(u, { jour: 'lundi', debut: '14:00', fin: '15:00', type: 'RU' });
  assert.equal(apresMidi.find((x) => x.eleve.prenom === 'Noah').raisons[0].motif, 'absent');
  // en ignorant le créneau qu'on modifie, Inès redevient disponible
  const ru = u.creneaux.find((c) => c.jour === 'mardi' && c.type === 'RU');
  assert.equal(elevesDisponibles(u, { jour: 'mardi', debut: '09:00', fin: '10:00', sauf: ru.id }).find((x) => x.eleve.prenom === 'Inès').dispo, true);
});

test('classes disponibles pour une co-intervention : EPS et CR déjà prévue signalées, élèves présents proposés', () => {
  const u = exemple();
  const mardi = classesDisponibles(u, { jour: 'mardi', debut: '09:00', fin: '10:00' });
  const ce2 = mardi.find((x) => x.classe.nom === 'CE2 A');
  assert.equal(ce2.dispo, false);
  assert.equal(ce2.raisons[0].motif, 'sport');
  assert.equal(mardi.find((x) => x.classe.nom === 'CE1 B').dispo, true);
  const lundi = classesDisponibles(u, { jour: 'lundi', debut: '14:30', fin: '15:30' });
  const ce1 = lundi.find((x) => x.classe.nom === 'CE1 B');
  assert.ok(ce1.raisons.some((r) => r.motif === 'occupe'), 'co-intervention déjà prévue en CE1 B lundi 14h');
  assert.ok(ce1.raisons.some((r) => r.motif === 'sport'), 'EPS du CE1 B à 15h');
  const ce2ap = lundi.find((x) => x.classe.nom === 'CE2 A');
  assert.equal(ce2ap.eleves.length, 2);
  assert.deepEqual(ce2ap.presents.map((id) => u.eleves.find((e) => e.id === id).prenom), ['Adam'], 'Noah est absent l’après-midi');
});
