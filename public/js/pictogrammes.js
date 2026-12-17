// Bibliothèque partagée par toutes les périodes et incluse dans le carnet Drive.
export const PICTOGRAMMES_ULIS = [
  ['regroupement', 'Regroupement ULIS'], ['classe', 'Classe de référence'],
  ['orthophonie', 'Orthophonie'], ['sport', 'Sport'], ['accompagnement', 'Accompagnement'],
  ['velo', 'Vélo'], ['motricite', 'Motricité'], ['piscine', 'Piscine'],
  ['sante', 'Prise en charge extérieure · santé'], ['enseignant', 'Photo du coordonnateur'],
].map(([id, nom]) => ({ id, nom, src: `/images/ulis/${id}.png` }));

export const imageSure = (src) => /^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(src || '') || PICTOGRAMMES_ULIS.some((p) => p.src === src);
const idPersonnel = (id) => typeof id === 'string' && /^perso-[a-zA-Z0-9_-]+$/.test(id);

export function bibliothequePictos(u, { inclureMasques = false } = {}) {
  const reglages = u?.pictogrammes || {};
  const defauts = PICTOGRAMMES_ULIS.map((p) => {
    const r = Object.hasOwn(reglages, p.id) ? reglages[p.id] : null;
    return { ...p, nom: typeof r?.nom === 'string' && r.nom.trim() ? r.nom.trim() : p.nom, src: imageSure(r?.src) ? r.src : p.src, masque: r?.masque === true, modele: true };
  });
  const personnels = Object.entries(reglages).filter(([id, p]) => idPersonnel(id) && p && imageSure(p.src) && typeof p.nom === 'string' && p.nom.trim())
    .map(([id, p]) => ({ id, nom: p.nom, src: p.src, masque: p.masque === true, modele: false }));
  return [...defauts, ...personnels].filter((p) => inclureMasques || !p.masque);
}

export const sourcePicto = (id, u) => bibliothequePictos(u).find((p) => p.id === id)?.src || '';

export function enregistrerPicto(u, { id, nom, src }) {
  const connu = bibliothequePictos(u, { inclureMasques: true }).some((p) => p.id === id);
  if ((!connu && !idPersonnel(id)) || typeof nom !== 'string' || !nom.trim() || nom.trim().length > 80 || !imageSure(src)) {
    throw new Error('Choisis un nom de 1 à 80 caractères et une image valide.');
  }
  u.pictogrammes ??= {};
  u.pictogrammes[id] = { nom: nom.trim(), src };
}

export function supprimerPicto(u, id) {
  if (!bibliothequePictos(u).some((p) => p.id === id)) return;
  u.pictogrammes ??= {};
  if (PICTOGRAMMES_ULIS.some((p) => p.id === id)) u.pictogrammes[id] = { ...u.pictogrammes[id], masque: true };
  else delete u.pictogrammes[id];
  for (const c of u.creneaux || []) {
    if (Array.isArray(c.pictos)) c.pictos = c.pictos.filter((p) => p !== id);
    if (c.picto === id) { c.picto = ''; c.pictos ??= []; }
  }
}

export function retablirPicto(u, id) {
  if (PICTOGRAMMES_ULIS.some((p) => p.id === id) && u.pictogrammes) delete u.pictogrammes[id];
}
