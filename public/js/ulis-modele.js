// Une composition commune à l'aperçu et aux deux exports. Dimensions et hauteurs
// relevées dans le PowerPoint « Emploi du temps ULIS 2026-2027 — Période 2 ».
import { JOURS_ULIS, STYLES_ULIS, TRAME_ULIS, min, hhmm, couloirs, styleCreneau, indisposEleve, paletteUlis } from './ulis.js';
import { sourcePicto, imageSure } from './pictogrammes.js';
export { PICTOGRAMMES_ULIS, sourcePicto, imageSure } from './pictogrammes.js';

export const pictoParDefaut = (c) => {
  const activite = `${c.activite || ''} ${c.objet || ''}`.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  if (c.type === 'SOIN' || /sante|orthophon|psychomot|professionnel de soin/.test(activite)) return 'sante';
  if (/piscine|natation/.test(activite)) return 'piscine';
  if (/\beps\b|\bsport\b/.test(activite)) return 'sport';
  return c.type === 'RU' ? 'regroupement' : c.type === 'AESH' ? 'accompagnement' : 'classe';
};
export function pictosSelectionnes(c, u) {
  if (c.picto === 'aucun') return [];
  const ids = Array.isArray(c.pictos) ? c.pictos : c.image ? [] : [c.picto || pictoParDefaut(c)];
  return [...new Set([...ids, ...(c.coordo && !c.sansPhoto ? ['enseignant'] : [])])].filter((id) => sourcePicto(id, u));
}

const imagePicto = (id, u) => id === 'enseignant' && imageSure(u.coordo.image) ? u.coordo.image : sourcePicto(id, u);

export function pictosChoisis(c, u) {
  if (c.picto === 'aucun') return [];
  const ids = Array.isArray(c.pictos) ? c.pictos : c.picto ? [c.picto] : [];
  return [...new Set(ids)].filter((id) => sourcePicto(id, u));
}

// Les vues adultes affichent les pictogrammes choisis explicitement, sans ajouter les photos automatiques des élèves.
export function pictogrammesChoisis(c, u) {
  if (c.picto === 'aucun') return [];
  return [...new Set([...pictosChoisis(c, u).map((id) => imagePicto(id, u)), ...(imageSure(c.image) ? [c.image] : [])])];
}

export function pictogrammesCreneau(c, u) {
  if (c.picto === 'aucun') return [];
  const classes = c.type === 'CR' || c.type === 'AESH' ? u.classes.filter((cl) => c.classeId ? c.classeId === cl.id
    : u.eleves.some((e) => (c.eleves || []).includes(e.id) && e.classeId === cl.id)) : [];
  const photosAesh = u.aesh.filter((a) => (c.aesh || []).includes(a.id)).map((a) => a.image).filter(imageSure);
  const ids = pictosSelectionnes(c, u).filter((id) => !(id === 'accompagnement' && photosAesh.length));
  return [...new Set([...ids.map((id) => imagePicto(id, u)),
    ...classes.map((cl) => cl.imageEnseignant).filter(imageSure), ...photosAesh,
    ...(imageSure(c.image) ? [c.image] : [])])];
}

/** Contenu des vues adultes : aucune liste d'élèves ni objet de séance. */
export function libelleCreneau(u, mode, c) {
  const classes = c.classeId ? u.classes.filter((cl) => cl.id === c.classeId)
    : c.type === 'RU' ? [] : u.classes.filter((cl) => u.eleves.some((e) => (c.eleves || []).includes(e.id) && e.classeId === cl.id));
  const cibles = classes.flatMap((cl) => [cl.nom, cl.enseignant]).filter(Boolean);
  if (!cibles.length && c.type === 'RU') {
    cibles.push('Dispositif ULIS');
    if (mode !== 'ensemble' && c.coordo) cibles.push(u.coordo.nom);
  }
  if (mode === 'ensemble') {
    if (c.coordo) cibles.push(`Coordo : ${u.coordo.nom || 'Coordonnateur·rice'}`);
    for (const id of new Set(c.aesh || [])) {
      const aesh = u.aesh.find((a) => a.id === id);
      cibles.push(aesh?.nom ? `AESH : ${aesh.nom}` : 'AESH');
    }
  }
  const style = styleCreneau(c);
  return [...(mode === 'aesh' ? [] : [['coordo', 'ensemble'].includes(mode) ? style.court : style.libelle]), ...cibles].filter(Boolean).join('\n');
}

