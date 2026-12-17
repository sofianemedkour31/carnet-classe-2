// Cahier journal : la journée est construite à partir de l'emploi du temps ;
// chaque séance peut recevoir ses compétences du programme, suggérées par Albert puis validées par l'enseignant.

import { etat, maj, matiere, creneauxDuJour, seanceMutable, JOURS, ulisEtat } from '../store.js';
import { esc, isoDate, ajouterJours, nomJour, dateLongue, toast, duree, fmtDuree } from '../util.js';
import { icone } from '../icones.js';
import { suggererCompetences, referentiel } from '../api.js';
import { ouvrirRecherche } from './recherche.js';
import { estEnVacances, periodeDe } from '../periodes.js';
import { TYPES, nomIntervenant } from '../ulis.js';
import * as cointervention from './cointervention.js';

let REFMAP = null;
referentiel().then((r) => { REFMAP = new Map(r.items.map((i) => [i.id, i])); }).catch(() => {});

// Panneaux de suggestion ouverts (non persistés) : clé = date|creneau
const panneaux = new Map();
const cle = (date, id) => `${date}|${id}`;

// Deux cahiers journaux : celui de la classe (#/journal/AAAA-MM-JJ) et celui du coordonnateur ULIS
// (#/journal/ulis/AAAA-MM-JJ), construit à partir de l'emploi du temps du dispositif.
let mode = 'classe';
const valide = (d) => (/^\d{4}-\d{2}-\d{2}$/.test(d || '') ? d : isoDate());
const lireRoute = (params) => (params[0] === 'ulis' ? { mode: 'ulis', date: valide(params[1]) } : { mode: 'classe', date: valide(params[0]) });
const dateDe = (params) => lireRoute(params).date;
const lien = (date) => `#/journal/${mode === 'ulis' ? 'ulis/' : ''}${date}`;
const estUlis = (id) => String(id).startsWith('u-');

const NIVEAUX_REF = ['CP', 'CE1', 'CE2'];
function matiereParDefaut(objet = '') {
  const nom = /num|calc|probl|math|g[ée]om|mesur|nombre|op[ée]ration|monnaie|heure/i.test(objet) ? 'Mathématiques' : 'Français';
  return (etat.matieres.find((m) => m.nom === nom) || etat.matieres.find((m) => !m.pause))?.id;
}

/** Créneau du coordonnateur (emploi du temps ULIS) présenté comme un créneau du cahier journal. */
function creneauUlis(c, s) {
  const u = ulisEtat();
  const eleves = (c.eleves || []).map((id) => u.eleves.find((e) => e.id === id)).filter(Boolean);
  const classe = u.classes.find((x) => x.id === c.classeId);
  const niveaux = eleves.map((e) => e.niveau || u.classes.find((x) => x.id === e.classeId)?.niveau).filter((n) => NIVEAUX_REF.includes(n));
  const frequent = niveaux.sort((a, b) => niveaux.filter((x) => x === b).length - niveaux.filter((x) => x === a).length)[0];
  return {
    id: `u-${c.id}`, jour: c.jour, debut: c.debut, fin: c.fin,
    matiereId: s?.matiereId || matiereParDefaut(c.objet), intitule: c.objet,
    niveau: c.type === 'CR' && NIVEAUX_REF.includes(classe?.niveau) ? classe.niveau : frequent,
    ulis: {
      type: c.type, classe: classe?.nom || '', enseignant: classe?.enseignant || '',
      eleves: eleves.map((e) => e.prenom), elevesIds: eleves.map((e) => e.id),
      aesh: (c.aesh || []).map((id) => nomIntervenant(u, id)),
    },
  };
}

