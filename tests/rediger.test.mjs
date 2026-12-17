// Rédaction d'une phase : Albert simulé, contrôle du nettoyage de la réponse.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';

let mock, reponse, dernier = '';
before(async () => {
  mock = createServer(async (req, res) => {
    let b = ''; for await (const c of req) b += c;
    dernier = JSON.parse(b).messages.map((m) => m.content).join('\n');
    res.setHeader('Content-Type', 'application/json');
    if (reponse === 'erreur') { res.statusCode = 429; return res.end('{}'); }
    res.end(JSON.stringify({ model: 'mistral-small', choices: [{ message: { content: reponse } }] }));
  });
  await new Promise((r) => mock.listen(0, r));
  process.env.ALBERT_BASE_URL = `http://127.0.0.1:${mock.address().port}/v1`;
});
after(() => mock.close());

const corps = { titreSeance: 'Acrostiche', niveau: 'CE2', matiere: 'Français', objectifs: ['Produire des écrits courts'], phase: { titre: 'Phase 1 : Mise en route', duree: 5, texte: '' } };

test('sans clé : message clair, pas de plantage', async () => {
  delete process.env.ALBERT_API_KEY;
  const { rediger } = await import('../server/rediger.js');
  const r = await rediger(corps);
  assert.match(r.erreur, /ALBERT_API_KEY/);
});

test('proposition : texte et encadrés valides conservés, balises et types inconnus retirés', async () => {
  process.env.ALBERT_API_KEY = 'test';
  reponse = JSON.stringify({
    texte: "L'enseignant présente l'acrostiche <script>alert(1)</script>au tableau.",
    encadres: [
      { type: 'professeur', contenu: '« Écris un mot verticalement. »' },
      { type: 'pub', contenu: 'à ignorer' },
      { type: 'differenciation', contenu: 'Plus simple → un mot par lettre' },
    ],
  });
  const { rediger } = await import('../server/rediger.js');
  const r = await rediger(corps);
  assert.equal(r.mode, 'proposer');
  assert.ok(!r.texte.includes('<script>'));
  assert.deepEqual(r.encadres.map((e) => e.type), ['professeur', 'differenciation']);
  assert.ok(dernier.includes('Produire des écrits courts'), 'les objectifs du programme sont transmis');
  assert.ok(dernier.includes('5 min'));
});

test('amélioration : le texte du professeur est transmis', async () => {
  process.env.ALBERT_API_KEY = 'test';
  reponse = JSON.stringify({ texte: 'Version clarifiée.', encadres: [] });
  const { rediger } = await import('../server/rediger.js');
  const r = await rediger({ ...corps, phase: { ...corps.phase, texte: 'Je montre un exemple au tableau.' }, consigne: 'ajoute une aide pour un élève dys' });
  assert.equal(r.mode, 'ameliorer');
  assert.ok(dernier.includes('Je montre un exemple au tableau.'));
  assert.ok(dernier.includes('élève dys'));
});

test('Albert en erreur (quota) : message lisible', async () => {
  process.env.ALBERT_API_KEY = 'test';
  reponse = 'erreur';
  const { rediger } = await import('../server/rediger.js');
  const r = await rediger(corps);
  assert.match(r.erreur, /429/);
});
