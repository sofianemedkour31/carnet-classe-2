// Emploi du temps du dispositif ULIS : construit période par période, avec les contraintes visibles
// (EPS des classes de référence, élèves à temps partiel, intervenants déjà occupés, pauses, sites).
// Les prénoms des élèves restent dans ce navigateur : rien n'est envoyé à Albert depuis cet écran.

import { etat, maj, ulisEtat } from '../store.js';
import { nouvelEleve, normaliserEleve } from '../eleves.js';
import { esc, modale, toast, fmtDuree } from '../util.js';
import { icone } from '../icones.js';
import { periodes } from '../periodes.js';
import {
  TYPES, JOURS_ULIS, min, hhmm, conflits, disponibilites, indisposEleve, totauxEleve, totalIntervenant,
  couloirs, intervenants, nomIntervenant, creneauxPeriode, exemple, ulisInitial, elevesDisponibles, classesDisponibles,
  STYLES_ULIS, styleCreneau, TRAME_ULIS, COULEURS_ULIS, paletteUlis, couleurValide,
} from '../ulis.js';
import { creerModele, modeleSVG, pictosChoisis, sourcePicto, imageSure, importerPicto } from '../ulis-modele.js';
import { bibliothequePictos } from '../pictogrammes.js';
import { renduBibliotheque, brancherBibliotheque } from './pictogrammes.js';
import { PERIODES_EPS, sportsDePeriode, modifierSportPeriode, ajouterSportPeriode, supprimerSportPeriode } from '../eps.js';
import { exporterModeles } from '../ulis-export.js';

const U = () => ulisEtat(); // élèves : liste commune de l'application (onglet Élèves)
const uid = () => Math.random().toString(36).slice(2, 9);
const PX = 1.25; // pixels par minute
const vue = () => (etat.ulis.vue ??= { mode: 'ensemble', id: '', contraintes: true });
const court = (d) => new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }).replace('.', '');

// ───────────────────────── Filtrage selon la vue ─────────────────────────
function creneauxVisibles(u, v, p) {
  const crs = creneauxPeriode(u, p);
  if (v.mode === 'coordo') return crs.filter((c) => c.coordo);
  if (v.mode === 'aesh') return crs.filter((c) => (c.aesh || []).includes(v.id));
  if (v.mode === 'eleve') return crs.filter((c) => (c.eleves || []).includes(v.id));
  if (v.mode === 'classe') return crs.filter((c) => c.classeId === v.id || (c.eleves || []).some((e) => u.eleves.find((x) => x.id === e)?.classeId === v.id));
  return crs;
}

function calque(u, v, p) {
  if (!v.contraintes && !['eleve', 'classe'].includes(v.mode)) return [];
  if (v.mode === 'eleve') {
    const e = u.eleves.find((x) => x.id === v.id);
    return e ? indisposEleve(u, e, p).map((x) => ({ ...x, texte: x.motif === 'sport' ? x.texte : 'Absent·e' })) : [];
  }
  const classes = v.mode === 'classe' ? u.classes.filter((c) => c.id === v.id) : u.classes;
  return classes.flatMap((c) => (c.sport || []).filter((s) => !s.periodes?.length || s.periodes.includes(p)).map((s) => ({ jour: s.jour, debut: s.debut, fin: s.fin, motif: 'sport', texte: `${s.libelle || 'EPS'} ${c.nom}` })));
}

function titreVue(u, v) {
  if (v.mode === 'coordo') return `Coordonnateur·rice — ${u.coordo.nom}`;
  if (v.mode === 'aesh') return `AESH — ${nomIntervenant(u, v.id)}`;
  if (v.mode === 'eleve') return `Élève — ${u.eleves.find((e) => e.id === v.id)?.prenom || ''}`;
  if (v.mode === 'classe') return `Classe de référence — ${u.classes.find((c) => c.id === v.id)?.nom || ''}`;
  return 'Vue d’ensemble';
}

function modele(u, v) {
  const sujet = v.mode === 'ensemble' ? 'ULIS' : v.mode === 'eleve' ? 'élève'
    : v.mode === 'coordo' ? 'Coordonnateur ULIS' : v.mode === 'aesh' ? `AESH — ${nomIntervenant(u, v.id)}`
      : u.classes.find((c) => c.id === v.id)?.nom || 'Classe de référence';
  return creerModele(u, v, creneauxVisibles(u, v, u.periode), {
    annee: etat.reglages.annee, titre: `Emploi du temps ${sujet} – Période ${u.periode}`,
  });
}

let exportEnCours = false;
async function exporter(format) {
  if (exportEnCours) return;
  const u = U(), v = vue();
  if (['eleve', 'classe', 'aesh'].includes(v.mode) && !v.id && v.portee !== 'dossier') { toast('Choisis d’abord une personne ou une classe', 'erreur'); return; }
  const vues = v.portee === 'dossier' ? [
    { mode: 'ensemble' }, { mode: 'coordo' }, ...u.aesh.map((a) => ({ mode: 'aesh', id: a.id })),
    ...u.eleves.map((e) => ({ mode: 'eleve', id: e.id })),
  ] : [v];
  exportEnCours = true;
  const boutons = [...document.querySelectorAll('[data-export-ulis]')]; boutons.forEach((b) => { b.disabled = true; });
  try {
    toast(`Préparation de ${vues.length} vue${vues.length > 1 ? 's' : ''}…`);
    await document.fonts?.ready;
    const scenes = vues.map((cible) => modele(u, { ...v, ...cible }));
    const suffixe = v.portee === 'dossier' ? 'dossier' : v.mode === 'eleve' ? 'eleve' : titreVue(u, v);
    const nom = `emploi-du-temps-ulis-P${u.periode}-${suffixe}`.replace(/[^\p{L}\p{N}._-]+/gu, '-');
    await exporterModeles(scenes, format, nom);
    toast(`Export ${format.toUpperCase()} téléchargé`, 'ok');
  } catch (e) { console.error(e); toast(e.message || 'L’export a échoué. Réessaie.', 'erreur'); }
  finally { exportEnCours = false; boutons.forEach((b) => { b.disabled = false; }); }
}

