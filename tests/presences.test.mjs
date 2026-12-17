import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PERIODES_PRESENCES, estTempsPartiel, presencesDePeriode, definirTempsPartiel, modifierPresencePeriode,
  ajouterPresencePeriode, supprimerPresencePeriode, dupliquerPresencesPeriode } from '../public/js/presences.js';
import { normaliserEleve } from '../public/js/eleves.js';
import { ulisInitial, indisposEleve, conflits, elevesDisponibles } from '../public/js/ulis.js';
import { calendrierEleve } from '../public/js/ulis-modele.js';
import { donneesCloud } from '../public/js/donnees-cloud.js';

const presence = (extra = {}) => ({ id: 'presence1', jour: 'lundi', debut: '08:30', fin: '12:00', periodes: [], ...extra });
const eleve = (extra = {}) => normaliserEleve({ id: 'e', prenom: 'Exemple', ulis: true, classeId: 'cl', tempsPartiel: true, presences: [presence()], ...extra });
const horaires = (e, p) => presencesDePeriode(e, p).map(({ presence: pr }) => [pr.jour, pr.debut, pr.fin]);

test('ancien temps partiel annuel : lecture inchangée et modification limitée à P2', () => {
  const e = eleve();
  const avant = JSON.stringify(e);
  for (const p of PERIODES_PRESENCES) {
    assert.equal(estTempsPartiel(e, p), true);
    assert.deepEqual(horaires(e, p), [['lundi', '08:30', '12:00']]);
  }
  assert.equal(JSON.stringify(e), avant);
  modifierPresencePeriode(e, 0, 2, { fin: '15:00' });
  modifierPresencePeriode(e, 0, 2, { jour: 'jeudi' });
  assert.deepEqual(horaires(e, 2), [['jeudi', '08:30', '15:00']]);
  for (const p of [1, 3, 4, 5]) assert.deepEqual(horaires(e, p), [['lundi', '08:30', '12:00']]);
  assert.equal(e.presences.length, 2);
});

test('présences anciennes limitées à certaines périodes : les périodes vides restent vides', () => {
  const e = eleve({ presences: [presence({ periodes: [1, 3] })] });
  modifierPresencePeriode(e, 0, 3, { debut: '09:00' });
  assert.equal(presencesDePeriode(e, 2).length, 0);
  assert.equal(presencesDePeriode(e, 1)[0].presence.debut, '08:30');
  assert.equal(presencesDePeriode(e, 3)[0].presence.debut, '09:00');
});

test('temps complet et temps partiel indépendants ; réactiver une période retrouve ses heures', () => {
  const e = eleve({ tempsPartiel: false, presences: [] });
  definirTempsPartiel(e, 2, true, { jours: ['lundi', 'jeudi'], debut: '09:00', fin: '11:30' });
  assert.equal(estTempsPartiel(e, 2), true);
  for (const p of [1, 3, 4, 5]) assert.equal(estTempsPartiel(e, p), false);
  assert.equal(presencesDePeriode(e, 2).length, 2);
  modifierPresencePeriode(e, 0, 2, { fin: '15:00' });
  definirTempsPartiel(e, 2, false);
  assert.equal(estTempsPartiel(e, 2), false);
  definirTempsPartiel(e, 2, true);
  assert.equal(presencesDePeriode(e, 2).length, 2);
  assert.equal(presencesDePeriode(e, 2)[0].presence.fin, '15:00');
});

test('ajouter ou supprimer une plage ne touche ni les autres périodes ni le mode de scolarisation', () => {
  const e = eleve();
  ajouterPresencePeriode(e, 4, { jour: 'mardi', debut: '13:30', fin: '16:00' });
  assert.equal(presencesDePeriode(e, 4).length, 2);
  assert.equal(presencesDePeriode(e, 3).length, 1);
  supprimerPresencePeriode(e, 0, 1);
  assert.equal(presencesDePeriode(e, 1).length, 0);
  assert.equal(estTempsPartiel(e, 1), true);
  assert.equal(presencesDePeriode(e, 2).length, 1);
});

test('dupliquer vers plusieurs périodes remplace les destinations et préserve source et périodes non choisies', () => {
  const e = eleve({ presences: [presence(), presence({ id: 'ancien-p2', jour: 'mardi', debut: '14:00', fin: '15:00', periodes: [2] })] });
  dupliquerPresencesPeriode(e, 1, [2, 4, 2]);
  for (const p of PERIODES_PRESENCES) assert.deepEqual(horaires(e, p), [['lundi', '08:30', '12:00']]);
  const a = presencesDePeriode(e, 1)[0], b = presencesDePeriode(e, 2)[0], c = presencesDePeriode(e, 4)[0];
  assert.equal(new Set([a.presence.id, b.presence.id, c.presence.id]).size, 3);
  modifierPresencePeriode(e, b.index, 2, { fin: '15:00' });
  assert.equal(presencesDePeriode(e, 1)[0].presence.fin, '12:00');
  assert.equal(presencesDePeriode(e, 4)[0].presence.fin, '12:00');
  assert.equal(presencesDePeriode(e, 2)[0].presence.fin, '15:00');
});