/** Complète la journée d'un élève sans modifier le planning enregistré.
 * L'AESH se combine à l'activité en cours ; les soins et les absences ne
 * deviennent jamais des temps en classe. Les EPS viennent de la classe réelle.
 */
export function calendrierEleve(u, eleve, creneaux) {
  if (!eleve) return [];
  const indispos = indisposEleve(u, eleve, u.periode);
  const classe = u.classes.find((cl) => cl.id === eleve.classeId);
  const palette = paletteUlis(u, 'eleve');
  const trame = u.trame || TRAME_ULIS;
  const communs = [...(u.pauses || []), ...trame.filter((r) => r.libelle === 'Accueil')];
  const lignes = lignesModele(u, creneaux);
  const sortie = [];
  for (const jour of JOURS_ULIS.filter((j) => u.jours.includes(j))) {
    const crs = creneaux.filter((c) => c.jour === jour && (c.eleves || []).includes(eleve.id) && c.periode === u.periode && min(c.fin) > min(c.debut));
    const indis = indispos.filter((i) => i.jour === jour);
    const debut = lignes[0]?.debut ?? min(u.journee.debut), fin = lignes.at(-1)?.fin ?? min(u.journee.fin);
    const bornes = [...new Set([debut, fin, ...lignes.flatMap((r) => [r.debut, r.fin]), ...crs.flatMap((c) => [min(c.debut), min(c.fin)]),
      ...indis.flatMap((i) => [min(i.debut), min(i.fin)])])].filter((m) => m >= debut && m <= fin).sort((a, b) => a - b);
    let precedent;
    for (let i = 0; i < bornes.length - 1; i++) {
      const a = bornes[i], b = bornes[i + 1];
      const actifs = crs.filter((c) => min(c.debut) < b && min(c.fin) > a);
      const soin = actifs.find((c) => c.type === 'SOIN');
      const absent = indis.some((r) => r.motif === 'absent' && min(r.debut) < b && min(r.fin) > a);
      const sport = indis.find((r) => r.motif === 'sport' && min(r.debut) < b && min(r.fin) > a);
      const commun = communs.some((r) => min(r.debut) < b && min(r.fin) > a);
      const principal = soin || actifs.find((c) => c.type === 'RU') || actifs.find((c) => c.type === 'CR' && c.coordo) || actifs.find((c) => c.type !== 'AESH') || actifs[0];
      const aesh = actifs.some((c) => c.type === 'AESH' || c.aesh?.length);
      let fond, sources = [], etat;
      if (soin) { fond = styleCreneau(soin, u, 'eleve').couleur; sources = pictogrammesCreneau(soin, u); etat = 'soin'; }
      else if (absent) { fond = palette.ABSENCE; etat = 'absent'; }
      else if (principal) {
        const c = principal.type === 'RU' && aesh ? { ...principal, aesh: ['presence'] } : principal;
        fond = principal.type === 'CR' && !principal.coordo && aesh ? palette.AESH : styleCreneau(c, u, 'eleve').couleur;
        sources = actifs.flatMap((c) => pictogrammesCreneau({ ...c, classeId: c.classeId || eleve.classeId }, u));
        if (principal.type === 'AESH' && classe) sources.unshift(sourcePicto('classe', u));
        if (sport) sources.push(sourcePicto(/piscine|natation/i.test(sport.texte) ? 'piscine' : 'sport', u));
        etat = 'intervention';
      } else if (!commun && classe && a >= min(u.journee.debut) && b <= min(u.journee.fin)) {
        fond = palette.CR;
        sources = pictogrammesCreneau({ type: 'CR', classeId: classe.id, picto: sport ? /piscine|natation/i.test(sport.texte) ? 'piscine' : 'sport' : 'classe' }, u);
        etat = 'classe';
      } else { precedent = null; continue; }
      sources = [...new Set(sources)].filter(imageSure);
      // Garder les lignes de la trame pour la classe ordinaire, fusionner un même
      // accompagnement continu (p. ex. AESH 13h30–15h) comme dans le PowerPoint.
      const cle = JSON.stringify([etat, fond, sources, actifs.map((c) => c.id).sort(), principal ? '' : lignes.findIndex((r) => r.debut <= a && r.fin >= b)]);
      if (precedent?.cle === cle && precedent.fin === a) precedent.fin = b;
      else { precedent = { jour, debut: a, fin: b, fond, sources, etat, cr: principal?.id, crIds: actifs.map((c) => c.id), cle }; sortie.push(precedent); }
    }
  }
  return sortie;
}
export const xml = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[c]);