// ───────────────────────── Grille ─────────────────────────
function grille(u, v, p, { impression = false } = {}) {
  const crs = creneauxVisibles(u, v, p);
  const conf = conflits(u, p);
  const ombres = calque(u, v, p);
  const d0 = Math.min(min(u.journee.debut), ...crs.map((c) => min(c.debut)));
  const d1 = Math.max(min(u.journee.fin), ...crs.map((c) => min(c.fin)));
  const haut = (d1 - d0) * PX;
  const heures = [];
  for (let h = Math.ceil(d0 / 60) * 60; h <= d1; h += 60) heures.push(h);
  const quarts = [];
  for (let m = Math.ceil(d0 / 15) * 15; m <= d1; m += 15) if (m % 60) quarts.push(m);
  const jours = JOURS_ULIS.filter((j) => u.jours.includes(j));
  const eleve = (id) => u.eleves.find((e) => e.id === id);
  const classe = (id) => u.classes.find((c) => c.id === id);

  return `<div class="ulis-grille ${impression ? 'pour-impression' : ''}" style="--cols:${jours.length}">
    <div class="ug-heures" style="height:${haut}px">${heures.map((h) => `<span style="top:${(h - d0) * PX}px">${hhmm(h).replace(':', 'h')}</span>`).join('')}</div>
    ${jours.map((j) => {
      const liste = crs.filter((c) => c.jour === j);
      const { place, largeur } = couloirs(liste);
      return `<div class="ug-col">
        <h3>${j}</h3>
        <div class="ug-piste" data-jour="${j}" style="height:${haut}px" ${impression ? '' : 'title="Clique dans une zone vide pour créer un créneau"'}>
          ${quarts.map((m) => `<i class="ug-l15" style="top:${(m - d0) * PX}px"></i>`).join('')}
          ${heures.map((h) => `<i class="ug-lh" style="top:${(h - d0) * PX}px"></i>`).join('')}
          ${(u.pauses || []).map((pz) => `<div class="ug-pause" style="top:${(min(pz.debut) - d0) * PX}px;height:${(min(pz.fin) - min(pz.debut)) * PX}px"><span>${esc(pz.libelle || 'Pause')}</span></div>`).join('')}
          ${ombres.filter((o) => o.jour === j).map((o) => `<div class="ug-ombre ug-${o.motif}" style="top:${(min(o.debut) - d0) * PX}px;height:${(min(o.fin) - min(o.debut)) * PX}px" title="${esc(`${o.texte} ${o.debut}–${o.fin}`)}"><span>${esc(o.texte)}</span></div>`).join('')}
          ${liste.map((c) => {
            const t = styleCreneau(c, u, v.mode);
            const l = conf.get(c.id) || [];
            const niveau = l.some((x) => x.niveau === 'bloquant') ? 'bloquant' : l.length ? 'attention' : '';
            const n = largeur.get(c.id), i = place.get(c.id);
            const h = (min(c.fin) - min(c.debut)) * PX;
            const noms = (c.eleves || []).map((id) => eleve(id)?.prenom).filter(Boolean);
            const qui = intervenants(c).map((id) => (id === 'coordo' ? 'Coordo' : nomIntervenant(u, id).split(' (')[0]));
            return `<button type="button" class="ug-cr ${niveau ? `conf-${niveau}` : ''} ${h < 46 ? 'compact' : ''}" data-cr="${c.id}"
              style="top:${(min(c.debut) - d0) * PX}px;height:${h}px;left:calc(${(i / n) * 100}% + 2px);width:calc(${100 / n}% - 4px);--fond:${t.couleur};--bord:${t.bord}"
              title="${esc([`${t.libelle} ${c.debut}–${c.fin}`, c.objet, noms.join(', '), qui.join(', '), ...l.map((x) => `${x.niveau === 'bloquant' ? '⛔' : '⚠'} ${x.message}`)].filter(Boolean).join('\n'))}">
              <span class="ug-tete"><b class="ug-type">${t.court}</b><span class="ug-h">${c.debut}–${c.fin}</span>${niveau ? `<span class="ug-alerte">${niveau === 'bloquant' ? '⛔' : '⚠'}</span>` : ''}</span>
              ${c.objet && h >= 60 ? `<span class="ug-objet">${esc(c.objet)}</span>` : ''}
              ${noms.length ? `<span class="ug-eleves">${esc(noms.join(', '))}</span>` : ''}
              ${h >= 46 && (qui.length || c.classeId) ? `<span class="ug-qui">${esc([c.type !== 'RU' && c.classeId ? classe(c.classeId)?.nom : '', ...qui].filter(Boolean).join(' · '))}</span>` : ''}
            </button>`;
          }).join('')}
        </div>
      </div>`;
    }).join('')}
  </div>`;
}

function legende() {
  const palette = paletteUlis(U(), vue().mode);
  return `<div class="ug-legende">
    ${Object.entries(STYLES_ULIS).map(([cle, t]) => `<span><i style="background:${palette[cle]};border-color:${t.bord}"></i>${t.libelle}</span>`).join('')}
    <span><i class="leg-sport"></i>EPS d’une classe de référence</span>
    <span><i class="leg-absent"></i>Absence (temps partiel)</span>
    <span><i class="leg-pause"></i>Pause</span>
  </div>`;
}

function totaux(u, v, p) {
  const fmt = (m) => (m ? fmtDuree(m) : '—');
  const eleves = v.mode === 'eleve' ? u.eleves.filter((e) => e.id === v.id) : v.mode === 'classe' ? u.eleves.filter((e) => e.classeId === v.id) : u.eleves;
  const inter = [{ id: 'coordo', nom: u.coordo.nom, quotite: u.coordo.quotite }, ...u.aesh].filter((x) => v.mode === 'ensemble' || (v.mode === 'coordo' && x.id === 'coordo') || (v.mode === 'aesh' && x.id === v.id));
  return `<div class="ug-totaux">
    ${eleves.length && v.mode !== 'coordo' && v.mode !== 'aesh' ? `<section class="carte"><h3>Temps par élève · période ${p}</h3>
      <table class="tab-totaux"><thead><tr><th>Élève</th><th>Classe</th><th>RU</th><th>Classe de référence</th><th>Avec AESH</th><th>Santé extérieure</th></tr></thead><tbody>
      ${eleves.map((e) => { const t = totauxEleve(u, e.id, p); return `<tr><td><strong>${esc(e.prenom)}</strong>${e.tempsPartiel ? ' <small class="tp">temps partiel</small>' : ''}</td><td>${esc(u.classes.find((c) => c.id === e.classeId)?.nom || '—')}</td><td>${fmt(t.RU)}</td><td>${fmt(t.CR)}</td><td>${fmt(t.AESH)}</td><td>${fmt(t.SOIN)}</td></tr>`; }).join('')}
      </tbody></table></section>` : ''}
    ${inter.length ? `<section class="carte"><h3>Temps des intervenants · période ${p}</h3>
      <table class="tab-totaux"><thead><tr><th>Intervenant</th><th>Planifié / semaine</th><th>Quotité</th></tr></thead><tbody>
      ${inter.map((x) => { const t = totalIntervenant(u, x.id, p); const q = x.quotite || 0; return `<tr><td><strong>${esc(x.nom)}</strong></td><td>${fmtDuree(t)}${q ? `<div class="jauge"><span style="width:${Math.min(100, (t / q) * 100)}%"></span></div>` : ''}</td><td>${q ? fmtDuree(q) : '<small>non renseignée</small>'}${q && t > q ? ' <b class="txt-retard">dépassée</b>' : ''}</td></tr>`; }).join('')}
      </tbody></table></section>` : ''}
  </div>`;
}

