// Mise en forme institutionnelle (co-intervention, bilan) : Albert simulé.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';

let mock, reponse, dernier = '';
before(async () => {
  mock = createServer(async (req, res) => {
    let b = ''; for await (const c of req) b += c;
    dernier = JSON.parse(b).messages.map((m) => m.content).join('\n');
    res.setHeader('Content-Type', 'application/json');
    if (reponse === 'erreur') { res.statusCode = 503; return res.end('{}'); }
    res.end(JSON.stringify({ model: 'mistral-small', choices: [{ message: { content: reponse } }] }));
  });
  await new Promise((r) => mock.listen(0, r));
  process.env.ALBERT_BASE_URL = `http://127.0.0.1:${mock.address().port}/v1`;
});
after(() => mock.close());

const cr = {
  niveau: 'CE1', duree: 45, discipline: 'Mathématiques', domaine: 'Résolution de problèmes', titre: 'Problèmes de partage',
  objectif: 'Résoudre un problème de partage équitable', modalite: 'Enseignement en ateliers', nbEleves: 2,
  obstacles: 'Lecture de l’énoncé', leviers: { representation: ['Consigne oralisée'], action: ['Matériel de manipulation'], engagement: [] },
  outils: 'Jetons et schéma en barre préparés', reflexions: '', texte: '',
};

test('sans clé ou sans contenu : messages clairs', async () => {
  delete process.env.ALBERT_API_KEY;
  const { mettreEnForme } = await import('../server/mise-en-forme.js');
  assert.match((await mettreEnForme({ genre: 'cointervention', donnees: cr })).erreur, /ALBERT_API_KEY/);
  assert.match((await mettreEnForme({ genre: 'cointervention', donnees: { niveau: 'CE1' } })).erreur, /au moins/);
  assert.match((await mettreEnForme({ genre: 'bilan', donnees: { objectifs: [] } })).erreur, /au moins/);
  assert.match((await mettreEnForme({ genre: 'autre', donnees: cr })).erreur, /inconnu/);
});

test('co-intervention : les rubriques et les leviers CUA sont transmis, balises et markdown retirés', async () => {
  process.env.ALBERT_API_KEY = 'test';
  reponse = JSON.stringify({ texte: '**Objet de la co-intervention :** <b>partage</b> équitable.\n\n# Obstacles anticipés : lecture.' });
  const { mettreEnForme } = await import('../server/mise-en-forme.js');
  const r = await mettreEnForme({ genre: 'cointervention', donnees: cr });
  assert.equal(r.texte, 'Objet de la co-intervention : partage équitable.\n\nObstacles anticipés : lecture.');
  for (const x of ['Lecture de l’énoncé', 'Représentation : Consigne oralisée', 'Action et expression : Matériel de manipulation', 'Enseignement en ateliers', 'CUA']) assert.ok(dernier.includes(x), x);
  assert.ok(!dernier.includes('Engagement :'), 'un principe vide n’est pas envoyé');
});

test('bilan : objectifs, niveaux et évolution transmis ; [PRÉNOM] imposé', async () => {
  process.env.ALBERT_API_KEY = 'test';
  reponse = JSON.stringify({ texte: '[PRÉNOM] lit désormais dix mots outils.' });
  const { mettreEnForme } = await import('../server/mise-en-forme.js');
  const r = await mettreEnForme({ genre: 'bilan', donnees: { periode: 2, niveau: 'CE1', dispositif: 'ULIS école', objectifs: [{ domaine: 'Lecture', objectif: 'Lire 10 mots outils', niveau: 'Réussi seul', niveauPrecedent: 'En cours d’acquisition', transfertClasse: true, observation: '' }], observations: [], notes: '' } });
  assert.equal(r.texte, '[PRÉNOM] lit désormais dix mots outils.');
  assert.ok(dernier.includes('Réussi seul (période précédente : En cours d’acquisition) · réinvesti en classe de référence'));
  assert.ok(dernier.includes('[PRÉNOM]'));
});

test('Albert indisponible : message lisible', async () => {
  process.env.ALBERT_API_KEY = 'test';
  reponse = 'erreur';
  const { mettreEnForme } = await import('../server/mise-en-forme.js');
  assert.match((await mettreEnForme({ genre: 'cointervention', donnees: cr })).erreur, /503/);
});
