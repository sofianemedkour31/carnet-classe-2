// Serveur local sans dépendance : sert /public et route /api/* vers les mêmes fonctions que sur Vercel.
//   npm run dev   →  http://localhost:5173
// Les variables de .env.local (ou .env) sont chargées automatiquement.

import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { existsSync, readFileSync } from 'node:fs';
import { extname, join, normalize, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const racine = join(dirname(fileURLToPath(import.meta.url)), '..');
const PUBLIC = join(racine, 'public');
const PORT = Number(process.env.PORT || 5173);

for (const f of ['.env.local', '.env']) {
  const p = join(racine, f);
  if (!existsSync(p)) continue;
  for (const ligne of readFileSync(p, 'utf8').split('\n')) {
    const m = ligne.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json' };

// Adaptateur minimal req/res façon Vercel
function vercelRes(res) {
  res.status = (c) => { res.statusCode = c; return res; };
  res.json = (o) => { res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.end(JSON.stringify(o)); return res; };
  return res;
}

createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  try {
    if (url.pathname.startsWith('/api/')) {
      const nom = url.pathname.slice(5).replace(/[^a-z0-9-]/gi, '');
      const fichier = join(racine, 'api', `${nom}.js`);
      if (!existsSync(fichier)) { res.statusCode = 404; return res.end('{}'); }
      const mod = await import(pathToFileURL(fichier).href);
      return await mod.default(req, vercelRes(res));
    }
    let chemin = normalize(join(PUBLIC, decodeURIComponent(url.pathname)));
    if (!chemin.startsWith(PUBLIC)) { res.statusCode = 403; return res.end(); }
    if (!existsSync(chemin) || (await stat(chemin)).isDirectory()) chemin = join(PUBLIC, 'index.html');
    res.setHeader('Content-Type', TYPES[extname(chemin)] || 'application/octet-stream');
    res.setHeader('Cache-Control', 'no-store');
    res.end(await readFile(chemin));
  } catch (e) {
    console.error(e);
    res.statusCode = 500;
    res.end('Erreur serveur');
  }
}).listen(PORT, () => {
  console.log(`Carnet de classe → http://localhost:${PORT}`);
  console.log(process.env.ALBERT_API_KEY ? '  Albert : clé détectée' : '  Albert : pas de clé (mode mots-clés). Renseigne ALBERT_API_KEY dans .env.local');
});