function rendreGrille() {
  const u = U();
  const v = vue();
  const p = u.periode;
  const per = periodes()[p - 1];
  const conf = conflits(u, p);
  const liste = [...conf.entries()].flatMap(([id, l]) => l.map((x) => ({ id, ...x })));
  const bloquants = liste.filter((x) => x.niveau === 'bloquant');
  const attention = liste.filter((x) => x.niveau === 'attention');
  const cr = (id) => u.creneaux.find((c) => c.id === id);
  const vide = !u.classes.length && !u.eleves.length;

  const selecteur = (mode, items, libelleVide) => (v.mode === mode
    ? `<select data-vue-id aria-label="Choisir">${items.length ? items.map((x) => `<option value="${x.id}" ${x.id === v.id ? 'selected' : ''}>${esc(x.nom || x.prenom)}</option>`).join('') : `<option>${libelleVide}</option>`}</select>` : '');

  return `
  <div class="entete-page">
    <div><p class="surtitre">Emploi du temps · Dispositif ULIS</p><h1>Période ${p}${per ? ` <small class="sous-titre">${court(per.debut)} → ${court(per.fin)}</small>` : ''}</h1></div>
    <div class="nav-date">
      <div class="segments" role="group" aria-label="Période">${[1, 2, 3, 4, 5].map((i) => `<button type="button" class="${i === p ? 'actif' : ''}" data-periode="${i}">P${i}${creneauxPeriode(u, i).length ? '' : ' <small>·</small>'}</button>`).join('')}</div>
      <a class="btn" href="#/edt/ulis/parametres">${icone('reglages', 16)} Paramètres</a>
      <button class="btn" data-copier-periode>${icone('copier', 15)} Copier la période</button>
      <button class="btn" data-imprimer-ulis>${icone('imprimer', 16)} Imprimer la vue</button>
      <button class="btn btn-primaire" data-nouveau-cr>${icone('plus', 16)} Créneau</button>
    </div>
  </div>

  ${vide ? `<div class="carte ulis-intro">
      <h2>Pour commencer</h2>
      <p>Renseigne d’abord les <strong>classes de référence</strong> (avec leurs créneaux d’EPS), les <strong>élèves</strong> (classe de référence, temps partiel) et les <strong>AESH</strong>. L’emploi du temps affichera ensuite ce qui est impossible avant même que tu places un créneau.</p>
      <div class="boutons"><a class="btn btn-primaire" href="#/edt/ulis/parametres">${icone('reglages', 16)} Ouvrir les paramètres</a><button class="btn" data-exemple>Charger un exemple pour essayer</button></div>
    </div>` : ''}

  <div class="ug-barre">
    <div class="segments" role="group" aria-label="Vue">
      ${[['ensemble', 'Ensemble'], ['coordo', 'Coordonnateur'], ['aesh', 'AESH'], ['eleve', 'Élève'], ['classe', 'Classe']].map(([m, l]) => `<button type="button" class="${v.mode === m ? 'actif' : ''}" data-mode="${m}">${l}</button>`).join('')}
    </div>
    ${selecteur('aesh', u.aesh, 'Aucune AESH')}${selecteur('eleve', u.eleves, 'Aucun élève')}${selecteur('classe', u.classes, 'Aucune classe')}
    ${v.affichage === 'grille' && ['ensemble', 'coordo', 'aesh'].includes(v.mode) ? `<label class="interrupteur"><input type="checkbox" data-contraintes ${v.contraintes ? 'checked' : ''}> EPS des classes</label>` : ''}
    <span class="ug-etat ${bloquants.length ? 'ko' : 'ok'}">${bloquants.length ? `⛔ ${bloquants.length} impossible${bloquants.length > 1 ? 's' : ''}` : '✓ Aucun créneau impossible'}${attention.length ? ` · ⚠ ${attention.length} à vérifier` : ''}</span>
  </div>
  ${liste.length ? `<details class="ug-conflits" ${bloquants.length ? 'open' : ''}><summary>Détail des points à régler</summary><ul>${liste.map((x) => { const c = cr(x.id); return `<li class="${x.niveau}"><button class="btn-lien" data-cr="${x.id}">${esc(c.jour)} ${c.debut}–${c.fin} · ${TYPES[c.type].court}</button> ${esc(x.message)}</li>`; }).join('')}</ul></details>` : ''}
  <section class="carte ulis-export-barre" aria-label="Affichage et exports">
    <div class="segments" role="group" aria-label="Affichage">
      <button class="${v.affichage !== 'grille' ? 'actif' : ''}" data-affichage="modele">Modèle PowerPoint</button>
      <button class="${v.affichage === 'grille' ? 'actif' : ''}" data-affichage="grille">Grille de travail</button>
    </div>
    ${v.mode === 'eleve' ? '<span class="note">Jours et horaires conservés ; activités en couleurs, pictogrammes et photos uniquement.</span>' : ''}
    <label class="ulis-portee">Exporter <select data-portee aria-label="Vues à exporter"><option value="vue" ${v.portee !== 'dossier' ? 'selected' : ''}>La vue affichée</option><option value="dossier" ${v.portee === 'dossier' ? 'selected' : ''}>Dossier : ensemble, coordo, AESH et élèves</option></select></label>
    <div class="boutons"><button class="btn" data-export-ulis="pdf" ${exportEnCours ? 'disabled' : ''}>Télécharger PDF</button><button class="btn btn-primaire" data-export-ulis="pptx" ${exportEnCours ? 'disabled' : ''}>Télécharger PPTX</button></div>
    <p class="note">PDF et PPTX : aucun nom d’élève. Élève : jours et horaires écrits, cases d’activités sans texte ; coordonnateur : modalité, classe et enseignant ; AESH : classe et enseignant. Les photos et les palettes séparées se règlent dans <a href="#/edt/ulis/parametres">les paramètres ULIS</a>. Le PPTX conserve le rendu en image par diapositive.</p>
  </section>
  ${v.affichage === 'grille' ? `${legende()}${grille(u, v, p)}` : `<div class="ulis-modele">${modeleSVG(modele(u, v), { interactif: true })}</div><p class="note">Clique sur une case pour créer ou modifier un créneau.${v.mode === 'eleve' ? ' Les temps de classe, l’EPS et la piscine sont repris automatiquement de la classe de référence, en tenant compte des absences.' : ''}</p>`}
  ${totaux(u, v, p)}`;
}

