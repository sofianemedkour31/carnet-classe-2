// Construit public/data/referentiel.json à partir des sources du programme.
// Identifiant stable : <MATIERE>-<NIVEAU>-<CODE_SOUS_DOMAINE>-<n° à deux chiffres>
//   ex. MA-CE2-RP-01 = Maths, CE2, Résolution de problèmes, 1er objectif.
// Relancer : npm run referentiel

import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import maths from './source-maths.mjs';
import francais from './source-francais.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const out = resolve(here, '../public/data/referentiel.json');

const SOURCES = [
  { prefix: 'MA', matiere: 'Mathématiques', blocks: maths, bo: 'BO n°41 du 31/10/2024 — annexe 4' },
  { prefix: 'FR', matiere: 'Français', blocks: francais, bo: 'BO n°41 du 31/10/2024 — annexe 3' },
];

const items = [];
const seen = new Set();
for (const src of SOURCES) {
  for (const b of src.blocks) {
    b.items.forEach((it, i) => {
      const [libelle, indices = '', repere = ''] = Array.isArray(it) ? it : [it];
      const id = `${src.prefix}-${b.niveau}-${b.code}-${String(i + 1).padStart(2, '0')}`;
      if (seen.has(id)) throw new Error(`Identifiant en double : ${id}`);
      seen.add(id);
      items.push({
        id,
        matiere: src.matiere,
        niveau: b.niveau,
        domaine: b.domaine,
        sousDomaine: b.sousDomaine,
        libelle,
        ...(repere ? { repere } : {}),
        ...(indices ? { indices } : {}),
        ...(b.verif ? { aVerifier: true } : {}),
        source: src.bo,
      });
    });
  }
}

mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, JSON.stringify({ version: '2025-c2-v1', genere: new Date().toISOString().slice(0, 10), items }, null, 1));

const stats = {};
for (const it of items) stats[`${it.matiere} ${it.niveau}`] = (stats[`${it.matiere} ${it.niveau}`] || 0) + 1;
console.log(`${items.length} objectifs →`, out);
console.table(stats);
