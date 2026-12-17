import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ulisInitial } from '../public/js/ulis.js';
import { bibliothequePictos, sourcePicto, enregistrerPicto, supprimerPicto, retablirPicto } from '../public/js/pictogrammes.js';
import { creerModele, pictogrammesCreneau, pictosSelectionnes, pictosChoisis, calendrierEleve } from '../public/js/ulis-modele.js';
import { donneesCloud } from '../public/js/donnees-cloud.js';

const image = 'data:image/png;base64,AAAA';
const autreImage = 'data:image/png;base64,BBBB';
const configuration = () => ({ ...ulisInitial(), classes: [{ id: 'cl', nom: 'CE1', sport: [{ jour: 'lundi', debut: '08:30', fin: '10:00', libelle: 'EPS' }] }],
  eleves: [{ id: 'e', prenom: 'Exemple', classeId: 'cl' }] });
const cr = (extra = {}) => ({ id: 'cr', periode: 1, jour: 'lundi', debut: '08:30', fin: '10:00', type: 'CR', coordo: true, eleves: ['e'], aesh: [], classeId: 'cl', ...extra });

test('anciennes sauvegardes : bibliothèque du modèle disponible sans migration', () => {
  const u = configuration();
  assert.equal(bibliothequePictos(u).length, 10);
  assert.equal(sourcePicto('sport', u), '/images/ulis/sport.png');
  assert.equal(u.pictogrammes, undefined);
  assert.deepEqual(pictosChoisis(cr(), u), [], 'aucun choix manuel sur un ancien créneau');
  assert.ok(pictosSelectionnes(cr(), u).includes('classe'), 'le défaut du calendrier élève est conservé');
  assert.deepEqual(pictosChoisis(cr({ pictos: ['classe', 'enseignant'] }), u), ['classe', 'enseignant'], 'un clic peut choisir la classe et la photo pour la vue adulte');
});

test('remplacer et renommer le sport : sélections explicites et EPS automatiques mises à jour', () => {
  const u = configuration();
  enregistrerPicto(u, { id: 'sport', nom: 'Éducation physique', src: image });
  assert.equal(bibliothequePictos(u).find((p) => p.id === 'sport').nom, 'Éducation physique');
  assert.ok(pictogrammesCreneau(cr({ pictos: ['sport'] }), u).includes(image));
  const calendrier = calendrierEleve(u, u.eleves[0], []);
  assert.ok(calendrier.find((r) => r.jour === 'lundi' && r.debut === 510).sources.includes(image));
  assert.ok(!calendrier.flatMap((r) => r.sources).includes('/images/ulis/sport.png'));
});

test('ajouter puis modifier un pictogramme : mêmes références dans les créneaux de toutes les périodes', () => {
  const u = configuration();
  enregistrerPicto(u, { id: 'perso-musique', nom: 'Musique', src: image });
  u.creneaux = [cr({ pictos: ['classe', 'perso-musique'] }), cr({ id: 'p2', periode: 2, pictos: ['perso-musique'] })];
  enregistrerPicto(u, { id: 'perso-musique', nom: 'Éducation musicale', src: autreImage });
  for (const c of u.creneaux) {
    assert.ok(pictosSelectionnes(c, u).includes('perso-musique'));
    assert.ok(pictogrammesCreneau(c, u).includes(autreImage));
    assert.ok(!pictogrammesCreneau(c, u).includes(image));
  }
});

test('supprimer un pictogramme personnel : références retirées sans modifier le contenu des créneaux', () => {
  const u = configuration();
  enregistrerPicto(u, { id: 'perso-musique', nom: 'Musique', src: image });
  u.creneaux = [cr({ pictos: ['perso-musique', 'classe'], objet: 'À conserver' }), cr({ id: 'ancien', periode: 2, picto: 'perso-musique' })];
  supprimerPicto(u, 'perso-musique');
  assert.ok(!bibliothequePictos(u).some((p) => p.id === 'perso-musique'));
  assert.deepEqual(u.creneaux[0].pictos, ['classe']);
  assert.equal(u.creneaux[0].objet, 'À conserver');
  assert.equal(u.creneaux[1].picto, '');
  assert.deepEqual(u.creneaux[1].pictos, []);
});

test('supprimer et rétablir un pictogramme du modèle : masquage des défauts et EPS automatiques', () => {
  const u = configuration();
  enregistrerPicto(u, { id: 'sport', nom: 'Mon sport', src: image });
  supprimerPicto(u, 'sport');
  assert.equal(sourcePicto('sport', u), '');
  assert.ok(!pictosSelectionnes(cr({ objet: 'EPS' }), u).includes('sport'));
  assert.ok(!calendrierEleve(u, u.eleves[0], []).flatMap((r) => r.sources).includes(image));
  assert.ok(bibliothequePictos(u, { inclureMasques: true }).find((p) => p.id === 'sport').masque);
  retablirPicto(u, 'sport');
  assert.equal(sourcePicto('sport', u), '/images/ulis/sport.png');
  assert.equal(bibliothequePictos(u).find((p) => p.id === 'sport').nom, 'Sport');
});

test('modèle et exports : pictogrammes choisis dans les vues adultes, photos automatiques réservées aux élèves', () => {
  const u = configuration();
  enregistrerPicto(u, { id: 'perso-musique', nom: 'Musique', src: image });
  for (const mode of ['coordo', 'aesh', 'ensemble', 'classe', 'eleve']) {
    const scene = creerModele(u, { mode, id: 'e' }, [cr({ pictos: ['perso-musique'] })]);
    assert.ok(scene.elements.some((e) => e.type === 'image' && e.src === image));
    assert.ok(scene.elements.filter((e) => e.type === 'image').every((e) => e.w > 0 && e.h > 0));
  }
  assert.equal(creerModele(u, { mode: 'coordo' }, [cr()]).elements.filter((e) => e.type === 'image').length, 0);
  assert.equal(creerModele(u, { mode: 'coordo' }, [cr({ pictos: ['perso-musique'], picto: 'aucun' })]).elements.filter((e) => e.type === 'image').length, 0);
});

test('bibliothèque et affectations incluses dans les données Drive, images distantes refusées', () => {
  const u = configuration();
  enregistrerPicto(u, { id: 'perso-musique', nom: 'Musique', src: image });
  u.creneaux = [cr({ pictos: ['perso-musique'] })];
  const carnet = { v: 4, reglages: {}, matieres: [], edt: { creneaux: [] }, journal: {}, sequences: [], programmations: [], planner108: { categories: [] }, ulis: u };
  const copie = donneesCloud(carnet);
  assert.ok(pictogrammesCreneau(copie.ulis.creneaux[0], copie.ulis).includes(image));
  for (const src of ['https://exemple.fr/image.png', 'javascript:alert(1)', 'data:image/svg+xml;base64,AAAA']) {
    assert.throws(() => enregistrerPicto(u, { id: 'perso-dangereux', nom: 'Test', src }));
  }
  assert.throws(() => enregistrerPicto(u, { id: '__proto__', nom: 'Test', src: image }));
  assert.throws(() => enregistrerPicto(u, { id: 'perso-vide', nom: ' ', src: image }));
  u.pictogrammes.classe = { nom: 42, src: 'https://exemple.fr/image.png' };
  assert.equal(sourcePicto('classe', u), '/images/ulis/classe.png');
});