function lignesUlis(date) {
  const p = periodeDe(date);
  const jour = nomJour(date);
  const seances = etat.journal[date]?.seances || {};
  const u = etat.ulis;
  const lignes = (p ? u.creneaux.filter((c) => c.periode === p && c.jour === jour && c.coordo) : [])
    .map((c) => ({ creneau: creneauUlis(c, seances[`u-${c.id}`]), s: seances[`u-${c.id}`] }));
  for (const [id, s] of Object.entries(seances)) {
    if (estUlis(id) && !lignes.some((l) => l.creneau.id === id) && s.creneau && (s.titre || s.competences?.length || s.coint)) {
      lignes.push({ creneau: { id, jour, ...s.creneau, orphelin: true }, s });
    }
  }
  if (lignes.length) (u.pauses || []).forEach((pz, i) => lignes.push({ creneau: { id: `pause-${i}`, debut: pz.debut, fin: pz.fin, pauseUlis: pz.libelle || 'Pause' } }));
  return lignes.sort((a, b) => a.creneau.debut.localeCompare(b.creneau.debut));
}

function lignesDuJour(date) {
  if (mode === 'ulis') return lignesUlis(date);
  const jour = nomJour(date);
  const seances = etat.journal[date]?.seances || {};
  const lignes = creneauxDuJour(jour).map((c) => ({ creneau: c, s: seances[c.id] }));
  // Séances saisies sur un créneau supprimé depuis : on les garde visibles grâce à l'instantané
  for (const [id, s] of Object.entries(seances)) {
    if (!estUlis(id) && !lignes.some((l) => l.creneau.id === id) && s.creneau && (s.titre || s.competences?.length)) {
      lignes.push({ creneau: { id, jour, ...s.creneau, orphelin: true }, s });
    }
  }
  return lignes.sort((a, b) => a.creneau.debut.localeCompare(b.creneau.debut));
}

const libelleComp = (id) => REFMAP?.get(id);

function puce(id, date, cid) {
  const c = libelleComp(id);
  return `<li class="puce-comp" title="${esc(c ? `${c.sousDomaine} — ${c.source}` : id)}">
    <span class="puce-id">${esc(id)}</span><span class="puce-txt">${esc(c?.libelle || 'Compétence')}</span>
    <button class="puce-x" data-retirer="${esc(id)}" data-date="${date}" data-creneau="${cid}" aria-label="Retirer">✕</button></li>`;
}

function panneau(date, c) {
  const p = panneaux.get(cle(date, c.id));
  if (!p) return '';
  if (p.etat === 'chargement') {
    return `<div class="panneau-ia chargement" role="status"><span class="spinner"></span>Albert cherche dans les programmes ce qui correspond à cette séance…</div>`;
  }
  if (p.etat === 'erreur') {
    return `<div class="panneau-ia erreur">${esc(p.message)} <button class="btn-lien" data-fermer-panneau data-date="${date}" data-creneau="${c.id}">Fermer</button></div>`;
  }
  const r = p.res;
  const ligne = (it, coche) => `
    <label class="choix-comp">
      <input type="checkbox" data-cocher="${esc(it.id)}" data-date="${date}" data-creneau="${c.id}" ${coche ? 'checked' : ''}>
      <span><strong>${esc(it.libelle)}</strong>
        <small>${esc(it.niveau)} · ${esc(it.sousDomaine)} · <code>${esc(it.id)}</code>${it.aVerifier ? ' · <em title="Libellé repris d’une synthèse, à vérifier dans le BO">à vérifier</em>' : ''}</small>
        ${it.justification ? `<span class="justif">${esc(it.justification)}</span>` : ''}</span>
    </label>`;
  const mode = r.mode === 'albert'
    ? `<span class="badge badge-ia">${icone('etincelle', 13)} Albert · ${esc(r.modele || '')}</span>`
    : `<span class="badge badge-local">Mots-clés</span>`;
  return `<div class="panneau-ia">
    <div class="panneau-tete"><h4>Suggestions</h4>${mode}${r.raison ? `<span class="raison">${esc(r.raison)}</span>` : ''}</div>
    ${r.suggestions.length ? r.suggestions.map((it) => ligne(it, p.coches.has(it.id))).join('') : '<p class="vide">Aucune compétence du programme ne correspond clairement. Précise le titre ou choisis dans le programme.</p>'}
    ${r.precision ? `<p class="precision">${icone('info', 14)} ${esc(r.precision)}</p>` : ''}
    ${r.objectif ? `<label class="choix-obj"><input type="checkbox" data-cocher-obj data-date="${date}" data-creneau="${c.id}" ${p.prendreObjectif ? 'checked' : ''}><span>Objectif proposé : <strong>${esc(r.objectif)}</strong></span></label>` : ''}
    ${r.candidats?.length ? `<details class="autres"><summary>Autres pistes (${r.candidats.length})</summary>${r.candidats.map((it) => ligne(it, p.coches.has(it.id))).join('')}</details>` : ''}
    ${r.avertissements?.length ? `<ul class="avert">${r.avertissements.map((a) => `<li>${esc(a)}</li>`).join('')}</ul>` : ''}
    <div class="panneau-actions">
      <button class="btn" data-fermer-panneau data-date="${date}" data-creneau="${c.id}">Annuler</button>
      <button class="btn btn-primaire" data-appliquer data-date="${date}" data-creneau="${c.id}">${icone('coche', 16)} Appliquer</button>
    </div>
  </div>`;
}

