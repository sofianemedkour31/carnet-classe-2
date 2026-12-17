// Jeu de titres réels → objectif attendu en tête du classement local (sans Albert).
// Sert de garde-fou : si on modifie le référentiel ou les indices, on voit tout de suite ce qui se dégrade.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { classer, choisirPool } from '../public/js/matcher.js';

const REF = JSON.parse(readFileSync(new URL('../public/data/referentiel.json', import.meta.url)));

const CAS = [
  ['Mathématiques', 'CE2', "Résoudre un problème où on cherche ce qu'il reste", 'MA-CE2-RP-01'],
  ['Mathématiques', 'CE2', 'Problème : on cherche ce qu’il reste', 'MA-CE2-RP-01'],
  ['Mathématiques', 'CE2', 'Anna avait 43 cerises, elle en mange 18', 'MA-CE2-RP-01'],
  ['Mathématiques', 'CE2', 'Léo a 188 billes, Lucie en a 75 de plus', 'MA-CE2-RP-01'],
  ['Mathématiques', 'CE2', 'Une trottinette coûte 4 fois plus cher', 'MA-CE2-RP-05'],
  ['Mathématiques', 'CE2', 'Ajouter 9 ou 19 à un nombre', 'MA-CE2-CMP-01'],
  ['Mathématiques', 'CE2', 'Les tables de multiplication par 7', 'MA-CE2-CMF-02'],
  ['Mathématiques', 'CE2', "Calculer le périmètre d'un rectangle", 'MA-CE2-LO-10'],
  ['Mathématiques', 'CE2', 'Fractions sur la bande unité', 'MA-CE2-FR-02'],
  ['Mathématiques', 'CE1', 'Partager équitablement des billes', 'MA-CE1-RP-04'],
  ['Mathématiques', 'CE1', "Lire l'heure : les quarts d'heure", 'MA-CE1-TE-01'],
  ['Mathématiques', 'CP', 'Anna avait 43 cerises, elle en mange 18', 'MA-CP-RP-01'],
  ['Français', 'CE2', 'Accord sujet-verbe', 'FR-CE2-OG-02'],
  ['Français', 'CE2', 'Le passé composé des verbes en -er', 'FR-CE2-OG-03'],
  ['Français', 'CE2', "Écrire la suite d'un conte", 'FR-CE2-PE-03'],
  ['Français', 'CE2', 'Les mots invariables', 'FR-CE2-OL-01'],
  ['Français', 'CP', 'Le son [ou]', 'FR-CP-IM-01'],
];

for (const [matiere, niveau, titre, attendu] of CAS) {
  test(`${niveau} · ${titre} → ${attendu}`, () => {
    const { pool } = choisirPool(REF.items, { niveau, matiere, requete: titre });
    const [premier] = classer(pool, `${titre} ${matiere}`, 3);
    assert.equal(premier?.item.id, attendu);
  });
}

test('identifiants uniques et bien formés', () => {
  const ids = REF.items.map((i) => i.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const id of ids) assert.match(id, /^(MA|FR)-(CP|CE1|CE2)-[A-Z]{2,3}-\d{2}$/);
});