// ───────────────────────── Modale créneau ─────────────────────────
function editerCreneau(existant, defauts = {}) {
  const u = U();
  const p = u.periode;
  const c = existant ? JSON.parse(JSON.stringify(existant)) : {
    id: uid(), periode: p, jour: defauts.jour || u.jours[0], debut: defauts.debut || '09:00', fin: defauts.fin || '10:00',
    type: defauts.type || 'RU', eleves: defauts.eleves || [], coordo: defauts.coordo ?? (!defauts.type || defauts.type === 'RU'), aesh: defauts.aesh || [],
    classeId: defauts.classeId || null, objet: defauts.objet || '', picto: defauts.picto || '', image: defauts.image || '',
    ...(defauts.pictos ? { pictos: [...defauts.pictos] } : {}), ...(defauts.sansPhoto ? { sansPhoto: true } : {}),
  };
  if (!existant && vue().mode === 'eleve' && vue().id) c.eleves = [vue().id];
  if (!existant && vue().mode === 'aesh' && vue().id) { c.type = 'AESH'; c.aesh = [vue().id]; c.coordo = false; }
  const jours = JOURS_ULIS.filter((j) => u.jours.includes(j));
  let derniersDispos = [];
  let importEnCours = false;

  const contenu = () => {
    const sim = { ...u, creneaux: [...u.creneaux.filter((x) => x.id !== c.id), c] };
    const mes = conflits(sim, p).get(c.id) || [];
    const plage = { jour: c.jour, debut: c.debut, fin: c.fin, p, sauf: c.id };
    const nomClasse = (id) => u.classes.find((x) => x.id === id)?.nom || 'sans classe';
    const puce = (d) => `<label class="puce-eleve ${c.eleves.includes(d.eleve.id) ? 'actif' : ''} ${d.dispo ? '' : 'indispo'}" title="${esc(d.raisons.map((r) => r.texte).join('\n') || 'Disponible')}">
      <input type="checkbox" data-eleve="${d.eleve.id}" ${c.eleves.includes(d.eleve.id) ? 'checked' : ''}>${esc(d.eleve.prenom)}<small>${esc(nomClasse(d.eleve.classeId))}</small>${d.dispo ? '' : `<em>${esc(d.raisons[0].texte)}</em>`}</label>`;
    const listeDispo = (liste) => {
      const oui = liste.filter((d) => d.dispo), non = liste.filter((d) => !d.dispo);
      derniersDispos = oui.map((d) => d.eleve.id);
      return `<div class="dispo-eleves">
        <p class="de-titre ok">Disponibles le ${esc(c.jour)} ${c.debut}–${c.fin} <b>${oui.length}</b>${oui.length > 1 ? ' <button type="button" class="btn-lien" data-tous-dispo>tout cocher</button>' : ''}</p>
        <div class="puces-eleves">${oui.map(puce).join('') || '<span class="note">Aucun élève disponible sur cette plage.</span>'}</div>
        ${non.length ? `<p class="de-titre ko">Indisponibles <b>${non.length}</b></p><div class="puces-eleves">${non.map(puce).join('')}</div>` : ''}
      </div>`;
    };
    const blocEleves = () => {
      if (!u.eleves.length) return '<div class="champ"><span>Élèves</span><p class="note">Aucun élève du dispositif : ajoute-les dans l’onglet Élèves ou dans les paramètres.</p></div>';
      if (c.type !== 'CR') return `<div class="champ"><span>Élèves</span>${listeDispo(elevesDisponibles(u, { ...plage, type: c.type }))}</div>`;
      const cls = classesDisponibles(u, plage);
      const prenom = (id) => u.eleves.find((e) => e.id === id)?.prenom || '';
      return `<div class="champ"><span>Classe de référence (co-intervention) le ${esc(c.jour)} ${c.debut}–${c.fin}</span>
        ${cls.length ? `<div class="choix-classes">${cls.map((x) => `<button type="button" class="choix-classe ${x.classe.id === c.classeId ? 'actif' : ''} ${x.dispo ? '' : 'indispo'}" data-choisir-classe="${x.classe.id}">
          <span class="cc-tete"><strong>${esc(x.classe.nom)}</strong><small>${esc([x.classe.niveau, x.classe.enseignant].filter(Boolean).join(' · '))}</small></span>
          <span class="cc-etat">${x.dispo ? '✓ Disponible' : `⚠ ${esc(x.raisons.map((r) => r.texte).join(' · '))}`}</span>
          <span class="cc-eleves">${x.eleves.length ? esc(x.eleves.map((id) => prenom(id) + (x.presents.includes(id) ? '' : ' (indisponible)')).join(', ')) : 'Aucun élève du dispositif'}</span>
        </button>`).join('')}</div>` : '<p class="note">Aucune classe de référence : ajoute-les dans les paramètres.</p>'}
        </div>
        ${c.classeId ? `<div class="champ"><span>Élèves concernés</span>${listeDispo(elevesDisponibles(u, { ...plage, type: 'CR' }).filter((d) => d.eleve.classeId === c.classeId || c.eleves.includes(d.eleve.id)))}</div>` : ''}`;
    };
    const d0 = min(u.journee.debut), d1 = min(u.journee.fin), L = d1 - d0;
    return `
      <div class="segments seg-types" role="group" aria-label="Type">${Object.entries(STYLES_ULIS).map(([k, t]) => `<button type="button" data-type="${k === 'CO' ? 'CR' : k}" data-co="${k === 'CO'}" class="${(c.type === 'CR' ? (c.coordo ? 'CO' : 'CR') : c.type) === k ? 'actif' : ''}" style="--fond:${t.couleur};--bord:${t.bord}">${t.libelle}</button>`).join('')}</div>
      <p class="note">${c.type === 'RU' ? 'Élèves pris en charge dans le dispositif. Impossible pendant l’EPS de leur classe ou leurs absences.' : c.type === 'CR' ? 'Élèves en inclusion dans leur classe de référence, avec ou sans co-intervention.' : c.type === 'SOIN' ? 'Prise en charge en extérieur par un professionnel de santé : fond blanc et pictogramme santé, sans présence scolaire implicite.' : 'L’AESH accompagne des élèves : ce créneau peut se superposer à un RU ou à un CR.'}</p>
      <div class="ligne-champs">
        <label class="champ"><span>Jour</span><select data-c="jour">${jours.map((j) => `<option ${j === c.jour ? 'selected' : ''}>${j}</option>`).join('')}</select></label>
        <label class="champ"><span>Début</span><input type="time" step="300" data-c="debut" value="${c.debut}"></label>
        <label class="champ"><span>Fin</span><input type="time" step="300" data-c="fin" value="${c.fin}"></label>
        ${c.type === 'AESH' ? `<label class="champ"><span>Classe (lieu)</span><select data-c="classeId"><option value="">—</option>${u.classes.map((cl) => `<option value="${cl.id}" ${cl.id === c.classeId ? 'selected' : ''}>${esc(cl.nom)}</option>`).join('')}</select></label>` : ''}
      </div>
      ${blocEleves()}
      <div class="champ"><span>Intervenants</span><div class="puces-eleves">
        <label class="puce-eleve ${c.coordo ? 'actif' : ''}"><input type="checkbox" data-coordo ${c.coordo ? 'checked' : ''}>${esc(u.coordo.nom)}</label>
        ${u.aesh.map((a) => `<label class="puce-eleve ${c.aesh.includes(a.id) ? 'actif' : ''}"><input type="checkbox" data-aesh="${a.id}" ${c.aesh.includes(a.id) ? 'checked' : ''}>${esc(a.nom)}</label>`).join('')}
      </div></div>
      <label class="champ"><span>Contenu / objet (facultatif)</span><input data-c="objet" value="${esc(c.objet)}" placeholder="Lecture — groupe de besoin, co-intervention maths…"></label>
      <fieldset class="ulis-pictos"><legend>Pictogrammes du créneau · plusieurs choix possibles</legend>
        <div class="ulis-choix-pictos">${bibliothequePictos(u).map((picto) => `<button type="button" data-picto="${esc(picto.id)}" class="${pictosChoisis(c, u).includes(picto.id) ? 'actif' : ''}" aria-pressed="${pictosChoisis(c, u).includes(picto.id)}" title="${esc(picto.nom)}"><img src="${esc(picto.id === 'enseignant' && imageSure(u.coordo.image) ? u.coordo.image : picto.src)}" alt=""><span>${esc(picto.nom)}</span></button>`).join('')}</div>
        <div class="ligne-champs"><label class="champ"><span>Importer une image (PNG, JPEG, WebP · 5 Mo max.)</span><input type="file" accept="image/png,image/jpeg,image/webp" data-import-picto></label>
          ${c.image && imageSure(c.image) ? `<img class="ulis-picto-personnel" src="${esc(c.image)}" alt="Pictogramme importé">` : ''}
          <button type="button" class="btn" data-reset-pictos="aucun">Sans pictogramme</button><button type="button" class="btn" data-reset-pictos="auto">Pictogrammes par défaut</button></div>
        <p class="note">Les boutons cochés correspondent à tes choix explicites : ils apparaissent dans toutes les vues du modèle PowerPoint. Le calendrier élève dispose aussi de pictogrammes et de photos automatiques. La bibliothèque se gère dans les paramètres ULIS et se synchronise avec le carnet dans Drive.</p>
        <p class="note" data-import-etat role="status">${importEnCours ? 'Import en cours…' : ''}</p>
      </fieldset>

      <div class="champ"><span>Disponibilités de la semaine pour cette sélection</span>
        <div class="dispos">${jours.map((j) => {
          const d = disponibilites(u, { jour: j, eleves: c.eleves, intervenantsIds: intervenants(c), type: c.type, p, sauf: c.id });
          const pos = (a, b) => `left:${((a - d0) / L) * 100}%;width:${((b - a) / L) * 100}%`;
          return `<div class="dispo-ligne"><span class="dispo-jour">${j.slice(0, 3)}.</span><div class="dispo-barre">
            ${d.libres.map((x) => `<button type="button" class="dispo-libre" style="${pos(x.debut, x.fin)}" data-libre="${j}|${x.debut}|${x.fin}" title="Libre ${hhmm(x.debut)}–${hhmm(x.fin)} : cliquer pour placer le créneau"></button>`).join('')}
            ${d.bloques.map((x) => `<span class="dispo-bloque dispo-${x.motif}" style="${pos(x.debut, x.fin)}" title="${esc(`${hhmm(x.debut)}–${hhmm(x.fin)} · ${x.raison}`)}"></span>`).join('')}
            ${j === c.jour ? `<span class="dispo-choix" style="${pos(Math.max(d0, min(c.debut)), Math.min(d1, min(c.fin)))}"></span>` : ''}
          </div></div>`;
        }).join('')}
        <div class="dispo-graduation"><span></span>${Array.from({ length: Math.floor(L / 60) + 1 }, (_, i) => `<i style="left:${((Math.ceil(d0 / 60) * 60 + i * 60 - d0) / L) * 100}%">${Math.ceil(d0 / 60) + i}h</i>`).join('')}</div></div>
        <p class="note">Vert : libre pour tous · rouge : EPS de la classe · gris : absence · violet : déjà occupé · hachuré : pause. Clique sur une zone verte pour y placer le créneau.</p>
      </div>
      ${mes.length ? `<ul class="avert-cr">${mes.map((x) => `<li class="${x.niveau}">${x.niveau === 'bloquant' ? '⛔' : '⚠'} ${esc(x.message)}</li>`).join('')}</ul>` : '<p class="ok-cr">✓ Aucun conflit pour ce créneau.</p>'}
      ${existant ? '' : `<fieldset class="copier-vers"><legend>Créer aussi le même créneau le</legend>${jours.map((j) => `<label><input type="checkbox" data-copie="${j}"> ${j}</label>`).join('')}</fieldset>`}
      <div class="modale-pied">
        ${existant ? `<div class="boutons"><button type="button" class="btn btn-danger" data-suppr-cr>${icone('poubelle', 15)} Supprimer</button><button type="button" class="btn" data-dupliquer-cr>${icone('copier', 15)} Dupliquer</button></div>` : '<span></span>'}
        <button type="button" class="btn btn-primaire" data-enregistrer-cr>Enregistrer${mes.some((x) => x.niveau === 'bloquant') ? ' malgré tout' : ''}</button>
      </div>`;
  };

  modale({
    titre: existant ? 'Modifier le créneau' : 'Nouveau créneau',
    large: true,
    contenu: '<div class="form-cr"></div>',
    onMonte(racine, fermer) {
      const zone = racine.querySelector('.form-cr');
      const redessiner = () => { const y = racine.parentElement.scrollTop; zone.innerHTML = contenu(); racine.parentElement.scrollTop = y; };
      redessiner();
      zone.addEventListener('change', async (e) => {
        const el = e.target;
        if ('importPicto' in el.dataset) {
          if (!el.files[0] || importEnCours) return;
          importEnCours = true;
          zone.querySelector('[data-enregistrer-cr]').disabled = true;
          zone.querySelector('[data-import-etat]').textContent = 'Import en cours…';
          try {
            const src = await importerPicto(el.files[0]);
            if (JSON.stringify(etat).length + src.length > 2000000) throw new Error('La sauvegarde locale est presque pleine. Retire quelques images avant d’en ajouter.');
            c.image = src; c.picto = ''; c.pictos ??= [];
          } catch (err) { toast(err.message, 'erreur'); }
          finally { importEnCours = false; redessiner(); }
          return;
        }
        if (el.dataset.c === 'objet') { c.objet = el.value; return; } // texte libre : pas de redessin (garde le clic suivant)
        if (el.dataset.c) c[el.dataset.c] = el.value || (el.dataset.c === 'classeId' ? null : el.value);
        if (el.dataset.eleve) {
          c.eleves = el.checked ? [...c.eleves, el.dataset.eleve] : c.eleves.filter((x) => x !== el.dataset.eleve);
          if (c.type === 'CR' && !c.classeId) { const cls = [...new Set(c.eleves.map((id) => u.eleves.find((x) => x.id === id)?.classeId))]; if (cls.length === 1) c.classeId = cls[0]; }
        }
        if ('coordo' in el.dataset) c.coordo = el.checked;
        if (el.dataset.aesh) c.aesh = el.checked ? [...c.aesh, el.dataset.aesh] : c.aesh.filter((x) => x !== el.dataset.aesh);
        if (el.dataset.copie) return;
        redessiner();
      });
      zone.addEventListener('input', (e) => { if (e.target.dataset.c === 'objet') c.objet = e.target.value; });
      zone.addEventListener('click', (e) => {
        const b = e.target.closest('button');
        if (!b) return;
        if (b.dataset.type) {
          c.type = b.dataset.type;
          if (c.type === 'CR') c.coordo = b.dataset.co === 'true';
          if (c.type === 'RU') { c.classeId = null; c.coordo = true; }
          if (c.type === 'SOIN') { c.classeId = null; c.coordo = false; c.aesh = []; }
          if (c.type === 'AESH') { c.coordo = false; if (!c.aesh.length && u.aesh[0]) c.aesh = [u.aesh[0].id]; }
          redessiner();
        }
        if ('picto' in b.dataset) {
          const ids = new Set(pictosChoisis(c, u)), id = b.dataset.picto;
          ids.has(id) ? ids.delete(id) : ids.add(id);
          if (id === 'enseignant' && c.coordo) c.sansPhoto = !ids.has(id);
          c.pictos = [...ids]; c.picto = ''; redessiner();
        }
        if ('resetPictos' in b.dataset) {
          c.picto = b.dataset.resetPictos === 'aucun' ? 'aucun' : ''; c.image = '';
          delete c.pictos; delete c.sansPhoto; redessiner();
        }
        if (b.dataset.choisirClasse) {
          // un clic sur la classe : lieu + élèves du dispositif de cette classe présents à ce moment
          const x = classesDisponibles(u, { jour: c.jour, debut: c.debut, fin: c.fin, p, sauf: c.id }).find((y) => y.classe.id === b.dataset.choisirClasse);
          c.classeId = x.classe.id;
          c.eleves = [...x.presents];
          redessiner();
        }
        if ('tousDispo' in b.dataset) { c.eleves = [...new Set([...c.eleves, ...derniersDispos])]; redessiner(); }
        if (b.dataset.libre) {
          const [j, a, f] = b.dataset.libre.split('|');
          const dureeVoulue = Math.max(15, min(c.fin) - min(c.debut));
          c.jour = j; c.debut = hhmm(Number(a)); c.fin = hhmm(Math.min(Number(f), Number(a) + dureeVoulue));
          redessiner();
        }
        if ('enregistrerCr' in b.dataset) {
          if (importEnCours) return;
          if (!c.eleves.length && c.type !== 'AESH') { toast('Choisis au moins un élève', 'erreur'); return; }
          if (min(c.fin) <= min(c.debut)) { toast('La fin doit être après le début', 'erreur'); return; }
          const copies = [...zone.querySelectorAll('[data-copie]:checked')].map((x) => x.dataset.copie).filter((j) => j !== c.jour);
          maj((s) => {
            const i = s.ulis.creneaux.findIndex((x) => x.id === c.id);
            if (i >= 0) s.ulis.creneaux[i] = c; else s.ulis.creneaux.push(c);
            for (const j of copies) s.ulis.creneaux.push({ ...JSON.parse(JSON.stringify(c)), id: uid(), jour: j });
          });
          fermer();
          const n = (conflits(U(), p).get(c.id) || []).filter((x) => x.niveau === 'bloquant').length;
          if (n) toast('Créneau enregistré avec un conflit à régler', 'erreur');
        }
        if ('supprCr' in b.dataset) { maj((s) => { s.ulis.creneaux = s.ulis.creneaux.filter((x) => x.id !== c.id); }); fermer(); toast('Créneau supprimé'); }
        if ('dupliquerCr' in b.dataset) { fermer(); editerCreneau(null, { ...c, eleves: [...c.eleves], aesh: [...c.aesh] }); }
      });
    },
  });
}