const FONT = '"Avenir Light", Arial, sans-serif';
const TITRE_FONT = 'Audrey, Arial, sans-serif';
const formatHeure = (h) => h.replace(/^0/, '').replace(':', 'h');
const couleurTexte = (fond) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(fond.slice(i, i + 2), 16));
  return (r * 299 + g * 587 + b * 114) / 1000 < 145 ? '#FFFFFF' : '#000000';
};
const PROFILS = {
  ensemble: { w: 11350264, h: 5470070, heure: 1280160, entete: 584702, lignes: [473355, 663636, 433138, 517511, 412463, 292913, 563621, 559715, 405395, 563621] },
  coordo: { w: 11228832, h: 5440469, heure: 2254172, entete: 590294, colonnes: [2306840, 1985534, 2375161, 2307125], lignes: [355120, 669982, 437280, 522460, 416408, 336564, 569011, 565067, 409272, 569011] },
  aesh: { w: 11329415, h: 5682006, heure: 2319259, entete: 579110, colonnes: [2094178, 2131975, 2337224, 2446779], lignes: [468828, 657289, 428996, 512562, 408518, 554361, 558231, 554362, 401518, 558231] },
  eleve: { w: 11384280, h: 5813223, heure: 2285377, entete: 648371, colonnes: [2338775, 2013021, 2408042, 2339065], lignes: TRAME_ULIS.map((r) => r.hauteur) },
};

/** Découpe aussi les horaires atypiques, sans supprimer les créneaux existants. */
export function lignesModele(u, creneaux, profil = PROFILS.eleve) {
  const d0 = Math.min(min(u.journee.debut), ...creneaux.map((c) => min(c.debut)));
  const d1 = Math.max(min(u.journee.fin), ...creneaux.map((c) => min(c.fin)));
  const trame = u.trame || TRAME_ULIS;
  const accueils = trame.filter((r) => r.libelle === 'Accueil');
  const communs = [...(u.pauses || []), ...accueils];
  const bornes = [...new Set([d0, d1, ...trame.flatMap((r) => [min(r.debut), min(r.fin)]),
    ...communs.flatMap((r) => [min(r.debut), min(r.fin)])])].filter((m) => m >= d0 && m <= d1).sort((a, b) => a - b);
  const lignes = bornes.slice(0, -1).map((debut, i) => {
    const fin = bornes[i + 1];
    const ref = trame.find((r) => min(r.debut) <= debut && min(r.fin) >= fin);
    const indexRef = ref ? TRAME_ULIS.findIndex((r) => r.debut === ref.debut && r.fin === ref.fin) : -1;
    const commun = communs.find((r) => min(r.debut) <= debut && min(r.fin) >= fin);
    return { debut, fin, libelle: commun?.libelle || '', commun: !!commun,
      poids: ref ? (indexRef >= 0 ? profil.lignes[indexRef] : ref.hauteur || 600000) * (fin - debut) / (min(ref.fin) - min(ref.debut)) : (fin - debut) * 10000 };
  });
  // Une pause personnalisée peut traverser plusieurs repères de l'ancienne trame.
  // Fusionner ces morceaux conserve ses horaires et la hauteur totale du modèle.
  return lignes.reduce((sortie, r) => {
    const precedente = sortie.at(-1);
    if (r.commun && precedente?.commun && precedente.fin === r.debut && precedente.libelle === r.libelle) {
      precedente.fin = r.fin;
      precedente.poids += r.poids;
    } else sortie.push({ ...r });
    return sortie;
  }, []);
}

function mesurer(texte, taille, font) {
  if (typeof document === 'undefined') return texte.length * taille * .57;
  const ctx = (mesurer.canvas ??= document.createElement('canvas')).getContext('2d');
  ctx.font = `${taille}px ${font}`;
  return ctx.measureText(texte).width;
}

// Renvoie des lignes explicites pour éviter des retours différents suivant l'export.
function envelopper(texte, largeur, taille, font) {
  return String(texte).split('\n').flatMap((paragraphe) => {
    const lignes = []; let ligne = '';
    for (const mot of paragraphe.split(/\s+/).filter(Boolean)) {
      if (ligne && mesurer(`${ligne} ${mot}`, taille, font) > largeur) { lignes.push(ligne); ligne = ''; }
      // Les mots longs (noms composés, URLs collées) ne débordent pas non plus.
      for (const lettre of mot) {
        if (mesurer(ligne + lettre, taille, font) > largeur && ligne) { lignes.push(ligne); ligne = ''; }
        ligne += lettre;
      }
      ligne += ' ';
    }
    if (ligne.trim()) lignes.push(ligne.trim());
    return lignes;
  });
}

