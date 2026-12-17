// Modèle de données : migration v1 → v2, périodes et semaines.
import { test } from 'node:test';
import assert from 'node:assert/strict';

globalThis.localStorage = { getItem: () => null, setItem() {} };
const store = await import('../public/js/store.js');
const { semaines, colonnes, periodeDe } = await import('../public/js/periodes.js');

test('état neuf : version 4, 108 h réparties 36 / 48 / 18 / 6', () => {
  const { planner108 } = store.etat;
  assert.equal(store.etat.v, 4);
  assert.deepEqual(store.etat.eleves, []);
  assert.ok(store.etat.ulis.jours.length);
  const budgets = planner108.categories.filter((c) => !c.inclusDans).reduce((s, c) => s + c.budget, 0);
  assert.equal(budgets, 108 * 60);
  assert.ok(planner108.categories.find((c) => c.nom === 'Réunions parents').inclusDans);
});

test('migration v1 → v4 : rien n’est perdu', () => {
  const v1 = {
    v: 1, reglages: { annee: '2026-2027', niveau: 'CE1', classe: 'A', codeAcces: '', joursClasse: ['lundi'] },
    matieres: [], edt: { creneaux: [{ id: 'c1', jour: 'lundi', debut: '08:30', fin: '09:00', matiereId: 'm' }] },
    journal: { '2026-10-01': { seances: { c1: { titre: 'Lecture', competences: ['FR-CE1-CT-01'] } } } },
    memos: [{ id: 'x', texte: 'mémo' }], planner: [{ id: 'p1', date: '2026-10-20', titre: 'Réunion' }],
  };
  const v2 = store.migrer(JSON.parse(JSON.stringify(v1)));
  assert.equal(v2.v, 4);
  assert.deepEqual(v2.ulis.creneaux, []);
  assert.deepEqual(v2.eleves, []);
  assert.ok(!('eleves' in v2.ulis));
  assert.equal(v2.planner108.evenements[0].titre, 'Réunion');
  assert.equal(v2.planner108.evenements[0].categorieId, null);
  assert.ok(!('planner' in v2));
  assert.deepEqual(v2.journal, v1.journal);
  assert.deepEqual(v2.edt, v1.edt);
  assert.equal(v2.memos[0].texte, 'mémo');
  assert.deepEqual(v2.sequences, []);
  assert.equal(v2.reglages.periodes.length, 5);
});

test('2026-2027 zone B : 36 semaines, vacances détectées', () => {
  assert.equal(semaines().length, 36);
  assert.equal(colonnes('periodes').length, 5);
  assert.equal(periodeDe('2026-09-15'), 1);
  assert.equal(periodeDe('2026-10-23'), null); // Toussaint
  assert.equal(periodeDe('2027-05-10'), 5);
});

test('couverture : compte les compétences du cahier journal', () => {
  store.maj((s) => { s.journal['2026-11-03'] = { seances: { a: { competences: ['MA-CE2-RP-01'] } } }; s.journal['2026-11-05'] = { seances: { b: { competences: ['MA-CE2-RP-01', 'MA-CE2-NE-01'] } } }; }, { rendu: false });
  const c = store.couverture();
  assert.equal(c.get('MA-CE2-RP-01').n, 2);
  assert.deepEqual(c.get('MA-CE2-RP-01').dates, ['2026-11-03', '2026-11-05']);
});

test('migration v3 → v4 : les élèves de l’EDT ULIS rejoignent la liste commune, créneaux intacts', () => {
  const v3 = JSON.parse(JSON.stringify(store.etat));
  v3.v = 3;
  delete v3.eleves;
  v3.ulis.eleves = [{ id: 'e1', prenom: 'Inès', classeId: 'c1', tempsPartiel: true, presences: [{ id: 'p', jour: 'lundi', debut: '08:30', fin: '12:00', periodes: [] }] }];
  v3.ulis.creneaux = [{ id: 'k', periode: 1, jour: 'lundi', debut: '09:00', fin: '10:00', type: 'RU', eleves: ['e1'], coordo: true, aesh: [], classeId: null }];
  const v4 = store.migrer(v3);
  assert.equal(v4.v, 4);
  assert.ok(!('eleves' in v4.ulis));
  const e = v4.eleves[0];
  assert.equal(e.prenom, 'Inès');
  assert.equal(e.ulis, true);
  assert.equal(e.dispositif, 'PPS');
  assert.equal(e.presences.length, 1);
  assert.deepEqual(e.carnet, { objectifs: [], bilans: {} });
  const u = store.ulisEtat(v4);
  assert.equal(u.eleves[0].id, 'e1');
  assert.equal(u.creneaux[0].eleves[0], 'e1');
});