function carteSeance(date, { creneau: c, s = {} }) {
  if (c.pauseUlis) return `<div class="ligne-pause"><span class="heure">${esc(c.debut)} – ${esc(c.fin)}</span><span>${esc(c.pauseUlis)}</span></div>`;
  const m = matiere(c.matiereId);
  const plage = `${esc(c.debut)}<span>${esc(c.fin)}</span>`;
  if (m.pause) {
    return `<div class="ligne-pause"><span class="heure">${esc(c.debut)} – ${esc(c.fin)}</span><span>${esc(m.nom)}</span></div>`;
  }
  const niveau = s.niveau || c.niveau || etat.reglages.niveau;
  const att = `data-date="${date}" data-creneau="${c.id}"`;
  const ouvert = s.deroulement || s.bilan || s.materiel;
  return `<article class="seance" style="--c:${m.couleur}">
    <div class="seance-heure">${plage}<small>${fmtDuree(duree(c))}</small></div>
    <div class="seance-corps">
      <div class="seance-tete">
        ${c.ulis ? `<span class="type-ulis" style="--fond:${TYPES[c.ulis.type].couleur};--bord:${TYPES[c.ulis.type].bord}">${TYPES[c.ulis.type].court}</span>
          <select class="select-matiere" data-champ="matiereId" ${att} aria-label="Discipline">${etat.matieres.filter((x) => !x.pause).map((x) => `<option value="${x.id}" ${x.id === c.matiereId ? 'selected' : ''}>${esc(x.nom)}</option>`).join('')}</select>`
          : `<span class="pastille">${esc(m.nom)}</span>`}
        ${c.intitule ? `<span class="intitule">${esc(c.intitule)}</span>` : ''}
        ${c.orphelin ? '<span class="badge badge-local">créneau retiré de l’emploi du temps</span>' : ''}
        ${s.ficheRef ? `<a class="lien-fiche" href="#/fiches/${esc(s.ficheRef.seqId)}/${esc(s.ficheRef.seanceId)}">${icone('fiche', 14)} Fiche de prep</a>` : ''}
        <label class="niveau-seance" title="Niveau visé pour cette séance (classes multi-niveaux, ULIS)">
          <select data-champ="niveau" ${att}>${['CP', 'CE1', 'CE2'].map((n) => `<option ${n === niveau ? 'selected' : ''}>${n}</option>`).join('')}</select>
        </label>
      </div>
      ${c.ulis ? `<p class="qui-ulis">${esc([c.ulis.type === 'CR' ? [c.ulis.classe, c.ulis.enseignant].filter(Boolean).join(' · ') : 'Regroupement dans le dispositif', c.ulis.eleves.join(', '), c.ulis.aesh.length ? `avec ${c.ulis.aesh.join(', ')}` : ''].filter(Boolean).join(' — '))}</p>` : ''}
      <input class="champ-titre" data-champ="titre" ${att} value="${esc(s.titre || '')}" placeholder="${c.ulis?.type === 'CR' ? 'Séance de la classe — ex. « Lire un texte documentaire »' : 'Titre de la séance — ex. « Problème : on cherche ce qu’il reste »'}" aria-label="Titre de la séance ${esc(m.nom)} ${esc(c.debut)}">
      <textarea class="champ-details" rows="1" data-champ="details" ${att} placeholder="Précisions pour l’IA (facultatif) : support, notion, type d’exercice…">${esc(s.details || '')}</textarea>

      <section class="bloc-comp" aria-label="Compétences visées">
        <div class="bloc-comp-tete">
          <h4>Compétences visées</h4>
          <div class="bloc-comp-actions">
            <button class="btn btn-ia" data-suggerer ${att} ${s.titre?.trim() ? '' : 'disabled'} title="${s.titre?.trim() ? 'Chercher dans les programmes' : 'Saisis d’abord un titre de séance'}">${icone('etincelle', 15)} Suggérer</button>
            <button class="btn" data-choisir ${att}>${icone('plus', 15)} Programme</button>
          </div>
        </div>
        ${s.competences?.length ? `<ul class="puces">${s.competences.map((id) => puce(id, date, c.id)).join('')}</ul>` : '<p class="aucune">Aucune compétence pour l’instant.</p>'}
        ${panneau(date, c)}
      </section>

      <label class="champ"><span>Objectif de la séance</span>
        <input data-champ="objectif" ${att} value="${esc(s.objectif || '')}" placeholder="Ce que les élèves doivent savoir faire à la fin de la séance"></label>
      ${c.ulis?.type === 'CR' ? cointervention.bloc(date, c, s) : ''}
      <details class="plus-champs" ${ouvert ? 'open' : ''}>
        <summary>Déroulement, matériel et bilan</summary>
        <label class="champ"><span>Déroulement</span><textarea rows="3" data-champ="deroulement" ${att} placeholder="Phases de la séance…">${esc(s.deroulement || '')}</textarea></label>
        <label class="champ"><span>Matériel</span><input data-champ="materiel" ${att} value="${esc(s.materiel || '')}"></label>
        <label class="champ"><span>Bilan / à reprendre</span><textarea rows="2" data-champ="bilan" ${att}>${esc(s.bilan || '')}</textarea></label>
      </details>
    </div>
  </article>`;
}