export function creerModele(u, { mode = 'ensemble', id = '' } = {}, creneaux, { annee = '', titre = '', ombres = [] } = {}) {
  const scene = { largeur: 1280, hauteur: 720, titre, mode, elements: [], zones: [] };
  const rect = (x, y, w, h, fond = '#FFFFFF', trait = '#000000') => scene.elements.push({ type: 'rect', x, y, w, h, fond, trait });
  const texte = (s, x, y, w, h, taille = 16, font = FONT, { repere = false, couleur = '#000000' } = {}) => {
    // Pour l'élève, seuls les jours et les horaires restent écrits.
    if ((mode === 'eleve' && !repere) || !s || w < 1 || h < 1) return;
    let lignes;
    do { lignes = envelopper(s, Math.max(1, w - 10), taille, font); if (lignes.length * taille * 1.18 <= h - 4) break; taille -= .5; } while (taille > 5);
    // Au besoin on conserve toutes les lignes, à une taille qui tient dans la case.
    taille = Math.min(taille, (h - 4) / Math.max(1, lignes.length) / 1.18);
    const pas = taille * 1.18, top = y + (h - lignes.length * pas) / 2;
    lignes.forEach((s, i) => scene.elements.push({ type: 'texte', texte: s.trim(), x: x + w / 2, y: top + (i + .5) * pas, taille, font, repere, couleur }));
  };
  const image = (src, x, y, w, h) => { if (imageSure(src)) scene.elements.push({ type: 'image', src, x, y, w, h }); };
  const imagesDansCase = (sources, bx, by, bw, bh) => {
    const n = sources.length;
    if (!n || bw <= 4 || bh <= 4) return;
    const cols = Math.min(n, Math.max(1, Math.ceil(Math.sqrt(n * bw / bh)))), rows = Math.ceil(n / cols);
    const taille = Math.max(1, Math.min(bw / cols - 8, bh / rows - 8, 110));
    sources.forEach((src, i) => {
      const ligne = Math.floor(i / cols), quantite = Math.min(cols, n - ligne * cols);
      const dx = (bw - quantite * (taille + 6) + 6) / 2;
      image(src, bx + dx + (i % cols) * (taille + 6), by + (bh - rows * (taille + 6) + 6) / 2 + ligne * (taille + 6), taille, taille);
    });
  };
  const jours = JOURS_ULIS.filter((j) => u.jours.includes(j));
  const profil = PROFILS[mode] || PROFILS.eleve;
  const lignes = lignesModele(u, creneaux, profil);
  const eleve = u.eleves.find((e) => e.id === id);
  const calendrier = mode === 'eleve' ? calendrierEleve(u, eleve, creneaux) : [];
  const x = 43.2, y = 70.66, w = profil.w / 9525, h = profil.h / 9525;
  const entete = profil.entete / 9525, heure = profil.heure / 9525;
  // Les largeurs légèrement irrégulières sont celles de la diapositive élève.
  const proportions = jours.join(',') === 'lundi,mardi,jeudi,vendredi' && profil.colonnes
    ? profil.colonnes : jours.map(() => 1);
  const somme = proportions.reduce((a, b) => a + b, 0) || 1;
  const colonnes = []; let cx = x + heure;
  jours.forEach((jour, i) => { const cw = (w - heure) * proportions[i] / somme; colonnes.push({ jour, x: cx, w: cw }); cx += cw; });
  rect(0, 0, 1280, 720, '#FFFFFF', 'none');
  texte(titre, 80, 14, 1120, 40, 24, TITRE_FONT);
  rect(x, y, heure, entete);
  colonnes.forEach((col) => { rect(col.x, y, col.w, entete); texte(col.jour.toUpperCase(), col.x, y, col.w, entete, 16, FONT, { repere: true }); });
  const total = lignes.reduce((s, r) => s + r.poids, 0) || 1;
  let cy = y + entete;
  const plageY = [];
  lignes.forEach((r) => {
    const rh = (h - entete) * r.poids / total;
    plageY.push({ ...r, y: cy, h: rh });
    rect(x, cy, heure, rh);
    texte(`${formatHeure(hhmm(r.debut))} – ${formatHeure(hhmm(r.fin))}`, x, cy, heure, rh, 16, FONT, { repere: true });
    rect(x + heure, cy, w - heure, rh);
    const occupes = creneaux.some((c) => min(c.debut) < r.fin && min(c.fin) > r.debut);
    if (r.commun && !occupes) texte(r.libelle, x + heure, cy, w - heure, rh, 16);
    else colonnes.forEach((col) => {
      rect(col.x, cy, col.w, rh);
      if (r.commun) texte(r.libelle, col.x, cy, col.w, rh, 15);
      if (!r.commun) scene.zones.push({ x: col.x, y: cy, w: col.w, h: rh, jour: col.jour, debut: hhmm(r.debut), fin: hhmm(r.fin) });
    });
    cy += rh;
  });
  const position = (m) => {
    const r = plageY.find((r) => m >= r.debut && m <= r.fin);
    return r ? r.y + r.h * (m - r.debut) / (r.fin - r.debut) : cy;
  };
  colonnes.forEach((col) => {
    if (mode === 'eleve') {
      calendrier.filter((r) => r.jour === col.jour).forEach((r) => {
        const by = position(r.debut), bh = position(r.fin) - by;
        rect(col.x, by, col.w, bh, r.fond);
        // Les contenus restent visuels, indépendamment des anciennes préférences.
        imagesDansCase(r.sources, col.x, by, col.w, bh);
        if (r.cr) scene.zones.push({ x: col.x, y: by, w: col.w, h: bh, cr: r.cr, libelle: libelleCreneau(u, 'eleve', creneaux.find((c) => c.id === r.cr)) });
      });
      return;
    }
    for (const o of ombres.filter((o) => o.jour === col.jour && o.motif === 'sport')) {
      const oy = position(Math.max(lignes[0]?.debut ?? 0, min(o.debut)));
      const oh = position(Math.min(lignes.at(-1)?.fin ?? 1440, min(o.fin))) - oy;
      if (oh <= 0) continue;
      rect(col.x, oy, col.w, oh, '#FDECEA'); texte(o.texte, col.x, oy, col.w, oh, 14);
    }
    const liste = creneaux.filter((c) => c.jour === col.jour && min(c.fin) > min(c.debut));
    const { place, largeur } = couloirs(liste);
    liste.forEach((c) => {
      const n = largeur.get(c.id), bx = col.x + col.w * place.get(c.id) / n, bw = col.w / n;
      const by = position(min(c.debut)), bh = position(min(c.fin)) - by;
      const style = styleCreneau(c, u, mode);
      rect(bx, by, bw, bh, style.couleur);
      const libelle = libelleCreneau(u, mode, c);
      const sources = pictogrammesChoisis(c, u);
      if (sources.length && bw >= 160) {
        const largeurImages = Math.min(160, bw * .42);
        texte(libelle, bx + 2, by + 1, bw - largeurImages - 4, bh - 2, 16, FONT, { couleur: couleurTexte(style.couleur) });
        imagesDansCase(sources, bx + bw - largeurImages, by, largeurImages, bh);
      } else {
        const hauteurImages = sources.length ? Math.min(70, bh * .45) : 0;
        texte(libelle, bx + 2, by + 1, bw - 4, bh - hauteurImages - 2, 16, FONT, { couleur: couleurTexte(style.couleur) });
        imagesDansCase(sources, bx, by + bh - hauteurImages, bw, hauteurImages);
      }
      scene.zones.push({ x: bx, y: by, w: bw, h: bh, cr: c.id, libelle });
    });
  });
  // Légende compacte, sans empiéter sur le tableau du modèle.
  const palette = paletteUlis(u, mode);
  const legendes = mode === 'eleve' ? [] : Object.entries(STYLES_ULIS).map(([cle, s]) => ({ ...s, couleur: palette[cle] }));
  let lx = 43.2;
  legendes.forEach((t, i) => {
    const lw = [210, 295, 200, 220, 290][i];
    rect(lx, 696, 14, 10, t.couleur, '#555555');
    texte(['coordo', 'ensemble'].includes(mode) ? t.court : t.libelle, lx + 18, 691, lw - 22, 20, 12);
    lx += lw;
  });
  scene.annee = annee;
  return scene;
}

