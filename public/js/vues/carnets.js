// Carnets / Livrets : objectifs du projet individuel (domaines libres) suivis période par période,
// bilan de période avec brouillon rédigé par Albert à partir de données anonymisées, livret imprimable.

import { etat, maj, eleve } from '../store.js';
import { esc, toast } from '../util.js';
import { icone } from '../icones.js';
import { periodes, periodeProche } from '../periodes.js';
import { mettreEnForme } from '../api.js';
import {
  NIVEAUX, DOMAINES_SUIVI, nouvelObjectif, niveauObjectif, resumePeriode, parDomaine, etatBilan, nomComplet,
  donneesBilan, reinjecter,
} from '../eleves.js';

let per = periodeProche();
let filtre = 'suivis';
const propositions = new Map(); // `${id}|${p}` → { etat, texte, modele, message }
const court = (d) => new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }).replace('.', '');
const nomClasseRef = (id) => etat.ulis.classes.find((c) => c.id === id)?.nom || '';
const ETATS = { vide: ['Bilan à faire', ''], notes: ['Notes prises', 'etiquette-orange'], redige: ['Bilan rédigé', 'etiquette-orange'], valide: ['Bilan validé', 'etiquette-verte'] };
const suivi = (e) => e.ulis || e.dispositif || e.carnet.objectifs.length;

const segmentsPeriode = () => `<div class="segments" role="group" aria-label="Période">${[1, 2, 3, 4, 5].map((i) => `<button type="button" data-per="${i}" class="${i === per ? 'actif' : ''}">P${i}</button>`).join('')}</div>`;

function barre(e, p) {
  const r = resumePeriode(e, p);
  const total = r.reduce((a, b) => a + b, 0);
  if (!total) return '<span class="mini-niveaux vide"></span>';
  return `<span class="mini-niveaux" title="${NIVEAUX.map((x, i) => `${x.libelle} : ${r[i]}`).join('\n')}">${r.map((c, i) => (c ? `<i style="background:${NIVEAUX[i].couleur};flex:${c}"></i>` : '')).join('')}</span>`;
}

function legendeNiveaux() {
  return `<div class="leg-niveaux">${NIVEAUX.map((n) => `<span><b style="background:${n.couleur};color:${n.texte}">${n.court}</b>${n.libelle}</span>`).join('')}</div>`;
}

// ───────────────────────── Vue d'ensemble ─────────────────────────
function rendreListe() {
  const liste = etat.eleves.filter((e) => (filtre === 'tous' ? true : suivi(e))).sort((a, b) => nomComplet(a).localeCompare(nomComplet(b), 'fr'));
  const pp = periodes()[per - 1];
  const faits = liste.filter((e) => etatBilan(e, per) === 'valide').length;
  return `
  <div class="entete-page">
    <div><p class="surtitre">Carnets / Livrets</p><h1>Projets individuels · Période ${per}${pp ? ` <small class="sous-titre">${court(pp.debut)} → ${court(pp.fin)}</small>` : ''}</h1></div>
    <div class="nav-date">${segmentsPeriode()}
      ${liste.length ? `<button class="btn" data-imprimer-tous>${icone('imprimer', 16)} Imprimer les livrets de P${per}</button>` : ''}</div>
  </div>
  ${etat.eleves.length ? `
  <div class="ug-barre">
    <div class="segments" role="group" aria-label="Élèves">${[['suivis', 'Élèves suivis (ULIS, plans)'], ['tous', 'Tous les élèves']].map(([k, l]) => `<button type="button" data-filtre="${k}" class="${filtre === k ? 'actif' : ''}">${l}</button>`).join('')}</div>
    ${liste.length ? `<span class="note">${faits} bilan${faits > 1 ? 's' : ''} validé${faits > 1 ? 's' : ''} sur ${liste.length}</span>` : ''}
  </div>
  ${legendeNiveaux()}
  <div class="cartes-carnets">${liste.map((e) => {
    const nb = e.carnet.objectifs.length;
    const [txt, cls] = ETATS[etatBilan(e, per)];
    return `<a class="carte carte-carnet" href="#/carnets/${e.id}">
      <span class="cc-nom"><strong>${esc(nomComplet(e))}</strong><small>${esc([e.niveau, e.ulis ? `ULIS${e.classeId ? ` · ${nomClasseRef(e.classeId)}` : ''}` : e.dispositif].filter(Boolean).join(' · '))}</small></span>
      ${barre(e, per)}
      <span class="cc-pied"><small>${nb ? `${nb} objectif${nb > 1 ? 's' : ''}` : 'Aucun objectif'}</small><span class="etiquette ${cls}">${txt}</span></span>
    </a>`;
  }).join('') || '<p class="note">Aucun élève suivi : coche « Élève du dispositif ULIS » ou choisis un plan (PPRE, PAP…) dans sa fiche, ou affiche tous les élèves.</p>'}</div>` : `
  <div class="vide-jour">${icone('carnet', 34)}<h2>Commence par la liste des élèves</h2>
    <p>Chaque élève suivi a un carnet : les objectifs de son projet individuel, classés par domaine, suivis période par période, et un bilan de période qu’Albert peut mettre en forme à partir de tes notes.</p>
    <a class="btn btn-primaire" href="#/eleves">${icone('eleves', 16)} Ouvrir les élèves</a></div>`}`;
}