export function rendu(params) {
  ({ mode } = lireRoute(params));
  const date = dateDe(params);
  const jour = nomJour(date);
  const lignes = lignesDuJour(date);
  const utiles = lignes.filter((l) => !l.creneau.pauseUlis && !matiere(l.creneau.matiereId).pause);
  const avecUlis = etat.ulis.creneaux.length > 0 || mode === 'ulis';
  const p = periodeDe(date);
  const avecComp = utiles.filter((l) => l.s?.competences?.length).length;
  const avecTitreSansComp = utiles.filter((l) => l.s?.titre?.trim() && !l.s?.competences?.length).length;
  const classe = etat.reglages.joursClasse.includes(jour);

  return `
  <div class="entete-page">
    <div>
      <p class="surtitre">Cahier journal${mode === 'ulis' ? ' · Dispositif ULIS' : ''}</p>
      <h1>${esc(dateLongue(date))}${estEnVacances(date) ? '<span class="badge-vacances">vacances scolaires</span>' : ''}</h1>
    </div>
    <div class="nav-date">
      ${avecUlis ? `<div class="segments" role="group" aria-label="Cahier journal"><a class="seg-lien ${mode === 'classe' ? 'actif' : ''}" href="#/journal/${date}">Ma classe</a><a class="seg-lien ${mode === 'ulis' ? 'actif' : ''}" href="#/journal/ulis/${date}">Dispositif ULIS</a></div>` : ''}
      <a class="btn-icone" href="${lien(ajouterJours(date, -1))}" aria-label="Jour précédent">${icone('gauche')}</a>
      <input type="date" value="${date}" data-aller-date aria-label="Choisir une date">
      <a class="btn-icone" href="${lien(ajouterJours(date, 1))}" aria-label="Jour suivant">${icone('droite')}</a>
      ${date !== isoDate() ? `<a class="btn" href="${lien(isoDate())}">Aujourd’hui</a>` : ''}
    </div>
  </div>

  ${utiles.length ? `
  <div class="barre-jour">
    <p><strong>${utiles.length}</strong> séance${utiles.length > 1 ? 's' : ''} · <strong>${avecComp}</strong> avec compétences</p>
    <div class="barre-jour-actions">
      <button class="btn btn-ia" data-tout-suggerer data-date="${date}" ${avecTitreSansComp ? '' : 'disabled'} title="Lance la suggestion pour chaque séance titrée sans compétence">${icone('etincelle', 15)} Suggérer pour la journée${avecTitreSansComp ? ` (${avecTitreSansComp})` : ''}</button>
      <button class="btn" data-imprimer data-date="${date}">${icone('imprimer', 16)} Imprimer</button>
    </div>
  </div>
  <div class="liste-seances">${lignes.map((l) => carteSeance(date, l)).join('')}</div>`
  : mode === 'ulis' ? `<div class="vide-jour">
      ${icone('calendrier', 34)}
      <h2>${p ? `Aucun créneau du coordonnateur le ${esc(jour)} (période ${p})` : 'Vacances scolaires'}</h2>
      <p>Ce cahier journal se remplit à partir de l’emploi du temps du dispositif : regroupements (RU) et co-interventions en classe (CR) où le coordonnateur intervient.</p>
      <a class="btn btn-primaire" href="#/edt/ulis">${icone('calendrier', 16)} Ouvrir l’emploi du temps ULIS</a>
    </div>`
  : `<div class="vide-jour">
      ${icone('calendrier', 34)}
      <h2>${classe ? 'Aucun créneau ce jour-là' : `Pas de classe le ${esc(jour)}`}</h2>
      <p>Le cahier journal se remplit à partir de ton emploi du temps.</p>
      <a class="btn btn-primaire" href="#/edt">${icone('calendrier', 16)} Ouvrir l’emploi du temps</a>
    </div>`}`;
}