function copierPeriode() {
  const u = U();
  const p = u.periode;
  modale({
    titre: `Copier la période ${p}`,
    contenu: `<p class="note">${creneauxPeriode(u, p).length} créneau(x) à copier. Utile quand peu de choses changent d’une période à l’autre (nouveau cycle de piscine, élève qui arrive…).</p>
      <fieldset class="copier-vers"><legend>Vers</legend>${[1, 2, 3, 4, 5].filter((i) => i !== p).map((i) => `<label><input type="checkbox" value="${i}"> P${i} (${creneauxPeriode(u, i).length} créneaux)</label>`).join('')}</fieldset>
      <label class="interrupteur"><input type="checkbox" data-remplacer checked> Remplacer les créneaux déjà présents dans la période cible</label>
      <div class="modale-pied"><span></span><button class="btn btn-primaire" data-ok>Copier</button></div>`,
    onMonte(racine, fermer) {
      racine.querySelector('[data-ok]').addEventListener('click', () => {
        const cibles = [...racine.querySelectorAll('fieldset input:checked')].map((x) => Number(x.value));
        if (!cibles.length) { toast('Choisis au moins une période', 'erreur'); return; }
        const remplacer = racine.querySelector('[data-remplacer]').checked;
        maj((s) => {
          for (const t of cibles) {
            if (remplacer) s.ulis.creneaux = s.ulis.creneaux.filter((x) => x.periode !== t);
            s.ulis.creneaux.push(...creneauxPeriode(s.ulis, p).map((x) => ({ ...JSON.parse(JSON.stringify(x)), id: uid(), periode: t })));
          }
        });
        fermer();
        toast(`Copié vers ${cibles.map((t) => `P${t}`).join(', ')} — vérifie les EPS et les temps partiels de chaque période`, 'ok');
      });
    },
  });
}

function imprimer() {
  document.getElementById('impression').innerHTML = `<div class="ulis-modele-impression">${modeleSVG(modele(U(), vue()))}</div>`;
  document.body.classList.add('impression-paysage');
  window.print();
  setTimeout(() => document.body.classList.remove('impression-paysage'), 500);
}

// ───────────────────────── Paramètres ─────────────────────────
const choixPeriodes = (liste = [], att) => `<span class="mini-periodes" title="Périodes concernées (aucune cochée = toute l’année)">${[1, 2, 3, 4, 5].map((i) => `<label><input type="checkbox" ${att} data-p="${i}" ${liste.includes(i) ? 'checked' : ''}>P${i}</label>`).join('')}</span>`;
const selJour = (val, att) => `<select ${att}>${JOURS_ULIS.map((j) => `<option ${j === val ? 'selected' : ''}>${j}</option>`).join('')}</select>`;

function periodeEps(classe, u) {
  return PERIODES_EPS.includes(classe.periodeEpsAffichee) ? classe.periodeEpsAffichee : u.periode;
}

