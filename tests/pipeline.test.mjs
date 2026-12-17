// Tests du relais : on simule l'API Albert avec un petit serveur local.
//   npm test
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';

let mock, port, dernierPrompt = '', reponseChat = null;

// Vecteurs factices mais cohérents : sac de mots haché sur 64 dimensions
const vec = (t) => {
  const v = new Array(64).fill(0);
  for (const w of t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').split(/\W+/)) {
    if (w.length < 3) continue;
    let h = 0; for (const c of w.slice(0, 5)) h = (h * 31 + c.charCodeAt(0)) % 64;
    v[h] += 1;
  }
  return v;
};

before(async () => {
  mock = createServer(async (req, res) => {
    let body = ''; for await (const c of req) body += c;
    const j = body ? JSON.parse(body) : {};
    res.setHeader('Content-Type', 'application/json');
    if (req.url.endsWith('/embeddings')) {
      return res.end(JSON.stringify({ data: j.input.map((t, index) => ({ index, embedding: vec(t) })) }));
    }
    if (req.url.endsWith('/chat/completions')) {
      dernierPrompt = j.messages.map((m) => m.content).join('\n');
      if (reponseChat === 'erreur') { res.statusCode = 503; return res.end('{"detail":"surcharge"}'); }
      const ids = [...dernierPrompt.matchAll(/^([A-Z]{2}-C[PE][12]?-[A-Z]+-\d{2}) \|/gm)].map((m) => m[1]);
      const contenu = reponseChat || JSON.stringify({
        competences: [
          { id: ids.find((i) => i.includes('-RP-01')) || ids[0], justification: 'Recherche d’une partie : structure parties-tout.' },
          { id: 'MA-CE2-RP-99', justification: 'identifiant inventé' },
        ],
        objectif_seance: 'Résoudre un problème de recherche d’une partie avec un schéma en barre',
        precision: 'parties-tout, recherche d’une partie',
      });
      return res.end(JSON.stringify({ model: j.model, choices: [{ message: { content: contenu } }] }));
    }
    if (req.url.endsWith('/models')) return res.end(JSON.stringify({ data: [{ id: 'mistral-small', type: 'text-generation', aliases: ['openweight-medium'] }] }));
    res.statusCode = 404; res.end('{}');
  });
  await new Promise((r) => mock.listen(0, r));
  port = mock.address().port;
  process.env.ALBERT_BASE_URL = `http://127.0.0.1:${port}/v1`;
});
after(() => mock.close());

test('sans clé : repli local, parties-tout en tête pour « ce qu’il reste »', async () => {
  delete process.env.ALBERT_API_KEY;
  const { suggerer } = await import('../server/suggest.js');
  const r = await suggerer({ titre: "Résoudre un problème où on cherche ce qu'il reste", matiere: 'Maths', niveau: 'CE2' });
  assert.equal(r.mode, 'local');
  assert.equal(r.suggestions[0].id, 'MA-CE2-RP-01');
});

test('avec Albert : choix contraint, identifiant inventé écarté, objectif renvoyé', async () => {
  process.env.ALBERT_API_KEY = 'test';
  reponseChat = null;
  const { suggerer } = await import('../server/suggest.js');
  const r = await suggerer({ titre: "Résoudre un problème où on cherche ce qu'il reste", matiere: 'Mathématiques', niveau: 'CE2' });
  assert.equal(r.mode, 'albert');
  assert.deepEqual(r.suggestions.map((s) => s.id), ['MA-CE2-RP-01']);
  assert.match(r.suggestions[0].libelle, /parties-tout/);
  assert.ok(r.avertissements.some((a) => a.includes('écartée')));
  assert.ok(r.objectif.startsWith('Résoudre'));
  assert.ok(dernierPrompt.includes('MA-CE2-RP-01 |'), 'le bon objectif fait partie des candidats envoyés');
  assert.ok(!dernierPrompt.includes('MA-CE1-'), 'seuls les objectifs du niveau demandé sont envoyés');
});

test('réponse non JSON entourée de texte : extraite quand même', async () => {
  process.env.ALBERT_API_KEY = 'test';
  reponseChat = 'Voici : ```json\n{"competences":[{"id":"FR-CE2-OG-02","justification":"accord"}],"objectif_seance":"Accorder le verbe avec son sujet","precision":null}\n```';
  const { suggerer } = await import('../server/suggest.js');
  const r = await suggerer({ titre: 'Accord sujet-verbe', matiere: 'Grammaire', niveau: 'CE2' });
  assert.equal(r.mode, 'albert');
  assert.equal(r.suggestions[0].id, 'FR-CE2-OG-02');
  assert.equal(r.precision, null);
});

test('Albert en erreur : repli local sans planter', async () => {
  process.env.ALBERT_API_KEY = 'test';
  reponseChat = 'erreur';
  const { suggerer } = await import('../server/suggest.js');
  const r = await suggerer({ titre: 'Les tables de multiplication par 7', matiere: 'Maths', niveau: 'CE2' });
  assert.equal(r.mode, 'local');
  assert.equal(r.suggestions[0].id, 'MA-CE2-CMF-02');
  assert.match(r.raison, /503/);
});

test('discipline hors référentiel : avertissement explicite', async () => {
  delete process.env.ALBERT_API_KEY;
  const { suggerer } = await import('../server/suggest.js');
  const r = await suggerer({ titre: 'Course longue', matiere: 'EPS', niveau: 'CE2' });
  assert.ok(r.avertissements[0].includes('EPS'));
});

test('titre vide refusé', async () => {
  const { suggerer } = await import('../server/suggest.js');
  const r = await suggerer({ titre: '  ' });
  assert.ok(r.erreur);
});

test('titre de maths saisi sur un créneau de français : les deux disciplines examinées', async () => {
  delete process.env.ALBERT_API_KEY;
  const { suggerer } = await import('../server/suggest.js');
  const r = await suggerer({ titre: 'Les tables de multiplication par 7', matiere: 'Français', niveau: 'CE2' });
  assert.equal(r.suggestions[0].id, 'MA-CE2-CMF-02');
  assert.ok(r.avertissements[0].includes('mathématiques'));
  const r2 = await suggerer({ titre: 'Lecture : les inférences', matiere: 'Français', niveau: 'CE2' });
  assert.equal(r2.avertissements.length, 0);
  assert.ok(r2.suggestions.every((s) => s.matiere === 'Français'));
});