test('duplication depuis une période isolée : jours, horaires et temps partiel copiés sans toucher aux autres élèves', () => {
  const a = eleve({ tempsPartiel: false, presences: [], tempsPartielParPeriode: { 2: true },
    periodePresencesAffichee: 2 });
  ajouterPresencePeriode(a, 2, { jour: 'vendredi', debut: '10:00', fin: '15:00' });
  const b = eleve({ id: 'autre' }), avant = JSON.stringify(b);
  dupliquerPresencesPeriode(a, 2, [3, 5]);
  for (const p of [2, 3, 5]) {
    assert.equal(estTempsPartiel(a, p), true);
    assert.deepEqual(horaires(a, p), [['vendredi', '10:00', '15:00']]);
  }
  assert.equal(estTempsPartiel(a, 1), false);
  assert.equal(estTempsPartiel(a, 4), false);
  assert.equal(JSON.stringify(b), avant);
});

test('copier le temps complet ou une période sans présence conserve exactement le mode choisi', () => {
  const e = eleve({ tempsPartielParPeriode: { 1: false } });
  dupliquerPresencesPeriode(e, 1, [2]);
  assert.equal(estTempsPartiel(e, 2), false);
  assert.equal(presencesDePeriode(e, 2).length, 0);
  assert.equal(estTempsPartiel(e, 3), true);
  assert.equal(presencesDePeriode(e, 3).length, 1);
  const vide = eleve({ presences: [] });
  dupliquerPresencesPeriode(vide, 1, [4]);
  assert.equal(estTempsPartiel(vide, 4), true);
  assert.equal(presencesDePeriode(vide, 4).length, 0, 'aucune matinée inventée lors de la copie');
});

test('duplication et modifications invalides sont refusées avant toute mutation', () => {
  const e = eleve(), avant = JSON.stringify(e);
  for (const cibles of [[], [2, 1], [2, 6], [0], ['2']]) {
    assert.throws(() => dupliquerPresencesPeriode(e, 1, cibles));
    assert.equal(JSON.stringify(e), avant);
  }
  assert.throws(() => modifierPresencePeriode(e, 0, 2, { periodes: [3] }));
  assert.equal(JSON.stringify(e), avant);
});

test('les absences, conflits, disponibilités et calendriers respectent la scolarisation de chaque période', () => {
  const u = ulisInitial();
  u.classes = [{ id: 'cl', nom: 'CE2', sport: [] }];
  const e = eleve();
  u.eleves = [e];
  modifierPresencePeriode(e, 0, 2, { fin: '15:00' });
  definirTempsPartiel(e, 3, false);
  u.creneaux = [1, 2, 3].map((periode) => ({ id: `ru${periode}`, periode, jour: 'lundi', debut: '14:00', fin: '15:00', type: 'RU', coordo: true, aesh: [], eleves: ['e'] }));
  assert.ok(conflits(u, 1).get('ru1').some((m) => m.message.includes('absent')));
  assert.ok(!conflits(u, 2).get('ru2').some((m) => m.message.includes('absent')));
  assert.equal(indisposEleve(u, e, 3).filter((i) => i.motif === 'absent').length, 0);
  const plage = { jour: 'lundi', debut: '14:00', fin: '15:00', type: 'RU' };
  assert.equal(elevesDisponibles(u, { ...plage, p: 1, sauf: 'ru1' })[0].dispo, false);
  assert.equal(elevesDisponibles(u, { ...plage, p: 2, sauf: 'ru2' })[0].dispo, true);
  const a14h = (p) => calendrierEleve({ ...u, periode: p }, e, []).find((r) => r.jour === 'lundi' && r.debut <= 840 && r.fin > 840);
  assert.equal(a14h(1).etat, 'absent');
  assert.equal(a14h(2).etat, 'classe');
  assert.equal(a14h(3).etat, 'classe');
});

test('normalisation et sauvegarde Drive conservent les horaires, les modes et la période affichée', () => {
  const e = eleve({ tempsPartielParPeriode: { 1: true, 2: false }, periodePresencesAffichee: 2 });
  dupliquerPresencesPeriode(e, 1, [3]);
  const normalise = normaliserEleve(JSON.parse(JSON.stringify(e)));
  assert.deepEqual(normalise.tempsPartielParPeriode, e.tempsPartielParPeriode);
  assert.equal(normalise.periodePresencesAffichee, 2);
  const carnet = { v: 4, reglages: {}, matieres: [], edt: { creneaux: [] }, journal: {}, sequences: [], programmations: [], planner108: { categories: [] }, ulis: ulisInitial(), eleves: [normalise] };
  const copie = donneesCloud(carnet).eleves[0];
  assert.equal(estTempsPartiel(copie, 2), false);
  assert.equal(estTempsPartiel(copie, 3), true);
  assert.deepEqual(horaires(copie, 3), horaires(copie, 1));
});