// ───────────────────────── Carnet d'un élève ─────────────────────────
function carteObjectif(o) {
  const n = niveauObjectif(o, per);
  const s = o.suivi?.[per] || {};
  return `<div class="obj-carte" data-obj="${o.id}">
    <div class="obj-ligne">
      <input class="obj-libelle" data-o="${o.id}" data-k="libelle" value="${esc(o.libelle)}" placeholder="Objectif : ce que l’élève sera capable de faire" aria-label="Objectif">
      <span class="obj-frise" aria-label="Évolution sur l’année">${[1, 2, 3, 4, 5].map((i) => { const x = NIVEAUX[niveauObjectif(o, i)]; return `<button type="button" class="${i === per ? 'courant' : ''}" data-per="${i}" style="background:${x.couleur};color:${x.texte}" title="P${i} : ${x.libelle}${o.suivi?.[i]?.obs ? `\n${esc(o.suivi[i].obs)}` : ''}">${i === per ? `P${i}` : x.court}</button>`; }).join('')}</span>
      <button class="btn-icone btn-danger-ico" data-suppr-obj="${o.id}" aria-label="Supprimer l’objectif">${icone('poubelle', 15)}</button>
    </div>
    <div class="obj-ligne obj-details">
      <input class="obj-domaine" list="domaines-suivi" data-o="${o.id}" data-k="domaine" value="${esc(o.domaine)}" placeholder="Domaine" aria-label="Domaine">
      <input class="obj-critere" data-o="${o.id}" data-k="critere" value="${esc(o.critere)}" placeholder="Critère de réussite observable (ex. 8 mots sur 10, sans aide)" aria-label="Critère de réussite">
    </div>
    <div class="obj-ligne obj-suivi">
      <span class="obj-per">Période ${per}</span>
      <div class="niveaux-choix" role="group" aria-label="Niveau en période ${per}">${NIVEAUX.map((x) => `<button type="button" data-niv="${o.id}|${x.n}" class="${x.n === n ? 'actif' : ''}" style="--fond:${x.couleur};--txt:${x.texte}">${x.libelle}</button>`).join('')}</div>
      <label class="interrupteur" title="L’élève réinvestit cette compétence dans sa classe de référence"><input type="checkbox" data-transfert="${o.id}" ${s.transfert ? 'checked' : ''}> Réinvesti en classe</label>
    </div>
    <input class="obj-obs" data-obs="${o.id}" value="${esc(s.obs || '')}" placeholder="Observation de la période (facultatif)" aria-label="Observation">
  </div>`;
}