function rendreEps(classe, i, u) {
  const p = periodeEps(classe, u);
  const liste = sportsDePeriode(classe, p);
  const nom = esc(classe.nom || 'Classe');
  return `<div class="sports eps-par-periode">
    <div class="eps-entete"><h3>EPS · ${nom}</h3>
      <div class="segments eps-periodes" role="group" aria-label="Période EPS · ${nom}">
        ${PERIODES_EPS.map((n) => `<button type="button" data-eps-periode="${i}" data-p="${n}" class="${n === p ? 'actif' : ''}" aria-pressed="${n === p}" aria-label="EPS ${nom} · P${n}">P${n}<span class="eps-compte">${sportsDePeriode(classe, n).length}</span></button>`).join('')}
      </div>
    </div>
    <p class="note">Créneaux de P${p} uniquement. Les horaires des autres périodes sont conservés.</p>
    ${liste.length ? liste.map(({ sport: s, index: k }) => `<div class="ligne-param sport">
      <span class="badge-sport">P${p}</span>
      ${selJour(s.jour, `data-sport="${i}|${k}" data-eps-p="${p}" data-k="jour" aria-label="Jour EPS ${nom} P${p}"`)}
      <input type="time" data-sport="${i}|${k}" data-eps-p="${p}" data-k="debut" value="${esc(s.debut)}" aria-label="Début EPS ${nom} P${p}"><span>→</span>
      <input type="time" data-sport="${i}|${k}" data-eps-p="${p}" data-k="fin" value="${esc(s.fin)}" aria-label="Fin EPS ${nom} P${p}">
      <input class="lp-court" data-sport="${i}|${k}" data-eps-p="${p}" data-k="libelle" value="${esc(s.libelle || 'EPS')}" aria-label="Activité EPS ${nom} P${p}">
      <button class="btn-icone btn-danger-ico" data-suppr-sport="${i}|${k}" data-eps-p="${p}" aria-label="Supprimer ce créneau EPS de ${nom} en P${p}">${icone('poubelle', 15)}</button>
    </div>`).join('') : `<p class="eps-vide">Aucun créneau d’EPS en P${p} pour cette classe.</p>`}
    <button class="btn btn-mini" data-ajout-sport="${i}" data-eps-p="${p}">${icone('plus', 14)} Ajouter un créneau EPS en P${p}</button>
  </div>`;
}

function reglagePhoto(role, id, src, libelle) {
  const defaut = sourcePicto(role === 'coordo' ? 'enseignant' : role === 'aesh' ? 'accompagnement' : 'classe');
  return `<div class="ulis-photo-reglage">
    <img src="${esc(imageSure(src) ? src : defaut)}" alt="${esc(libelle)}">
    <label class="champ"><span>${esc(libelle)}</span><input type="file" accept="image/png,image/jpeg,image/webp" data-photo-role="${role}" data-photo-id="${esc(id)}"></label>
    ${imageSure(src) ? `<button type="button" class="btn btn-mini" data-photo-retirer="${role}" data-photo-id="${esc(id)}">${role === 'coordo' ? 'Reprendre la photo du modèle' : 'Retirer la photo'}</button>` : ''}
    <span class="note" role="status" data-photo-statut></span>
  </div>`;
}

function ciblePhoto(u, role, id) {
  return role === 'coordo' ? { objet: u.coordo, cle: 'image' } : role === 'aesh' ? { objet: u.aesh.find((a) => a.id === id), cle: 'image' }
    : role === 'classe' ? { objet: u.classes.find((cl) => cl.id === id), cle: 'imageEnseignant' } : {};
}

function reglagePalette(u, mode, titre) {
  const palette = paletteUlis(u, mode);
  return `<fieldset class="ulis-palette"><legend>${titre}</legend>
    ${Object.entries(COULEURS_ULIS).filter(([cle]) => mode === 'eleve' || cle !== 'ABSENCE').map(([cle, s]) => `
      <div class="ulis-couleur-reglage">
        <label><input type="color" aria-label="${titre} · ${esc(s.libelle)}" data-palette="${mode}" data-couleur="${cle}" value="${palette[cle]}"><span>${esc(s.libelle)}</span></label>
        <input type="text" class="ulis-code-couleur" aria-label="Code couleur ${titre} · ${esc(s.libelle)}" data-palette="${mode}" data-couleur="${cle}" value="${palette[cle]}" maxlength="7" pattern="#[0-9A-Fa-f]{6}" spellcheck="false">
      </div>`).join('')}
    <button type="button" class="btn" data-reset-palette="${mode}">Rétablir les couleurs du modèle · ${titre}</button>
  </fieldset>`;
}

function rendreParametres() {
  const u = U();
  return `
  <div class="entete-page">
    <div><p class="surtitre">Dispositif ULIS</p><h1>Paramètres de l’emploi du temps</h1></div>
    <div class="nav-date"><a class="btn btn-primaire" href="#/edt/ulis">${icone('calendrier', 16)} Retour à l’emploi du temps</a></div>
  </div>
  <div class="param-ulis">
    ${renduBibliotheque(u)}
    <section class="carte">
      <h2>Couleurs des emplois du temps</h2>
      <p class="note">Deux palettes indépendantes, communes à toutes les périodes. Choisis une couleur ou saisis son code hexadécimal. Les choix sont enregistrés automatiquement et repris dans l’aperçu, l’impression et les exports PDF/PPTX de la vue correspondante.</p>
      <div class="ulis-palettes">${reglagePalette(u, 'coordo', 'Coordonnateur')}${reglagePalette(u, 'eleve', 'Élèves')}</div>
    </section>
    <section class="carte">
      <h2>Dispositif</h2>
      <p class="note">La trame PowerPoint prévoit : accueil 8h20–8h30, activités 8h30–10h et 10h15–11h30, pause méridienne 11h30–13h20, accueil 13h20–13h30, activités 13h30–14h, 14h–15h et 15h15–16h30. Les récréations et la pause restent modifiables ci-dessous.</p>
      <button class="btn" data-horaires-modele>Appliquer les horaires du PowerPoint</button>
      <div class="ligne-champs">
        <label class="champ"><span>Site du dispositif (salle ULIS)</span><input data-u="site" value="${esc(u.site)}"></label>
        <label class="champ"><span>Début de journée</span><input type="time" data-u="journee.debut" value="${u.journee.debut}"></label>
        <label class="champ"><span>Fin de journée</span><input type="time" data-u="journee.fin" value="${u.journee.fin}"></label>
        <label class="champ"><span>Trajet entre sites (min)</span><input type="number" min="0" data-u="trajet" value="${u.trajet}"></label>
      </div>
      <fieldset class="jours-classe"><legend>Jours</legend>${JOURS_ULIS.map((j) => `<label><input type="checkbox" data-jour-ulis="${j}" ${u.jours.includes(j) ? 'checked' : ''}> ${j}</label>`).join('')}</fieldset>
      <h3>Pauses</h3>
      ${(u.pauses || []).map((pz, i) => `<div class="ligne-param"><input data-pause="${i}" data-k="libelle" value="${esc(pz.libelle || '')}" placeholder="Récréation"><input type="time" data-pause="${i}" data-k="debut" value="${pz.debut}"><span>→</span><input type="time" data-pause="${i}" data-k="fin" value="${pz.fin}"><button class="btn-icone btn-danger-ico" data-suppr-pause="${i}" aria-label="Supprimer">${icone('poubelle', 15)}</button></div>`).join('')}
      <button class="btn" data-ajout-pause>${icone('plus', 15)} Pause</button>
    </section>

    <section class="carte">
      <h2>Intervenants</h2>
      <p class="note">Photos pour les calendriers élèves : PNG, JPEG ou WebP, 5 Mo maximum. Elles sont ajoutées aux créneaux concernés, conservées sur cet ordinateur et dans les sauvegardes JSON. Pour le coordonnateur, la photo du PowerPoint est proposée par défaut.</p>
      <div class="ligne-param"><strong class="lp-titre">Coordonnateur·rice</strong><input data-u="coordo.nom" value="${esc(u.coordo.nom)}"><label class="lp-quot">Quotité <input type="number" min="0" step="0.5" data-u="coordo.quotite" value="${(u.coordo.quotite || 0) / 60}"> h/sem.</label></div>
      ${reglagePhoto('coordo', '', u.coordo.image, 'Photo du coordonnateur')}
      ${u.aesh.map((a, i) => `<div class="ligne-param"><strong class="lp-titre">AESH ${i + 1}</strong><input data-aesh-i="${i}" data-k="nom" value="${esc(a.nom)}"><label class="lp-quot">Quotité <input type="number" min="0" step="0.5" data-aesh-i="${i}" data-k="quotite" value="${(a.quotite || 0) / 60}"> h/sem.</label><button class="btn-icone btn-danger-ico" data-suppr-aesh="${i}" aria-label="Supprimer">${icone('poubelle', 15)}</button></div>${reglagePhoto('aesh', a.id, a.image, `Photo de l’AESH ${i + 1}`)}`).join('')}
      <button class="btn" data-ajout-aesh>${icone('plus', 15)} AESH</button>
    </section>

    <section class="carte">
      <h2>Classes de référence et créneaux de sport</h2>
      <p class="note">Choisis P1 à P5 pour chaque classe, puis règle ses créneaux d’EPS ou de piscine. Ajouter, modifier ou supprimer un créneau ne concerne que la période affichée. Les anciens créneaux sont repris dans les périodes auxquelles ils étaient affectés. Pendant ces plages, un élève ne peut pas être pris en charge en regroupement ULIS.</p>
      ${u.classes.map((cl, i) => `<div class="bloc-classe">
        <div class="ligne-param"><input class="lp-nom" data-classe-i="${i}" data-k="nom" value="${esc(cl.nom)}" placeholder="CE1 B"><input data-classe-i="${i}" data-k="enseignant" value="${esc(cl.enseignant || '')}" placeholder="Enseignant·e"><select data-classe-i="${i}" data-k="niveau">${['', 'CP', 'CE1', 'CE2', 'CM1', 'CM2'].map((n) => `<option ${n === cl.niveau ? 'selected' : ''}>${n}</option>`).join('')}</select><input data-classe-i="${i}" data-k="site" value="${esc(cl.site || '')}" placeholder="Site"><button class="btn-icone btn-danger-ico" data-suppr-classe="${i}" aria-label="Supprimer la classe">${icone('poubelle', 15)}</button></div>
        ${reglagePhoto('classe', cl.id, cl.imageEnseignant, `Photo de l’enseignant · ${cl.nom}`)}
        ${rendreEps(cl, i, u)}
      </div>`).join('')}
      <button class="btn" data-ajout-classe>${icone('plus', 15)} Classe de référence</button>
    </section>

    <section class="carte">
      <h2>Élèves du dispositif</h2>
      <p class="note">Ce sont les mêmes élèves que dans l’onglet <a href="#/eleves">Élèves</a> (profil, carnet de suivi). Prénom ou initiales : ces informations restent sur cet ordinateur et ne sont jamais envoyées à Albert.</p>
      ${u.eleves.map((e, i) => `<div class="bloc-eleve">
        <div class="ligne-param"><input class="lp-nom" data-eleve-i="${i}" data-k="prenom" value="${esc(e.prenom)}" placeholder="Prénom"><select data-eleve-i="${i}" data-k="classeId"><option value="">Classe de référence…</option>${u.classes.map((cl) => `<option value="${cl.id}" ${cl.id === e.classeId ? 'selected' : ''}>${esc(cl.nom)}</option>`).join('')}</select>
          <label class="interrupteur"><input type="checkbox" data-tp="${i}" ${e.tempsPartiel ? 'checked' : ''}> Temps partiel</label>
          <a class="btn btn-mini" href="#/eleves/${e.id}">Fiche</a><button class="btn-icone btn-danger-ico" data-suppr-eleve="${i}" aria-label="Retirer l’élève du dispositif">${icone('poubelle', 15)}</button></div>
        ${e.tempsPartiel ? `<div class="sports"><p class="note">Présences à l’école (hors de ces plages, l’élève est absent) :</p>${(e.presences || []).map((pr, k) => `<div class="ligne-param sport">
          <span class="badge-presence">présent</span>${selJour(pr.jour, `data-pres="${i}|${k}" data-k="jour"`)}<input type="time" data-pres="${i}|${k}" data-k="debut" value="${pr.debut}"><span>→</span><input type="time" data-pres="${i}|${k}" data-k="fin" value="${pr.fin}">${choixPeriodes(pr.periodes, `data-pres-p="${i}|${k}"`)}
          <button class="btn-icone btn-danger-ico" data-suppr-pres="${i}|${k}" aria-label="Supprimer">${icone('poubelle', 15)}</button></div>`).join('')}
          <button class="btn btn-mini" data-ajout-pres="${i}">${icone('plus', 14)} Plage de présence</button></div>` : ''}
      </div>`).join('')}
      <button class="btn" data-ajout-eleve>${icone('plus', 15)} Élève</button>
    </section>

    <section class="carte">
      <h2>Données</h2>
      <div class="boutons"><button class="btn" data-exemple>Charger l’exemple</button><button class="btn btn-danger" data-vider-ulis>Effacer l’emploi du temps ULIS</button></div>
    </section>
  </div>`;
}