async function lancerSuggestion(date, cid, rerendre) {
  const lignes = lignesDuJour(date);
  const l = lignes.find((x) => x.creneau.id === cid);
  const s = l?.s;
  if (!s?.titre?.trim()) return;
  const k = cle(date, cid);
  panneaux.set(k, { etat: 'chargement' });
  rerendre();
  const m = matiere(l.creneau.matiereId);
  const res = await suggererCompetences({
    titre: s.titre,
    details: [l.creneau.intitule, s.details].filter(Boolean).join(' — '),
    matiere: m.nom,
    niveau: s.niveau || l.creneau.niveau || etat.reglages.niveau,
  });
  if (!panneaux.has(k)) return; // annulé entre-temps
  if (res.erreur) panneaux.set(k, { etat: 'erreur', message: res.erreur });
  else {
    panneaux.set(k, {
      etat: 'resultat', res,
      coches: new Set(res.mode === 'albert' ? res.suggestions.map((x) => x.id) : res.suggestions.slice(0, 1).map((x) => x.id)),
      prendreObjectif: Boolean(res.objectif) && !s.objectif,
    });
  }
  rerendre();
}

function imprimer(date) {
  const lignes = lignesDuJour(date);
  const ligne = ({ creneau: c, s = {} }) => {
    if (c.pauseUlis) return `<tr class="pause"><td>${esc(c.debut)} – ${esc(c.fin)}</td><td colspan="3">${esc(c.pauseUlis)}</td></tr>`;
    const m = matiere(c.matiereId);
    const k = c.ulis?.type === 'CR' && s.coint ? cointervention.coint(s) : null;
    if (m.pause) return `<tr class="pause"><td>${esc(c.debut)} – ${esc(c.fin)}</td><td colspan="3">${esc(m.nom)}</td></tr>`;
    const comps = (s.competences || []).map((id) => `<li>${esc(libelleComp(id)?.libelle || id)} <small>(${esc(id)})</small></li>`).join('');
    return `<tr>
      <td class="h">${esc(c.debut)}<br>${esc(c.fin)}</td>
      <td class="m" style="border-left:4px solid ${m.couleur}"><strong>${c.ulis ? `${TYPES[c.ulis.type].court} · ` : ''}${esc(m.nom)}</strong>${c.intitule ? `<br><span>${esc(c.intitule)}</span>` : ''}${c.ulis ? `<br><small>${esc([c.ulis.classe, c.ulis.eleves.join(', ')].filter(Boolean).join(' · '))}</small>` : ''}</td>
      <td><p class="t">${esc(s.titre || '')}</p>
        ${comps ? `<p class="lbl">Compétences visées</p><ul>${comps}</ul>` : ''}
        ${s.objectif ? `<p class="lbl">Objectif</p><p>${esc(s.objectif)}</p>` : ''}
        ${s.deroulement ? `<p class="lbl">Déroulement</p><p class="pre">${esc(s.deroulement)}</p>` : ''}
        ${s.materiel ? `<p class="lbl">Matériel</p><p>${esc(s.materiel)}</p>` : ''}
        ${k ? `<p class="lbl">Co-intervention${k.modalite ? ` · ${esc(k.modalite)}` : ''}${k.domaine ? ` · ${esc(k.domaine)}` : ''}</p>${k.texte.trim() ? `<p class="pre">${esc(k.texte)}</p>` : `${k.obstacles ? `<p><em>Obstacles :</em> ${esc(k.obstacles)}</p>` : ''}${Object.entries(cointervention.LEVIERS).filter(([x]) => k.leviers[x]?.length).map(([x, L]) => `<p><em>${L.titre} :</em> ${esc(k.leviers[x].join(' ; '))}</p>`).join('')}${k.outils ? `<p><em>En amont :</em> ${esc(k.outils)}</p>` : ''}`}` : ''}</td>
      <td class="b">${esc(s.bilan || '')}</td></tr>`;
  };
  document.getElementById('impression').innerHTML = `
    <header><h1>Cahier journal${mode === 'ulis' ? ' du dispositif ULIS' : ''} — ${esc(dateLongue(date))}</h1><p>${mode === 'ulis' ? `${esc(etat.ulis.coordo?.nom || 'Coordonnateur·rice')} · ${esc(etat.ulis.site || '')}` : `${esc(etat.reglages.classe)} · ${esc(etat.reglages.niveau)}`} · ${esc(etat.reglages.annee)}</p></header>
    <table><thead><tr><th>Horaire</th><th>Discipline</th><th>Séance</th><th>Bilan</th></tr></thead>
    <tbody>${lignes.map(ligne).join('')}</tbody></table>
    <footer>Compétences : programmes de français et de mathématiques du cycle 2 (BO n°41 du 31/10/2024).</footer>`;
  window.print();
}