function rendreCarnet(id) {
  const e = eleve(id);
  if (!e) return `<div class="vide-jour"><h2>Élève introuvable</h2><a class="btn btn-primaire" href="#/carnets">Retour aux carnets</a></div>`;
  const b = e.carnet.bilans[per] || {};
  const prop = propositions.get(`${id}|${per}`);
  const obsPeriode = e.observations.filter((o) => o.periode === per).sort((a, c) => a.date.localeCompare(c.date));
  const groupes = parDomaine(e.carnet.objectifs);
  const envoi = donneesBilan(e, per, etat.eleves);

  return `
  <nav class="fil"><a href="#/carnets">Carnets / Livrets</a> › <span>${esc(nomComplet(e))}</span></nav>
  <div class="entete-page">
    <div><p class="surtitre">Carnet de suivi du projet individuel</p><h1>${esc(nomComplet(e))} <small class="sous-titre">${esc([e.niveau, e.ulis ? `ULIS${e.classeId ? ` · ${nomClasseRef(e.classeId)}` : ''}` : e.dispositif].filter(Boolean).join(' · '))}</small></h1></div>
    <div class="nav-date">${segmentsPeriode()}
      <a class="btn" href="#/eleves/${e.id}">${icone('eleves', 15)} Fiche</a>
      <button class="btn" data-imprimer>${icone('imprimer', 16)} Livret P${per}</button></div>
  </div>
  <datalist id="domaines-suivi">${[...new Set([...DOMAINES_SUIVI, ...e.carnet.objectifs.map((o) => o.domaine).filter(Boolean)])].map((d) => `<option value="${esc(d)}">`).join('')}</datalist>

  <section class="bloc-carnet">
    <div class="titre-section"><h2>Objectifs du projet individuel</h2><button class="btn btn-primaire" data-ajout-obj>${icone('plus', 15)} Objectif</button></div>
    ${legendeNiveaux()}
    ${groupes.length ? groupes.map((g) => `<div class="groupe-domaine"><h3>${esc(g.domaine)} <small>${g.liste.length}</small></h3>${g.liste.map(carteObjectif).join('')}</div>`).join('') : `
      <div class="carte vide-objectifs"><p>Aucun objectif. Un objectif par ligne, formulé comme un comportement observable, avec son domaine (libre) et un critère de réussite. Tu le positionnes ensuite à chaque période.</p>
      <div class="puces-eleves">${DOMAINES_SUIVI.slice(0, 8).map((d) => `<button type="button" class="puce-eleve" data-ajout-obj="${esc(d)}">${icone('plus', 13)} ${esc(d)}</button>`).join('')}</div></div>`}
  </section>

  <section class="bloc-carnet">
    <div class="titre-section"><h2>Bilan de la période ${per}</h2><span class="etiquette ${ETATS[etatBilan(e, per)][1]}">${ETATS[etatBilan(e, per)][0]}</span></div>
    <div class="bilan-grille">
      <div class="carte">
        <label class="champ"><span>Mes notes pour le bilan</span><small class="aide">En vrac : progrès, ce qui résiste, ce qui aide, ce qu’on vise ensuite.</small><textarea rows="6" data-bilan="notes">${esc(b.notes || '')}</textarea></label>
        ${obsPeriode.length ? `<p class="lbl-obs">Observations de la période (fiche élève)</p><ul class="liste-obs compacte">${obsPeriode.map((o) => `<li><span class="obs-date">${esc(court(o.date))}</span><span class="obs-texte">${esc(o.texte)}</span></li>`).join('')}</ul>` : `<p class="note">Aucune observation datée en période ${per}. <a href="#/eleves/${e.id}">En ajouter depuis la fiche</a>.</p>`}
        <div class="redaction-albert">
          <button class="btn btn-ia" data-albert ${prop?.etat === 'chargement' ? 'disabled' : ''}>${icone('etincelle', 15)} Brouillon avec Albert</button>
          <details class="envoi"><summary>${icone('verrou', 13)} Ce qui sera envoyé</summary>
            <p class="note">Objectifs, niveaux, observations et notes de la période. Les prénoms et noms de tous les élèves sont remplacés (« [PRÉNOM] », « un camarade ») ; aucune information de la fiche (profil, partenaires, plan) n’est transmise.</p>
            <pre>${esc(JSON.stringify(envoi, null, 2))}</pre></details>
        </div>
        ${prop ? `<div class="redaction">${prop.etat === 'chargement' ? '<div class="panneau-ia chargement" role="status"><span class="spinner"></span>Albert rédige un brouillon à partir du suivi…</div>'
          : prop.etat === 'erreur' ? `<div class="panneau-ia erreur">${esc(prop.message)} <button class="btn-lien" data-ignorer>Fermer</button></div>`
          : `<p class="redaction-titre">${icone('etincelle', 14)} Proposition d’Albert <small>${esc(prop.modele || '')}</small></p><div class="apercu-redac pre">${esc(prop.texte)}</div>
             <div class="panneau-actions"><button class="btn" data-ignorer>Ignorer</button><button class="btn" data-ajouter-suite>Ajouter à la suite</button><button class="btn btn-primaire" data-utiliser>${icone('coche', 15)} ${b.texte?.trim() ? 'Remplacer le bilan' : 'Utiliser'}</button></div>`}</div>` : ''}
      </div>
      <div class="carte">
        <label class="champ"><span>Bilan (texte du livret)</span><textarea rows="14" data-bilan="texte" placeholder="Rédige ici, ou pars du brouillon d’Albert : c’est toujours toi qui valides.">${esc(b.texte || '')}</textarea></label>
        <label class="interrupteur"><input type="checkbox" data-valide ${b.valide ? 'checked' : ''}> Bilan validé${b.valide && b.dateValidation ? ` le ${esc(court(b.dateValidation))}` : ''}</label>
      </div>
    </div>
  </section>`;
}