function brancherParametres(racine) {
  brancherBibliotheque(racine);
  const silencieux = (fn) => maj((s) => fn(s.ulis), { rendu: false });
  const fort = (fn) => maj((s) => fn(s.ulis));
  const val = (el) => (el.type === 'number' ? Number(el.value) : el.value);
  const ul = (s) => s.eleves.filter((x) => x.ulis); // même ordre que l'affichage
  racine.addEventListener('change', async (e) => {
    const el = e.target, d = el.dataset;
    if (['coordo', 'eleve'].includes(d.palette) && Object.hasOwn(COULEURS_ULIS, d.couleur)) {
      const couleur = el.value.trim().toUpperCase();
      const valeur = couleurValide(couleur) ? couleur : paletteUlis(U(), d.palette)[d.couleur];
      el.closest('.ulis-couleur-reglage').querySelectorAll('input').forEach((input) => { input.value = valeur; });
      if (!couleurValide(couleur)) { toast('Utilise un code couleur comme #D9F2D0', 'erreur'); return; }
      silencieux((u) => { u.couleurs ??= {}; u.couleurs[d.palette] ??= {}; u.couleurs[d.palette][d.couleur] = couleur; });
      return;
    }
    if (d.photoRole) {
      if (!el.files[0] || el.disabled) return;
      const statut = el.closest('.ulis-photo-reglage').querySelector('[data-photo-statut]');
      el.disabled = true; statut.textContent = 'Import en cours…';
      try {
        const src = await importerPicto(el.files[0]);
        const cible = ciblePhoto(U(), d.photoRole, d.photoId);
        if (!cible.objet) throw new Error('Cet intervenant ou cette classe n’existe plus.');
        if (JSON.stringify(etat).length + src.length - (cible.objet[cible.cle]?.length || 0) > 2000000) throw new Error('La sauvegarde locale est presque pleine. Retire quelques images avant d’en ajouter.');
        fort((u) => { const { objet, cle } = ciblePhoto(u, d.photoRole, d.photoId); objet[cle] = src; });
        toast('Photo enregistrée pour les calendriers élèves', 'ok');
      } catch (err) { statut.textContent = err.message; el.value = ''; toast(err.message, 'erreur'); }
      finally { el.disabled = false; }
      return;
    }
    if (d.u) {
      const [a, b] = d.u.split('.');
      silencieux((u) => { const v = d.u.endsWith('quotite') ? Math.round(Number(el.value) * 60) : val(el); if (b) u[a][b] = v; else u[a] = v; });
    }
    if (d.jourUlis) fort((u) => { const set = new Set(u.jours); el.checked ? set.add(d.jourUlis) : set.delete(d.jourUlis); u.jours = JOURS_ULIS.filter((j) => set.has(j)); });
    if (d.pause !== undefined) silencieux((u) => { u.pauses[Number(d.pause)][d.k] = el.value; });
    if (d.aeshI !== undefined) silencieux((u) => { u.aesh[Number(d.aeshI)][d.k] = d.k === 'quotite' ? Math.round(Number(el.value) * 60) : el.value; });
    if (d.classeI !== undefined) silencieux((u) => { u.classes[Number(d.classeI)][d.k] = el.value; });
    if (d.sport) { const [i, k] = d.sport.split('|').map(Number); silencieux((u) => modifierSportPeriode(u.classes[i], k, Number(d.epsP), { [d.k]: el.value })); }
    if (d.eleveI !== undefined) maj((s) => { ul(s)[Number(d.eleveI)][d.k] = el.value; }, { rendu: false });
    if (d.tp !== undefined) maj((s) => { const e2 = ul(s)[Number(d.tp)]; e2.tempsPartiel = el.checked; if (el.checked && !e2.presences?.length) e2.presences = s.ulis.jours.map((j) => ({ id: uid(), jour: j, debut: s.ulis.journee.debut, fin: '12:00', periodes: [] })); });
    if (d.pres) { const [i, k] = d.pres.split('|').map(Number); maj((s) => { ul(s)[i].presences[k][d.k] = el.value; }, { rendu: false }); }
    if (d.presP) { const [i, k] = d.presP.split('|').map(Number); maj((s) => { const x = ul(s)[i].presences[k]; const set = new Set(x.periodes || []); el.checked ? set.add(Number(d.p)) : set.delete(Number(d.p)); x.periodes = [...set].sort(); }, { rendu: false }); }
  });
  racine.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const d = b.dataset;
    const ij = (x) => x.split('|').map(Number);
    if (['coordo', 'eleve'].includes(d.resetPalette)) {
      fort((u) => { if (u.couleurs) delete u.couleurs[d.resetPalette]; });
      toast('Couleurs du modèle rétablies pour cette palette', 'ok');
    }
    if (d.photoRetirer) fort((u) => { const { objet, cle } = ciblePhoto(u, d.photoRetirer, d.photoId); if (objet) delete objet[cle]; });
    if ('horairesModele' in d) {
      fort((u) => {
        u.journee = { debut: '08:20', fin: '16:30' };
        u.trame = TRAME_ULIS.map((r) => ({ ...r }));
        u.pauses = TRAME_ULIS.filter((r) => r.commun && r.libelle !== 'Accueil').map(({ debut, fin, libelle }) => ({ debut, fin, libelle }));
      });
      toast('Horaires du PowerPoint appliqués ; les créneaux existants sont conservés', 'ok');
    }
    if ('ajoutPause' in d) fort((u) => { u.pauses.push({ libelle: 'Récréation', debut: '10:15', fin: '10:30' }); });
    if (d.supprPause) fort((u) => { u.pauses.splice(Number(d.supprPause), 1); });
    if ('ajoutAesh' in d) fort((u) => { u.aesh.push({ id: uid(), nom: `AESH ${u.aesh.length + 1}`, quotite: 0 }); });
    if (d.supprAesh && confirm('Retirer cette AESH ? Elle sera retirée des créneaux.')) fort((u) => { const [a] = u.aesh.splice(Number(d.supprAesh), 1); u.creneaux.forEach((c) => { c.aesh = (c.aesh || []).filter((x) => x !== a.id); }); });
    if ('ajoutClasse' in d) fort((u) => { u.classes.push({ id: uid(), nom: `Classe ${u.classes.length + 1}`, enseignant: '', niveau: '', site: u.site, sport: [] }); });
    if (d.supprClasse && confirm('Supprimer cette classe de référence ?')) maj((s) => { const [cl] = s.ulis.classes.splice(Number(d.supprClasse), 1); s.eleves.forEach((x) => { if (x.classeId === cl.id) x.classeId = ''; }); });
    if (d.epsPeriode !== undefined) fort((u) => { u.classes[Number(d.epsPeriode)].periodeEpsAffichee = Number(d.p); });
    if (d.ajoutSport !== undefined) fort((u) => ajouterSportPeriode(u.classes[Number(d.ajoutSport)], Number(d.epsP), u.jours[0] || 'lundi'));
    if (d.supprSport) fort((u) => { const [i, k] = ij(d.supprSport); supprimerSportPeriode(u.classes[i], k, Number(d.epsP)); });
    if ('ajoutEleve' in d) maj((s) => { s.eleves.push(nouvelEleve({ prenom: `Élève ${ul(s).length + 1}`, ulis: true, classeId: s.ulis.classes[0]?.id || '', niveau: s.ulis.classes[0]?.niveau || '' })); });
    if (d.supprEleve && confirm('Retirer cet élève du dispositif ? Il est retiré des créneaux mais reste dans l’onglet Élèves, avec son carnet.')) maj((s) => { const el = ul(s)[Number(d.supprEleve)]; el.ulis = false; s.ulis.creneaux.forEach((c) => { c.eleves = (c.eleves || []).filter((x) => x !== el.id); }); });
    if (d.ajoutPres) maj((s) => { const e2 = ul(s)[Number(d.ajoutPres)]; e2.presences.push({ id: uid(), jour: s.ulis.jours[0], debut: s.ulis.journee.debut, fin: '12:00', periodes: [] }); });
    if (d.supprPres) maj((s) => { const [i, k] = ij(d.supprPres); ul(s)[i].presences.splice(k, 1); });
    if ('exemple' in d) charger();
    if ('viderUlis' in d && confirm('Effacer classes, AESH et créneaux du dispositif ULIS ? Les élèves (sauf ceux de l’exemple) restent dans l’onglet Élèves.')) {
      maj((s) => { s.ulis = ulisInitial(); delete s.ulis.eleves; s.eleves = s.eleves.filter((x) => !x.exemple); s.eleves.forEach((x) => { x.classeId = ''; }); });
      toast('Emploi du temps ULIS effacé');
    }
  });
}