export function modeleSVG(scene, { interactif = false } = {}) {
  const elements = scene.elements.map((e) => {
    if (e.type === 'rect') return `<rect x="${e.x}" y="${e.y}" width="${e.w}" height="${e.h}" fill="${e.fond}" stroke="${e.trait}" stroke-width="1.33"/>`;
    if (e.type === 'texte') return `<text x="${e.x}" y="${e.y}" text-anchor="middle" dominant-baseline="central" font-size="${e.taille}" font-family="${xml(e.font)}" fill="${e.couleur || '#000000'}">${xml(e.texte)}</text>`;
    return `<image href="${xml(e.src)}" x="${e.x}" y="${e.y}" width="${e.w}" height="${e.h}" preserveAspectRatio="xMidYMid meet"/>`;
  }).join('');
  const zones = interactif ? scene.zones.map((z) => `<rect class="ulis-zone" role="button" tabindex="0" aria-label="${xml(z.cr ? `Modifier : ${z.libelle}` : `Créer un créneau le ${z.jour} de ${z.debut} à ${z.fin}`)}" ${z.cr ? `data-modele-cr="${xml(z.cr)}"` : `data-modele-jour="${z.jour}" data-debut="${z.debut}" data-fin="${z.fin}"`} x="${z.x}" y="${z.y}" width="${z.w}" height="${z.h}" fill="transparent"/>`).join('') : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 720" role="${interactif ? 'group' : 'img'}" aria-label="${xml(scene.titre)}"><title>${xml(scene.titre)}</title>${elements}${zones}</svg>`;
}