// ───────────────────────── Impression du livret ─────────────────────────
function livret(e, p) {
  const pp = periodes()[p - 1];
  const b = e.carnet.bilans[p] || {};
  const cel = (o, i) => { const x = NIVEAUX[niveauObjectif(o, i)]; return `<td class="niv ${i === p ? 'courante' : ''}" style="background:${x.couleur};color:${x.texte}">${i <= p ? x.court : ''}</td>`; };
  return `<article class="livret">
    <header><p class="lv-sur">Livret de suivi du projet individuel · ${esc(etat.reglages.annee)}</p>
      <h1>${esc(nomComplet(e))}</h1>
      <p>${esc([e.niveau, e.ulis ? `ULIS école${e.classeId ? ` · classe de référence ${nomClasseRef(e.classeId)}` : ''}` : e.dispositif].filter(Boolean).join(' · '))} · Période ${p}${pp ? ` (${court(pp.debut)} → ${court(pp.fin)})` : ''}</p></header>
    ${e.carnet.objectifs.length ? `<table class="lv-table"><thead><tr><th>Domaine</th><th>Objectif</th>${[1, 2, 3, 4, 5].map((i) => `<th class="niv">P${i}</th>`).join('')}<th>Observation (P${p})</th></tr></thead>
      <tbody>${parDomaine(e.carnet.objectifs).map((g) => g.liste.map((o, k) => `<tr>${k === 0 ? `<td class="lv-dom" rowspan="${g.liste.length}">${esc(g.domaine)}</td>` : ''}<td><strong>${esc(o.libelle)}</strong>${o.critere ? `<br><small>${esc(o.critere)}</small>` : ''}${o.suivi?.[p]?.transfert ? '<br><small>✓ réinvesti en classe de référence</small>' : ''}</td>${[1, 2, 3, 4, 5].map((i) => cel(o, i)).join('')}<td><small>${esc(o.suivi?.[p]?.obs || '')}</small></td></tr>`).join('')).join('')}</tbody></table>
      <p class="lv-leg">${NIVEAUX.map((n) => `<b>${n.court}</b> ${n.libelle}`).join(' · ')}</p>` : ''}
    <h2>Bilan de la période ${p}</h2>
    <div class="lv-bilan pre">${esc(b.texte || '')}</div>
    <div class="lv-signatures"><div>Coordonnateur·rice ULIS</div><div>Enseignant·e de la classe de référence</div><div>Famille</div></div>
  </article>`;
}

function imprimer(liste, p) {
  document.getElementById('impression').innerHTML = liste.map((e) => livret(e, p)).join('');
  window.print();
}

// ───────────────────────── Branchements ─────────────────────────
export function rendu([id]) {
  return id ? rendreCarnet(id) : rendreListe();
}

async function brouillon(id, rerendre) {
  const e = eleve(id);
  const k = `${id}|${per}`;
  const p = per;
  propositions.set(k, { etat: 'chargement' });
  rerendre();
  const r = await mettreEnForme('bilan', donneesBilan(e, p, etat.eleves));
  if (!propositions.has(k)) return;
  propositions.set(k, r.erreur ? { etat: 'erreur', message: r.erreur } : { etat: 'resultat', texte: reinjecter(r.texte, e), modele: r.modele });
  rerendre();
}