export function brancher(racine, params, rerendre) {
  ({ mode } = lireRoute(params));
  const date = dateDe(params);
  if (!REFMAP) referentiel().then(() => setTimeout(rerendre, 0));

  const lire = (el) => ({ date: el.dataset.date, cid: el.dataset.creneau });
  const s0 = (cid) => etat.edt.creneaux.find((x) => x.id === cid);
  const snapshot = (e, d, cid) => {
    const s = seanceMutable(e, d, cid);
    if (estUlis(cid)) {
      const c = e.ulis.creneaux.find((x) => `u-${x.id}` === cid);
      if (c) { const { id, jour, ...instantane } = creneauUlis(c, s); s.creneau = instantane; }
      return s;
    }
    const c = etat.edt.creneaux.find((x) => x.id === cid);
    if (c) s.creneau = { debut: c.debut, fin: c.fin, matiereId: c.matiereId, intitule: c.intitule };
    return s;
  };
  const ligne = (d, cid) => lignesDuJour(d).find((l) => l.creneau.id === cid);
  cointervention.brancher(racine, { ligne, rerendre, snapshot, imprimerHTML: (html) => { document.getElementById('impression').innerHTML = html; window.print(); } });

  racine.addEventListener('input', (e) => {
    const el = e.target.closest('[data-champ]');
    if (!el) return;
    const { date: d, cid } = lire(el);
    const champ = el.dataset.champ;
    maj((s) => { snapshot(s, d, cid)[champ] = el.value; }, { rendu: false });
    if (champ === 'titre') {
      const btn = racine.querySelector(`[data-suggerer][data-creneau="${cid}"]`);
      if (btn) { btn.disabled = !el.value.trim(); btn.title = el.value.trim() ? 'Chercher dans les programmes' : 'Saisis d’abord un titre de séance'; }
    }
    if (el.tagName === 'TEXTAREA' && champ === 'details') { el.style.height = 'auto'; el.style.height = `${el.scrollHeight}px`; }
  });
  racine.addEventListener('change', (e) => {
    const el = e.target;
    if (el.matches('[data-champ="niveau"]')) {
      const { date: d, cid } = lire(el);
      const defaut = estUlis(cid) ? ligne(d, cid)?.creneau.niveau : s0(cid)?.niveau;
      maj((s) => { snapshot(s, d, cid).niveau = el.value === (defaut || s.reglages.niveau) ? undefined : el.value; }, { rendu: false });
    }
    if (el.matches('[data-champ="matiereId"]')) rerendre(); // couleur et domaines suivent la discipline
    if (el.matches('[data-aller-date]') && el.value) location.hash = lien(el.value);
    if (el.matches('[data-cocher]')) {
      const p = panneaux.get(cle(el.dataset.date, el.dataset.creneau));
      if (p) el.checked ? p.coches.add(el.dataset.cocher) : p.coches.delete(el.dataset.cocher);
    }
    if (el.matches('[data-cocher-obj]')) {
      const p = panneaux.get(cle(el.dataset.date, el.dataset.creneau));
      if (p) p.prendreObjectif = el.checked;
    }
  });
  // Entrée dans le titre = suggérer
  racine.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.matches('.champ-titre') && e.target.value.trim()) {
      e.preventDefault();
      const { date: d, cid } = lire(e.target);
      lancerSuggestion(d, cid, rerendre);
    }
  });

  racine.addEventListener('click', async (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const { date: d, cid } = lire(b);
    if (b.hasAttribute('data-suggerer')) lancerSuggestion(d, cid, rerendre);
    if (b.hasAttribute('data-fermer-panneau')) { panneaux.delete(cle(d, cid)); rerendre(); }
    if (b.hasAttribute('data-appliquer')) {
      const p = panneaux.get(cle(d, cid));
      if (!p) return;
      const n = p.coches.size;
      maj((s) => {
        const se = snapshot(s, d, cid);
        se.competences = [...new Set([...(se.competences || []), ...p.coches])];
        if (p.prendreObjectif && p.res.objectif) se.objectif = p.res.objectif;
      }, { rendu: false });
      panneaux.delete(cle(d, cid));
      rerendre();
      toast(n ? `${n} compétence${n > 1 ? 's' : ''} ajoutée${n > 1 ? 's' : ''} au cahier journal` : 'Aucune compétence cochée', n ? 'ok' : 'info');
    }
    if (b.hasAttribute('data-retirer')) {
      maj((s) => { const se = snapshot(s, d, cid); se.competences = se.competences.filter((x) => x !== b.dataset.retirer); });
    }
    if (b.hasAttribute('data-choisir')) {
      const l = lignesDuJour(d).find((x) => x.creneau.id === cid);
      ouvrirRecherche({
        niveau: l?.s?.niveau || l?.creneau.niveau || etat.reglages.niveau,
        matiere: matiere(l?.creneau.matiereId).nom,
        requete: l?.s?.titre || '',
        onChoisir: (ids) => maj((s) => { const se = snapshot(s, d, cid); se.competences = [...new Set([...(se.competences || []), ...ids])]; }),
      });
    }
    if (b.hasAttribute('data-tout-suggerer')) {
      const cibles = lignesDuJour(d).filter((l) => !l.creneau.pauseUlis && !matiere(l.creneau.matiereId).pause && l.s?.titre?.trim() && !l.s?.competences?.length);
      for (const l of cibles) await lancerSuggestion(d, l.creneau.id, rerendre); // à la suite : respecte les quotas d'Albert
    }
    if (b.hasAttribute('data-imprimer')) imprimer(d);
  });

  // Ajuste la hauteur des précisions déjà remplies
  racine.querySelectorAll('.champ-details').forEach((t) => { if (t.value) t.style.height = `${t.scrollHeight}px`; });
}

export const _test = { lignesDuJour, JOURS };