function charger() {
  if (U().creneaux.length && !confirm('Remplacer l’emploi du temps ULIS actuel par l’exemple ?')) return;
  maj((s) => {
    const ex = exemple();
    const niveau = (e) => ex.classes.find((c) => c.id === e.classeId)?.niveau || '';
    s.eleves = s.eleves.filter((x) => !x.exemple);
    s.eleves.push(...ex.eleves.map((e) => normaliserEleve({ ...e, niveau: niveau(e), ulis: true, exemple: true })));
    delete ex.eleves;
    s.ulis = ex;
  });
  toast('Exemple chargé : deux créneaux impossibles y sont volontairement placés', 'ok');
}

// ───────────────────────── Point d'entrée ─────────────────────────
export function rendu([sous]) {
  return sous === 'parametres' ? rendreParametres() : rendreGrille();
}

export function brancher(racine, [sous]) {
  if (sous === 'parametres') { brancherParametres(racine); return; }
  racine.addEventListener('keydown', (e) => {
    if (e.target.matches('.ulis-zone') && ['Enter', ' '].includes(e.key)) { e.preventDefault(); e.target.dispatchEvent(new MouseEvent('click', { bubbles: true })); }
  });
  racine.addEventListener('click', (e) => {
    const zone = e.target.closest('.ulis-zone');
    if (zone) {
      if (zone.dataset.modeleCr) editerCreneau(U().creneaux.find((c) => c.id === zone.dataset.modeleCr));
      else editerCreneau(null, { jour: zone.dataset.modeleJour, debut: zone.dataset.debut, fin: zone.dataset.fin });
      return;
    }
    const b = e.target.closest('button');
    const piste = e.target.closest('.ug-piste');
    if (!b && piste) {
      // clic dans une zone vide : nouveau créneau d'une heure à cet endroit (arrondi au quart d'heure)
      const r = piste.getBoundingClientRect();
      const d0 = Math.min(min(U().journee.debut), ...creneauxVisibles(U(), vue(), U().periode).map((c) => min(c.debut)));
      const m = Math.round((d0 + (e.clientY - r.top) / PX) / 15) * 15;
      editerCreneau(null, { jour: piste.dataset.jour, debut: hhmm(m), fin: hhmm(m + 60) });
      return;
    }
    if (!b) return;
    const d = b.dataset;
    if (d.exportUlis) { void exporter(d.exportUlis); return; }
    if (d.affichage) maj((s) => { s.ulis.vue.affichage = d.affichage; });
    if (d.cr) editerCreneau(U().creneaux.find((c) => c.id === d.cr));
    if (d.periode) maj((s) => { s.ulis.periode = Number(d.periode); });
    if (d.mode) maj((s) => {
      const v = (s.ulis.vue ??= { mode: 'ensemble', id: '', contraintes: true });
      v.mode = d.mode;
      v.id = d.mode === 'aesh' ? s.ulis.aesh[0]?.id : d.mode === 'eleve' ? s.eleves.find((x) => x.ulis)?.id : d.mode === 'classe' ? s.ulis.classes[0]?.id : '';
    });
    if ('nouveauCr' in d) editerCreneau(null);
    if ('copierPeriode' in d) copierPeriode();
    if ('imprimerUlis' in d) imprimer();
    if ('exemple' in d) charger();
  });
  racine.addEventListener('change', (e) => {
    if ('vueId' in e.target.dataset) maj((s) => { s.ulis.vue.id = e.target.value; });
    if ('contraintes' in e.target.dataset) maj((s) => { s.ulis.vue.contraintes = e.target.checked; });
    if ('pictos' in e.target.dataset) maj((s) => { s.ulis.vue.pictos = e.target.checked; });
    if ('portee' in e.target.dataset) maj((s) => { s.ulis.vue.portee = e.target.value; });
  });
}