export function brancher(racine, [id], rerendre) {
  racine.addEventListener('click', (ev) => {
    const b = ev.target.closest('button');
    if (!b) return;
    const d = b.dataset;
    if (d.per) { per = Number(d.per); rerendre(); return; }
    if (d.filtre) { filtre = d.filtre; rerendre(); }
    if ('imprimerTous' in d) imprimer(etat.eleves.filter((e) => (filtre === 'tous' ? true : suivi(e))), per);
    if (!id) return;
    const modif = (fn, rendu = true) => maj((s) => { const e = s.eleves.find((x) => x.id === id); if (e) fn(e); }, { rendu });
    if ('ajoutObj' in d) {
      const dernier = eleve(id).carnet.objectifs.at(-1)?.domaine || '';
      modif((e) => { e.carnet.objectifs.push(nouvelObjectif(d.ajoutObj || dernier)); });
      const champs = document.querySelectorAll('.obj-libelle');
      champs[champs.length - 1]?.focus();
    }
    if (d.supprObj && confirm('Supprimer cet objectif et son suivi ?')) modif((e) => { e.carnet.objectifs = e.carnet.objectifs.filter((o) => o.id !== d.supprObj); });
    if (d.niv) {
      const [oid, n] = d.niv.split('|');
      modif((e) => { const o = e.carnet.objectifs.find((x) => x.id === oid); o.suivi ??= {}; o.suivi[per] = { ...(o.suivi[per] || {}), niveau: Number(n) }; });
    }
    if ('imprimer' in d) imprimer([eleve(id)], per);
    if ('albert' in d) brouillon(id, rerendre);
    const k = `${id}|${per}`;
    if ('ignorer' in d) { propositions.delete(k); rerendre(); }
    if ('utiliser' in d || 'ajouterSuite' in d) {
      const t = propositions.get(k)?.texte || '';
      modif((e) => {
        const bl = (e.carnet.bilans[per] ??= {});
        bl.texte = 'utiliser' in d || !bl.texte?.trim() ? t : `${bl.texte.trim()}\n\n${t}`;
        bl.valide = false;
      }, false);
      propositions.delete(k);
      rerendre();
      toast('Brouillon repris : relis-le et ajuste-le avant de valider', 'ok');
    }
  });
  if (!id) return;
  const modif = (fn, rendu = false) => maj((s) => { const e = s.eleves.find((x) => x.id === id); if (e) fn(e); }, { rendu });
  racine.addEventListener('input', (ev) => {
    const el = ev.target, d = el.dataset;
    if (d.o) modif((e) => { e.carnet.objectifs.find((o) => o.id === d.o)[d.k] = el.value; });
    if (d.obs) modif((e) => { const o = e.carnet.objectifs.find((x) => x.id === d.obs); o.suivi ??= {}; o.suivi[per] = { ...(o.suivi[per] || {}), obs: el.value }; });
    if (d.bilan) modif((e) => { (e.carnet.bilans[per] ??= {})[d.bilan] = el.value; });
  });
  racine.addEventListener('change', (ev) => {
    const el = ev.target, d = el.dataset;
    if (d.transfert) modif((e) => { const o = e.carnet.objectifs.find((x) => x.id === d.transfert); o.suivi ??= {}; o.suivi[per] = { ...(o.suivi[per] || {}), transfert: el.checked }; });
    if ('valide' in d) modif((e) => { const bl = (e.carnet.bilans[per] ??= {}); bl.valide = el.checked; bl.dateValidation = el.checked ? new Date().toISOString().slice(0, 10) : ''; }, true);
    // pas de re-rendu ici : il avalerait le clic suivant (bouton Albert, niveau…) ; le regroupement suit au prochain rendu
  });
  // l'aperçu de l'envoi est recalculé à l'ouverture, pour refléter la dernière saisie
  racine.querySelector('details.envoi')?.addEventListener('toggle', (ev) => {
    if (ev.target.open) ev.target.querySelector('pre').textContent = JSON.stringify(donneesBilan(eleve(id), per, etat.eleves), null, 2);
  });
}