const cacheImages = new Map();
async function chargerImage(src) {
  if (!cacheImages.has(src)) cacheImages.set(src, new Promise((resolve, reject) => {
    const img = new Image(); img.onload = () => resolve(img); img.onerror = () => { cacheImages.delete(src); reject(new Error('Un pictogramme ne peut pas être chargé.')); }; img.src = src;
  }));
  return cacheImages.get(src);
}

export async function dessinerModele(scene, echelle = 2) {
  await document.fonts?.ready;
  const canvas = document.createElement('canvas'); canvas.width = scene.largeur * echelle; canvas.height = scene.hauteur * echelle;
  const ctx = canvas.getContext('2d'); ctx.scale(echelle, echelle);
  const sources = [...new Set(scene.elements.filter((e) => e.type === 'image').map((e) => e.src))];
  const images = new Map(await Promise.all(sources.map(async (src) => [src, await chargerImage(src)])));
  for (const e of scene.elements) {
    if (e.type === 'rect') {
      ctx.fillStyle = e.fond; ctx.fillRect(e.x, e.y, e.w, e.h);
      if (e.trait !== 'none') { ctx.strokeStyle = e.trait; ctx.lineWidth = 1.33; ctx.strokeRect(e.x, e.y, e.w, e.h); }
    } else if (e.type === 'texte') {
      ctx.font = `${e.taille}px ${e.font}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = e.couleur || '#000000'; ctx.fillText(e.texte, e.x, e.y);
    } else {
      const img = images.get(e.src), ratio = Math.min(e.w / img.width, e.h / img.height), iw = img.width * ratio, ih = img.height * ratio;
      ctx.drawImage(img, e.x + (e.w - iw) / 2, e.y + (e.h - ih) / 2, iw, ih);
    }
  }
  return canvas;
}

/** Toutes les images importées sont décodées puis converties en PNG local borné. */
export async function importerPicto(fichier) {
  if (!fichier || !['image/png', 'image/jpeg', 'image/webp'].includes(fichier.type)) throw new Error('Choisis une image PNG, JPEG ou WebP.');
  if (fichier.size > 5 * 1024 * 1024) throw new Error('L’image doit faire moins de 5 Mo.');
  const url = URL.createObjectURL(fichier);
  try {
    const img = await chargerImage(url);
    if (!img.width || !img.height || img.width * img.height > 40000000) throw new Error('Les dimensions de cette image sont trop grandes.');
    let ratio = Math.min(1, 320 / Math.max(img.width, img.height)), src;
    const canvas = document.createElement('canvas');
    do {
      canvas.width = Math.max(1, Math.round(img.width * ratio)); canvas.height = Math.max(1, Math.round(img.height * ratio));
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
      src = canvas.toDataURL('image/png'); ratio *= .75;
    } while (src.length > 200000 && Math.max(canvas.width, canvas.height) > 48);
    if (src.length > 200000) throw new Error('Cette image ne peut pas être réduite pour la sauvegarde locale.');
    return src;
  } finally { URL.revokeObjectURL(url); cacheImages.delete(url); }
}
