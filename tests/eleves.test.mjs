// Élèves et carnets : anonymisation avant Albert, données de bilan, résumés.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { anonymiser, reinjecter, donneesBilan, normaliserEleve, nouvelObjectif, resumePeriode, parDomaine, etatBilan } from '../public/js/eleves.js';

const eleves = [
  normaliserEleve({ id: 'a', prenom: 'Léa', nom: 'Martin', ulis: true }),
  normaliserEleve({ id: 'b', prenom: 'Marie-Lou', ulis: true }),
  normaliserEleve({ id: 'c', prenom: 'Adam', dansClasse: true }),
];

test('anonymiser : tous les prénoms et noms, sans casse ni accent manquant, mots entiers seulement', () => {
  const t = anonymiser('LÉA lit avec Adam ; léa Martin aide Marie-Lou. Adamantin reste un mot.', eleves, eleves[0]);
  assert.equal(t, '[PRÉNOM] lit avec un camarade ; [PRÉNOM] [PRÉNOM] aide un camarade. Adamantin reste un mot.');
  assert.equal(anonymiser('Marie-Lou et Marie', eleves), 'un camarade et Marie');
  assert.equal(anonymiser('Rayan avec Léa', eleves, null, 'un élève'), 'Rayan avec un élève');
});

test('reinjecter : le prénom revient seulement dans le navigateur', () => {
  assert.equal(reinjecter('[PRÉNOM] progresse. [Prenom] lit seul.', eleves[0]), 'Léa progresse. Léa lit seul.');
});

test('données de bilan : aucun nom, niveaux et évolution de la période, profil jamais transmis', () => {
  const e = normaliserEleve({ ...eleves[0], profil: { besoins: 'secret médical' } });
  const o = { ...nouvelObjectif('Lecture'), libelle: 'Lire 10 mots outils', critere: '8 sur 10', suivi: { 1: { niveau: 2 }, 2: { niveau: 3, obs: 'Léa a lu avec Adam', transfert: true } } };
  e.carnet.objectifs.push(o);
  e.observations.push({ id: 'x', date: '2026-11-10', periode: 2, texte: 'Léa Martin demande de l’aide' }, { id: 'y', date: '2026-09-10', periode: 1, texte: 'ancienne' });
  e.carnet.bilans[2] = { notes: 'Léa est plus autonome' };
  const d = donneesBilan(e, 2, eleves);
  const json = JSON.stringify(d);
  for (const nom of ['Léa', 'Martin', 'Adam', 'secret']) assert.ok(!json.includes(nom), `${nom} ne doit pas partir`);
  assert.equal(d.objectifs[0].niveau, 'Réussi avec aide');
  assert.equal(d.objectifs[0].niveauPrecedent, 'En cours d’acquisition');
  assert.equal(d.objectifs[0].transfertClasse, true);
  assert.equal(d.objectifs[0].observation, '[PRÉNOM] a lu avec un camarade');
  assert.deepEqual(d.observations, ['[PRÉNOM] [PRÉNOM] demande de l’aide']);
  assert.equal(d.notes, '[PRÉNOM] est plus autonome');
  assert.equal(donneesBilan(e, 1, eleves).objectifs[0].niveauPrecedent, null);
});

test('résumés de période, regroupement par domaine, état du bilan', () => {
  const e = normaliserEleve({ id: 'z', prenom: 'Zoé' });
  e.carnet.objectifs = [
    { ...nouvelObjectif('Lecture'), libelle: 'a', suivi: { 1: { niveau: 4 } } },
    { ...nouvelObjectif('Maths'), libelle: 'b', suivi: { 1: { niveau: 2 } } },
    { ...nouvelObjectif('Lecture'), libelle: 'c' },
  ];
  assert.deepEqual(resumePeriode(e, 1), [1, 0, 1, 0, 1]);
  assert.deepEqual(parDomaine(e.carnet.objectifs).map((g) => [g.domaine, g.liste.length]), [['Lecture', 2], ['Maths', 1]]);
  assert.equal(etatBilan(e, 1), 'vide');
  e.carnet.bilans[1] = { notes: 'x' };
  assert.equal(etatBilan(e, 1), 'notes');
  e.carnet.bilans[1].texte = 'Bilan';
  assert.equal(etatBilan(e, 1), 'redige');
  e.carnet.bilans[1].valide = true;
  assert.equal(etatBilan(e, 1), 'valide');
});
