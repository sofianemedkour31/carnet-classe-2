// Fiches de prep : séquences → séances → phases. Éléments du programme suggérés par Albert,
// phases rédigées ou améliorées par Albert, envoi au cahier journal, rattachement à une programmation.

import { etat, maj, matiere, uid, nouvelleSeance, nouvellePhase, trouverSequence, creneauxDuJour, seanceMutable } from '../store.js';
import { esc, modale, toast, isoDate, nomJour, dateLongue, fmtDuree } from '../util.js';
import { icone } from '../icones.js';
import { referentiel, suggererCompetences, redigerPhase } from '../api.js';
import { ouvrirRecherche } from './recherche.js';
import { nettoyerHTML, encadreHTML, texteVersHTML, htmlVersTexte, decorer, ENCADRES } from '../richtext.js';
import { colonnes } from '../periodes.js';

let REFMAP = null;
referentiel().then((r) => { REFMAP = new Map(r.items.map((i) => [i.id, i])); }).catch(() => {});

const NIVEAUX = ['CP', 'CE1', 'CE2', 'CM1', 'CM2'];
const DUREES = [5, 10, 15, 20, 25, 30, 60];
const panneauIA = new Map(); // seanceId → état des suggestions du programme
const redaction = new Map(); // phaseId → état de la rédaction Albert

const matieresCours = () => etat.matieres.filter((m) => !m.pause);
const dureeTotale = (se) => se.phases.reduce((s, p) => s + (Number(p.duree) || 0), 0);
const niveauRef = (se) => se.niveaux.find((n) => ['CP', 'CE1', 'CE2'].includes(n)) || etat.reglages.niveau;

// ───────────────────────── Liste des séquences ─────────────────────────
function rendreListe() {
  const seqs = etat.sequences;
  return `
  <div class="entete-page">
    <div><p class="surtitre">Fiches de prep</p><h1>Séquences et séances</h1></div>
    <div class="nav-date">
      <button class="btn" data-creer="unique">${icone('fiche', 16)} Fiche unique</button>
      <button class="btn btn-primaire" data-creer="sequence">${icone('plus', 16)} Nouvelle séquence</button>
    </div>
  </div>
  ${seqs.length ? `<div class="cartes cartes-seq">${seqs.map((s) => {
    const m = matiere(s.matiereId);
    const nbComp = new Set(s.seances.flatMap((x) => x.competences)).size;
    const prog = s.rattachement && etat.programmations.find((p) => p.id === s.rattachement.progId);
    return `<a class="carte carte-seq" href="#/fiches/${s.id}/${s.seances[0]?.id || ''}" style="--c:${m.couleur}">
      <div class="carte-haut"><span class="pastille">${esc(m.nom)}</span><span class="etiquette">${s.seances.length} séance${s.seances.length > 1 ? 's' : ''}</span></div>
      <h2>${esc(s.titre || 'Sans titre')}</h2>
      <p>${esc(s.niveaux.join(', '))} · ${nbComp} objectif${nbComp > 1 ? 's' : ''} du programme${prog ? ` · ${esc(s.rattachement.col)} de « ${esc(prog.titre)} »` : ''}</p>
    </a>`;
  }).join('')}</div>`
  : `<div class="vide-jour">${icone('fiche', 34)}<h2>Aucune fiche pour l’instant</h2>
      <p>Une séquence regroupe plusieurs séances. Chaque séance a ses objectifs du programme, son matériel et ses phases.</p>
      <button class="btn btn-primaire" data-creer="sequence">${icone('plus', 16)} Créer une séquence</button></div>`}`;
}

// ───────────────────────── Éditeur ─────────────────────────
function rendreSommaire(seq) {
  const progs = etat.programmations;
  const r = seq.rattachement || {};
  const prog = progs.find((p) => p.id === r.progId);
  return `
  <h2 class="titre-section">Sommaire de la séquence</h2>
  <section class="carte bloc-fiche">
    <label class="champ"><span>Titre de la séquence</span><input data-seq="titre" value="${esc(seq.titre)}"></label>
    <div class="ligne-champs">
      <label class="champ"><span>Discipline</span><select data-seq="matiereId">${matieresCours().map((m) => `<option value="${m.id}" ${m.id === seq.matiereId ? 'selected' : ''}>${esc(m.nom)}</option>`).join('')}</select></label>
      <label class="champ"><span>Niveaux</span><input data-seq="niveauxTxt" value="${esc(seq.niveaux.join(', '))}" placeholder="CE1, CE2"></label>
    </div>
    <label class="champ"><span>Présentation (facultatif)</span><textarea rows="3" data-seq="description" placeholder="Intention, prérequis, évaluation prévue…">${esc(seq.description || '')}</textarea></label>
  </section>

  <h2 class="titre-section">Place dans l’année</h2>
  <section class="carte bloc-fiche">
    ${progs.length ? `<div class="ligne-champs">
      <label class="champ"><span>Programmation / progression</span><select data-ratt="progId"><option value="">— non rattachée —</option>${progs.map((p) => `<option value="${p.id}" ${p.id === r.progId ? 'selected' : ''}>${esc(p.titre)}</option>`).join('')}</select></label>
      <label class="champ"><span>${prog?.type === 'semaines' ? 'Semaine' : 'Période'}</span><select data-ratt="col" ${prog ? '' : 'disabled'}>${prog ? colonnes(prog.type).map((c) => `<option value="${c.id}" ${c.id === r.col ? 'selected' : ''}>${esc(c.libelle)} · ${esc(c.sous)}</option>`).join('') : '<option>—</option>'}</select></label>
    </div><p class="note">La séquence apparaîtra dans la programmation, au-dessus des objectifs de la ${prog?.type === 'semaines' ? 'semaine' : 'période'} choisie.</p>`
    : `<p class="note">Aucune programmation pour l’instant. <a href="#/programmations/nouveau">Créer une programmation</a> pour y placer cette séquence.</p>`}
  </section>

  <h2 class="titre-section">Séances</h2>
  <section class="carte bloc-fiche">
    <ol class="sommaire-seances">${seq.seances.map((se) => `<li><a href="#/fiches/${seq.id}/${se.id}">${esc(se.titre || 'Sans titre')}</a><span>${fmtDuree(dureeTotale(se))} · ${se.competences.length} objectif${se.competences.length > 1 ? 's' : ''}</span></li>`).join('')}</ol>
    <div class="boutons"><button class="btn" data-ajout-seance>${icone('plus', 15)} Ajouter une séance</button>
    <button class="btn btn-danger" data-suppr-seq>${icone('poubelle', 15)} Supprimer la séquence</button></div>
  </section>`;
}

function elementsProgramme(se) {
  const items = se.competences.map((id) => REFMAP?.get(id) || { id, libelle: id, matiere: '?', domaine: '?', sousDomaine: '?' });
  const uniq = (k) => [...new Set(items.map((i) => i[k]))];
  const ligne = (ico, nom, valeurs, cls) => `<div class="ep-ligne"><span class="ep-nom">${icone(ico, 16)} ${nom}</span><div class="ep-valeurs">${valeurs.map((v) => `<span class="ep-puce ${cls}">${esc(v)}</span>`).join('')}</div></div>`;
  if (!items.length) return '<p class="aucune">Aucun élément du programme. Utilise « Suggestions IA » ou la loupe.</p>';
  return `<div class="ep-arbre">
    ${ligne('livre', 'Discipline', uniq('matiere'), 'ep-discipline')}
    ${ligne('programmation', 'Domaine', uniq('domaine'), 'ep-domaine')}
    ${ligne('fiche', 'Sous-domaine', uniq('sousDomaine'), 'ep-sous')}
    <div class="ep-ligne"><span class="ep-nom">${icone('coche', 16)} Objectif d’apprentissage</span><div class="ep-valeurs">${items.map((i) => `<span class="ep-puce ep-objectif" title="${esc(`${i.id} · ${i.niveau || ''}`)}">${esc(i.libelle)}<button class="puce-x" data-retirer-comp="${esc(i.id)}" aria-label="Retirer">✕</button></span>`).join('')}</div></div>
  </div>`;
}

function panneauSuggestions(se) {
  const p = panneauIA.get(se.id);
  if (!p) return '';
  if (p.etat === 'chargement') return '<div class="panneau-ia chargement"><span class="spinner"></span>Albert cherche dans les programmes…</div>';
  if (p.etat === 'erreur') return `<div class="panneau-ia erreur">${esc(p.message)} <button class="btn-lien" data-fermer-sugg>Fermer</button></div>`;
  const r = p.res;
  const ligne = (it) => `<label class="choix-comp"><input type="checkbox" data-cocher-sugg="${esc(it.id)}" ${p.coches.has(it.id) ? 'checked' : ''}>
    <span><strong>${esc(it.libelle)}</strong><small>${esc(it.niveau)} · ${esc(it.sousDomaine)} · <code>${esc(it.id)}</code></small>${it.justification ? `<span class="justif">${esc(it.justification)}</span>` : ''}</span></label>`;
  return `<div class="panneau-ia">
    <div class="panneau-tete"><h4>Suggestions</h4>${r.mode === 'albert' ? `<span class="badge badge-ia">${icone('etincelle', 13)} Albert</span>` : '<span class="badge badge-local">Mots-clés</span>'}${r.raison ? `<span class="raison">${esc(r.raison)}</span>` : ''}</div>
    ${r.suggestions.map(ligne).join('') || '<p class="vide">Aucune correspondance nette.</p>'}
    ${r.objectif ? `<label class="choix-obj"><input type="checkbox" data-sugg-obj ${p.prendreObjectif ? 'checked' : ''}><span>Objectif proposé : <strong>${esc(r.objectif)}</strong></span></label>` : ''}
    ${r.candidats?.length ? `<details class="autres"><summary>Autres pistes (${r.candidats.length})</summary>${r.candidats.map(ligne).join('')}</details>` : ''}
    ${r.avertissements?.length ? `<ul class="avert">${r.avertissements.map((a) => `<li>${esc(a)}</li>`).join('')}</ul>` : ''}
    <div class="panneau-actions"><button class="btn" data-fermer-sugg>Annuler</button><button class="btn btn-primaire" data-appliquer-sugg>${icone('coche', 16)} Appliquer</button></div>
  </div>`;
}

function blocRedaction(ph) {
  const r = redaction.get(ph.id);
  if (!r) return '';
  if (r.etat === 'saisie') {
    return `<div class="redaction">
      <p class="redaction-titre">${icone('etincelle', 15)} ${ph.html.trim() ? 'Améliorer cette phase avec Albert' : 'Proposer une première version avec Albert'}</p>
      <input class="redaction-consigne" data-consigne="${ph.id}" placeholder="Demande particulière (facultatif) : ajoute une différenciation pour un élève dys, plus de manipulation…" value="${esc(r.consigne || '')}">
      <div class="panneau-actions"><button class="btn" data-annuler-redac="${ph.id}">Annuler</button><button class="btn btn-primaire" data-lancer-redac="${ph.id}">${icone('etincelle', 15)} ${ph.html.trim() ? 'Améliorer' : 'Proposer'}</button></div></div>`;
  }
  if (r.etat === 'chargement') return '<div class="redaction"><div class="panneau-ia chargement"><span class="spinner"></span>Albert rédige la phase…</div></div>';
  if (r.etat === 'erreur') return `<div class="redaction"><div class="panneau-ia erreur">${esc(r.message)} <button class="btn-lien" data-annuler-redac="${ph.id}">Fermer</button></div></div>`;
  return `<div class="redaction">
    <p class="redaction-titre">${icone('etincelle', 15)} Proposition d’Albert <span class="raison">${esc(r.res.modele || '')}</span></p>
    <div class="apercu-redac editeur-rendu">${r.html}</div>
    <div class="panneau-actions">
      <button class="btn" data-annuler-redac="${ph.id}">Ignorer</button>
      ${ph.html.trim() ? `<button class="btn" data-ajouter-redac="${ph.id}">Ajouter à la suite</button>` : ''}
      <button class="btn btn-primaire" data-remplacer-redac="${ph.id}">${icone('coche', 15)} ${ph.html.trim() ? 'Remplacer' : 'Utiliser'}</button>
    </div></div>`;
}

function rendrePhase(ph, i, n) {
  return `<article class="phase carte" data-phase="${ph.id}">
    <label class="champ"><span>Titre de la phase</span><input class="phase-titre" data-ph="titre" value="${esc(ph.titre)}"></label>
    <div class="champ"><span>Durée</span>
      <div class="durees">
        <div class="segments">${DUREES.map((d) => `<button type="button" class="${Number(ph.duree) === d ? 'actif' : ''}" data-duree="${d}">${d === 60 ? '1h' : `${d} min`}</button>`).join('')}</div>
        <label class="duree-libre"><input type="number" min="0" max="240" data-ph="duree" value="${Number(ph.duree) || 0}" aria-label="Durée en minutes"> min</label>
      </div>
    </div>
    <div class="champ"><span>Description</span>
      <div class="editeur">
        <div class="barre-outils" role="toolbar" aria-label="Mise en forme">
          <button type="button" data-cmd="bold" title="Gras"><b>B</b></button>
          <button type="button" data-cmd="italic" title="Italique"><i>I</i></button>
          <button type="button" data-cmd="underline" title="Souligné"><u>U</u></button>
          <span class="sep"></span>
          <button type="button" data-cmd="insertUnorderedList" title="Liste à puces">•≡</button>
          <button type="button" data-cmd="insertOrderedList" title="Liste numérotée">1≡</button>
          <span class="sep"></span>
          <label class="menu-encadres">Encadrés
            <select data-encadre aria-label="Insérer un encadré"><option value="">Encadrés</option>${Object.entries(ENCADRES).map(([k, e]) => `<option value="${k}">${e.titre}</option>`).join('')}</select>
          </label>
        </div>
        <div class="zone-edition editeur-rendu" contenteditable="true" data-html="${ph.id}" aria-label="Description de la phase">${nettoyerHTML(ph.html)}</div>
        <button type="button" class="btn-ia-phase" data-redac="${ph.id}" title="Rédiger avec Albert">${icone('etincelle', 20)}</button>
      </div>
    </div>
    ${blocRedaction(ph)}
    <footer class="phase-pied">
      <span class="phase-num">Phase ${i + 1} / ${n}</span>
      <div class="boutons">
        ${i > 0 ? `<button class="btn-icone" data-monter="${ph.id}" aria-label="Monter">↑</button>` : ''}
        ${i < n - 1 ? `<button class="btn-icone" data-descendre="${ph.id}" aria-label="Descendre">↓</button>` : ''}
        <button class="btn" data-dupliquer="${ph.id}">${icone('copier', 15)} Dupliquer</button>
        <button class="btn-icone btn-danger-ico" data-suppr-phase="${ph.id}" aria-label="Supprimer la phase">${icone('poubelle', 17)}</button>
      </div>
    </footer>
  </article>`;
}

function rendreSeance(seq, se) {
  const total = dureeTotale(se);
  const lie = Object.entries(etat.journal).filter(([, j]) => Object.values(j.seances || {}).some((x) => x.ficheRef?.seanceId === se.id)).map(([d]) => d);
  return `
  <section class="carte bloc-fiche">
    <input class="titre-seance" data-se="titre" value="${esc(se.titre)}" placeholder="Titre de la séance" aria-label="Titre de la séance">
    ${lie.length ? `<p class="note">Dans le cahier journal : ${lie.sort().map((d) => `<a href="#/journal/${d}">${esc(dateLongue(d))}</a>`).join(', ')}</p>` : ''}
  </section>

  <h2 class="titre-section">Informations générales</h2>
  <section class="carte bloc-fiche">
    <div class="champ"><span>Niveau(x)</span>
      <div class="puces-niveaux">${NIVEAUX.map((n) => `<button type="button" class="puce-niveau ${se.niveaux.includes(n) ? 'actif' : ''}" data-niveau="${n}">${n}</button>`).join('')}</div>
    </div>
    <div class="ep">
      <div class="ep-tete">
        <h3>Éléments du programme</h3>
        <span class="ep-compte">${se.competences.length} élément${se.competences.length > 1 ? 's' : ''} ajouté${se.competences.length > 1 ? 's' : ''}</span>
        <button class="btn-icone" data-chercher-comp title="Chercher dans le programme">${icone('recherche', 17)}</button>
        <button class="btn btn-ia" data-sugg-ia ${se.titre.trim() ? '' : 'disabled'} title="${se.titre.trim() ? 'Albert propose les objectifs du programme' : 'Donne d’abord un titre à la séance'}">${icone('etincelle', 15)} Suggestions IA</button>
        <span class="ep-source">Programmes 2024 · cycle 2</span>
      </div>
      ${panneauSuggestions(se)}
      ${elementsProgramme(se)}
    </div>
    <label class="champ"><span>Objectif de la séance</span><input data-se="objectif" value="${esc(se.objectif)}" placeholder="Ce que les élèves sauront faire à la fin de la séance"></label>
  </section>

  <h2 class="titre-section">${icone('carnet', 19)} Matériels</h2>
  <section class="carte bloc-fiche">
    ${se.materiel.map((m, i) => `<div class="ligne-materiel"><input data-materiel="${i}" value="${esc(m)}" aria-label="Matériel"><button class="btn-icone btn-danger-ico" data-suppr-materiel="${i}" aria-label="Supprimer">${icone('poubelle', 16)}</button></div>`).join('')}
    <button class="btn" data-ajout-materiel>${icone('plus', 15)} Ajouter du matériel</button>
  </section>

  <div class="titre-deroulement">
    <div><h2 class="titre-section">Déroulement</h2><p class="note"># de phases : ${se.phases.length} · Total : ${fmtDuree(total)}</p></div>
    <button class="btn" data-ajout-phase>${icone('plus', 15)} Ajouter phase</button>
  </div>
  <div class="phases">${se.phases.map((ph, i) => rendrePhase(ph, i, se.phases.length)).join('')}</div>
  <button class="btn btn-primaire btn-grand" data-ajout-phase>${icone('plus', 16)} Ajouter phase</button>`;
}

export function rendu(params) {
  const [seqId, seanceId] = params;
  if (!seqId) return rendreListe();
  const seq = trouverSequence(seqId);
  if (!seq) return '<div class="vide-jour"><h2>Séquence introuvable</h2><a class="btn" href="#/fiches">Retour aux fiches</a></div>';
  const se = seq.seances.find((x) => x.id === seanceId);
  return `
  <div class="fiche">
    <aside class="fiche-cote">
      <p class="fiche-compte">${seq.seances.length} séance${seq.seances.length > 1 ? 's' : ''} · ${fmtDuree(seq.seances.reduce((s, x) => s + dureeTotale(x), 0))}</p>
      <label class="fiche-recherche">${icone('recherche', 16)}<input type="search" data-filtre-seances placeholder="Rechercher…" aria-label="Rechercher une séance"></label>
      <a class="fiche-item ${se ? '' : 'actif'}" href="#/fiches/${seq.id}/sommaire"><span class="fiche-ico maison">${icone('tableau', 15)}</span>Sommaire</a>
      <nav class="fiche-seances">${seq.seances.map((x, i) => `<a class="fiche-item ${x.id === se?.id ? 'actif' : ''}" href="#/fiches/${seq.id}/${x.id}" data-titre-seance="${esc(x.titre.toLowerCase())}"><span class="fiche-ico">${i + 1}</span>${esc(x.titre || 'Sans titre')}</a>`).join('')}</nav>
      <button class="btn fiche-ajout" data-ajout-seance>${icone('plus', 15)} Ajouter une séance</button>
    </aside>
    <div class="fiche-principal">
      <div class="fiche-barre">
        <nav class="fil" aria-label="Fil d’Ariane"><a href="#/fiches" class="fil-maison">${icone('tableau', 15)}</a><span>/</span><a href="#/fiches/${seq.id}/sommaire">${esc(seq.titre || 'Séquence')}</a>${se ? `<span>/</span><span>${esc(se.titre || 'Séance')}</span>` : ''}</nav>
        <div class="boutons">
          <span class="sauve" data-etat-sauve>${icone('coche', 15)} Sauvegardé</span>
          ${se ? `<button class="btn" data-vers-journal>${icone('journal', 15)} Cahier journal</button><button class="btn" data-apercu>${icone('imprimer', 15)} Aperçu PDF</button>` : ''}
        </div>
      </div>
      ${se ? rendreSeance(seq, se) : rendreSommaire(seq)}
    </div>
  </div>`;
}

// ───────────────────────── Actions ─────────────────────────
/** Insère un encadré au niveau des blocs (après le paragraphe où se trouve le curseur) et y place le curseur. */
function insererEncadre(ed, type) {
  const gabarit = document.createElement('div');
  gabarit.innerHTML = encadreHTML(type);
  const bloc = gabarit.firstElementChild;
  const apres = document.createElement('p');
  apres.innerHTML = '<br>';
  const sel = document.getSelection();
  let n = sel.rangeCount && ed.contains(sel.anchorNode) ? sel.anchorNode : null;
  while (n && n.parentNode !== ed) n = n.parentNode; // remonte jusqu'au bloc de premier niveau
  if (n) n.after(bloc, apres); else ed.append(bloc, apres);
  decorer(ed);
  const cible = bloc.querySelector('.encadre-corps div');
  const r = document.createRange();
  r.selectNodeContents(cible); r.collapse(true);
  sel.removeAllRanges(); sel.addRange(r);
  ed.focus();
}

function creer(type) {
  const m = matieresCours()[0];
  const se = nouvelleSeance(type === 'unique' ? 'Nouvelle fiche' : 'Séance 1');
  const seq = { id: uid(), titre: type === 'unique' ? 'Fiche unique' : 'Nouvelle séquence', matiereId: m?.id, niveaux: [etat.reglages.niveau], description: '', rattachement: null, seances: [se] };
  maj((s) => { s.sequences.unshift(seq); }, { rendu: false });
  location.hash = `#/fiches/${seq.id}/${type === 'unique' ? se.id : 'sommaire'}`;
}

function apercu(seq, se) {
  const m = matiere(seq.matiereId);
  const comps = se.competences.map((id) => REFMAP?.get(id)).filter(Boolean);
  document.getElementById('impression').innerHTML = `
    <header><h1>${esc(se.titre || 'Séance')}</h1><p>${esc(seq.titre)} · ${esc(m.nom)} · ${esc(se.niveaux.join(', '))} · ${fmtDuree(dureeTotale(se))}</p></header>
    ${comps.length ? `<h2>Éléments du programme</h2><ul>${comps.map((c) => `<li>${esc(c.libelle)} <small>(${esc(c.sousDomaine)} · ${esc(c.id)})</small></li>`).join('')}</ul>` : ''}
    ${se.objectif ? `<h2>Objectif</h2><p>${esc(se.objectif)}</p>` : ''}
    ${se.materiel.filter(Boolean).length ? `<h2>Matériel</h2><ul>${se.materiel.filter(Boolean).map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
    <h2>Déroulement</h2>
    <table><thead><tr><th>Phase</th><th>Durée</th><th>Description</th></tr></thead>
    <tbody>${se.phases.map((p) => `<tr><td class="m"><strong>${esc(p.titre)}</strong></td><td class="h">${fmtDuree(Number(p.duree) || 0)}</td><td class="editeur-rendu">${nettoyerHTML(p.html)}</td></tr>`).join('')}</tbody></table>
    <footer>Objectifs : programmes du cycle 2 (BO n°41 du 31/10/2024).</footer>`;
  window.print();
}

function versJournal(seq, se) {
  let date = isoDate();
  const contenu = () => {
    const cr = creneauxDuJour(nomJour(date)).filter((c) => !matiere(c.matiereId).pause);
    const occupe = (c) => etat.journal[date]?.seances?.[c.id]?.titre;
    return cr.length ? cr.map((c, i) => `<label class="choix-creneau"><input type="radio" name="creneau" value="${c.id}" ${c.matiereId === seq.matiereId && !occupe(c) && !cr.slice(0, i).some((x) => x.matiereId === seq.matiereId && !occupe(x)) ? 'checked' : ''}>
      <span><strong>${esc(c.debut)}–${esc(c.fin)} · ${esc(matiere(c.matiereId).nom)}</strong>${c.intitule ? ` — ${esc(c.intitule)}` : ''}${occupe(c) ? `<small>déjà prévu : « ${esc(occupe(c))} » (sera remplacé)</small>` : ''}</span></label>`).join('')
      : '<p class="vide">Pas de classe ce jour-là d’après l’emploi du temps.</p>';
  };
  modale({
    titre: 'Placer la séance dans le cahier journal',
    contenu: `<label class="champ"><span>Jour</span><input type="date" value="${date}" data-jour-journal></label>
      <div class="liste-creneaux">${contenu()}</div>
      <div class="modale-pied"><span class="note">Titre, objectifs, objectif de séance, matériel et déroulement sont recopiés.</span><button class="btn btn-primaire" data-placer>Placer</button></div>`,
    onMonte(racine, fermer) {
      racine.querySelector('[data-jour-journal]').addEventListener('change', (e) => { date = e.target.value; racine.querySelector('.liste-creneaux').innerHTML = contenu(); });
      racine.querySelector('[data-placer]').addEventListener('click', () => {
        const cid = racine.querySelector('input[name=creneau]:checked')?.value;
        if (!cid) { toast('Choisis un créneau', 'erreur'); return; }
        const c = etat.edt.creneaux.find((x) => x.id === cid);
        maj((s) => {
          const j = seanceMutable(s, date, cid);
          j.creneau = { debut: c.debut, fin: c.fin, matiereId: c.matiereId, intitule: c.intitule };
          j.titre = se.titre;
          j.competences = [...new Set([...(j.competences || []), ...se.competences])];
          j.objectif = se.objectif || j.objectif;
          j.materiel = se.materiel.filter(Boolean).join(', ');
          j.deroulement = se.phases.map((p) => `${p.titre} (${fmtDuree(Number(p.duree) || 0)})\n${htmlVersTexte(nettoyerHTML(p.html))}`).join('\n\n');
          j.ficheRef = { seqId: seq.id, seanceId: se.id };
          const n = niveauRef(se);
          if (n !== s.reglages.niveau) j.niveau = n;
        });
        fermer();
        toast(`Séance placée : ${dateLongue(date)}`, 'ok');
      });
    },
  });
}

export function brancher(racine, params, rerendre) {
  const [seqId, seanceId] = params;
  if (!REFMAP) referentiel().then(() => setTimeout(rerendre, 0));
  racine.querySelectorAll('[data-creer]').forEach((b) => b.addEventListener('click', () => creer(b.dataset.creer)));
  if (!seqId) return;
  const seq = trouverSequence(seqId);
  if (!seq) return;
  const se = seq.seances.find((x) => x.id === seanceId);

  const indicateur = racine.querySelector('[data-etat-sauve]');
  let t;
  const sauve = () => {
    if (!indicateur) return;
    indicateur.classList.add('en-cours'); indicateur.lastChild.textContent = ' Enregistrement…';
    clearTimeout(t); t = setTimeout(() => { indicateur.classList.remove('en-cours'); indicateur.lastChild.textContent = ' Sauvegardé'; }, 500);
  };
  const silencieux = (fn) => { maj(fn, { rendu: false }); sauve(); };
  const seqM = (s) => s.sequences.find((x) => x.id === seqId);
  const seM = (s) => seqM(s).seances.find((x) => x.id === seanceId);
  const phM = (s, id) => seM(s).phases.find((p) => p.id === id);

  // Filtre des séances
  racine.querySelector('[data-filtre-seances]')?.addEventListener('input', (e) => {
    const q = e.target.value.toLowerCase();
    racine.querySelectorAll('[data-titre-seance]').forEach((a) => { a.hidden = q && !a.dataset.titreSeance.includes(q); });
  });

  // Éditeurs riches
  racine.querySelectorAll('[data-html]').forEach((ed) => {
    decorer(ed);
    ed.addEventListener('input', () => silencieux((s) => { phM(s, ed.dataset.html).html = nettoyerHTML(ed.innerHTML); }));
    ed.addEventListener('click', (e) => {
      const x = e.target.closest('.encadre-x');
      if (!x) return;
      x.closest('.encadre').remove();
      silencieux((s) => { phM(s, ed.dataset.html).html = nettoyerHTML(ed.innerHTML); });
    });
  });
  racine.querySelectorAll('.barre-outils [data-cmd]').forEach((b) => {
    b.addEventListener('mousedown', (e) => e.preventDefault()); // garde la sélection dans l'éditeur
    b.addEventListener('click', () => {
      const ed = b.closest('.editeur').querySelector('[data-html]');
      if (!ed.contains(document.getSelection().anchorNode)) ed.focus();
      document.execCommand(b.dataset.cmd);
      ed.dispatchEvent(new Event('input'));
    });
  });
  racine.querySelectorAll('[data-encadre]').forEach((sel) => sel.addEventListener('change', () => {
    const type = sel.value; sel.value = '';
    if (!type) return;
    const ed = sel.closest('.editeur').querySelector('[data-html]');
    insererEncadre(ed, type);
    ed.dispatchEvent(new Event('input'));
  }));

  // Champs simples
  racine.addEventListener('input', (e) => {
    const el = e.target;
    if (el.dataset.seq) {
      const k = el.dataset.seq;
      silencieux((s) => {
        if (k === 'niveauxTxt') seqM(s).niveaux = el.value.split(/[,;\s]+/).map((x) => x.trim().toUpperCase()).filter(Boolean);
        else seqM(s)[k] = el.value;
      });
    }
    if (el.dataset.se && se) {
      silencieux((s) => { seM(s)[el.dataset.se] = el.value; });
      if (el.dataset.se === 'titre') {
        const b = racine.querySelector('[data-sugg-ia]');
        if (b) b.disabled = !el.value.trim();
      }
    }
    if (el.dataset.ph) {
      const id = el.closest('[data-phase]').dataset.phase;
      silencieux((s) => { phM(s, id)[el.dataset.ph] = el.dataset.ph === 'duree' ? Number(el.value) || 0 : el.value; });
      if (el.dataset.ph === 'duree') el.closest('.durees').querySelectorAll('[data-duree]').forEach((b) => b.classList.toggle('actif', Number(b.dataset.duree) === Number(el.value)));
    }
    if (el.dataset.materiel !== undefined) silencieux((s) => { seM(s).materiel[Number(el.dataset.materiel)] = el.value; });
    if (el.dataset.consigne) { const r = redaction.get(el.dataset.consigne); if (r) r.consigne = el.value; }
  });
  racine.addEventListener('change', (e) => {
    const el = e.target;
    if (el.dataset.seq === 'matiereId') maj((s) => { seqM(s).matiereId = el.value; });
    if (el.dataset.ratt) {
      maj((s) => {
        const q = seqM(s);
        if (el.dataset.ratt === 'progId') {
          const p = s.programmations.find((x) => x.id === el.value);
          q.rattachement = p ? { progId: p.id, col: colonnes(p.type)[0]?.id } : null;
        } else if (q.rattachement) q.rattachement.col = el.value;
      });
    }
    if (el.dataset.cocherSugg) { const p = panneauIA.get(se.id); if (p) el.checked ? p.coches.add(el.dataset.cocherSugg) : p.coches.delete(el.dataset.cocherSugg); }
    if (el.hasAttribute('data-sugg-obj')) { const p = panneauIA.get(se.id); if (p) p.prendreObjectif = el.checked; }
  });

  racine.addEventListener('click', async (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const d = b.dataset;
    if ('ajoutSeance' in d) {
      const n = nouvelleSeance(`Séance ${seq.seances.length + 1}`);
      n.niveaux = [...seq.niveaux];
      maj((s) => { seqM(s).seances.push(n); }, { rendu: false });
      location.hash = `#/fiches/${seq.id}/${n.id}`;
    }
    if ('supprSeq' in d && confirm(`Supprimer la séquence « ${seq.titre} » et ses ${seq.seances.length} séance(s) ?`)) {
      maj((s) => { s.sequences = s.sequences.filter((x) => x.id !== seqId); }, { rendu: false });
      location.hash = '#/fiches';
    }
    if (!se) return;
    if (d.niveau) maj((s) => { const x = seM(s); x.niveaux = x.niveaux.includes(d.niveau) ? x.niveaux.filter((n) => n !== d.niveau) : [...x.niveaux, d.niveau]; });
    if (d.retirerComp) maj((s) => { const x = seM(s); x.competences = x.competences.filter((c) => c !== d.retirerComp); });
    if ('chercherComp' in d) {
      ouvrirRecherche({ niveau: niveauRef(se), matiere: matiere(seq.matiereId).nom, requete: se.titre, onChoisir: (ids) => maj((s) => { const x = seM(s); x.competences = [...new Set([...x.competences, ...ids])]; }) });
    }
    if ('suggIa' in d) {
      panneauIA.set(se.id, { etat: 'chargement' }); rerendre();
      const texte = se.phases.map((p) => htmlVersTexte(nettoyerHTML(p.html))).join(' ').slice(0, 700);
      const res = await suggererCompetences({ titre: se.titre, details: [se.objectif, texte].filter(Boolean).join(' — '), matiere: matiere(seq.matiereId).nom, niveau: niveauRef(se) });
      panneauIA.set(se.id, res.erreur ? { etat: 'erreur', message: res.erreur } : { etat: 'ok', res, coches: new Set(res.suggestions.map((x) => x.id)), prendreObjectif: Boolean(res.objectif) && !se.objectif });
      rerendre();
    }
    if ('fermerSugg' in d) { panneauIA.delete(se.id); rerendre(); }
    if ('appliquerSugg' in d) {
      const p = panneauIA.get(se.id);
      maj((s) => { const x = seM(s); x.competences = [...new Set([...x.competences, ...p.coches])]; if (p.prendreObjectif && p.res.objectif) x.objectif = p.res.objectif; }, { rendu: false });
      panneauIA.delete(se.id); rerendre();
      toast(`${p.coches.size} élément(s) du programme ajouté(s)`, 'ok');
    }
    if ('ajoutMateriel' in d) maj((s) => { seM(s).materiel.push(''); });
    if (d.supprMateriel !== undefined) maj((s) => { seM(s).materiel.splice(Number(d.supprMateriel), 1); });
    if ('ajoutPhase' in d) maj((s) => { seM(s).phases.push(nouvellePhase(`Phase ${se.phases.length + 1}`, 10)); });
    const phaseId = b.closest('[data-phase]')?.dataset.phase;
    if (d.duree && phaseId) maj((s) => { phM(s, phaseId).duree = Number(d.duree); });
    const deplacer = (id, sens) => maj((s) => { const ps = seM(s).phases; const i = ps.findIndex((p) => p.id === id); const j = i + sens; if (j < 0 || j >= ps.length) return; [ps[i], ps[j]] = [ps[j], ps[i]]; });
    if (d.monter) deplacer(d.monter, -1);
    if (d.descendre) deplacer(d.descendre, 1);
    if (d.dupliquer) maj((s) => { const ps = seM(s).phases; const i = ps.findIndex((p) => p.id === d.dupliquer); ps.splice(i + 1, 0, { ...ps[i], id: uid(), titre: `${ps[i].titre} (copie)` }); });
    if (d.supprPhase && confirm('Supprimer cette phase ?')) maj((s) => { const x = seM(s); x.phases = x.phases.filter((p) => p.id !== d.supprPhase); });
    // Rédaction Albert
    if (d.redac) { redaction.set(d.redac, { etat: 'saisie', consigne: '' }); rerendre(); document.querySelector(`[data-consigne="${d.redac}"]`)?.focus(); }
    if (d.annulerRedac) { redaction.delete(d.annulerRedac); rerendre(); }
    if (d.lancerRedac) {
      const id = d.lancerRedac;
      const ph = se.phases.find((p) => p.id === id);
      const consigne = redaction.get(id)?.consigne || '';
      redaction.set(id, { etat: 'chargement' }); rerendre();
      const res = await redigerPhase({
        titreSeance: se.titre, niveau: niveauRef(se), matiere: matiere(seq.matiereId).nom, objectif: se.objectif,
        objectifs: se.competences.map((c) => REFMAP?.get(c)?.libelle).filter(Boolean),
        autresPhases: se.phases.map((p) => `${p.titre} (${p.duree} min)`),
        phase: { titre: ph.titre, duree: ph.duree, texte: htmlVersTexte(nettoyerHTML(ph.html)) }, consigne,
      });
      if (res.erreur) redaction.set(id, { etat: 'erreur', message: res.erreur });
      else redaction.set(id, { etat: 'ok', res, html: texteVersHTML(res.texte) + res.encadres.map((x) => encadreHTML(x.type, x.contenu)).join('') });
      rerendre();
      document.querySelectorAll('.apercu-redac').forEach((x) => decorer(x, { fermer: false }));
    }
    if (d.remplacerRedac || d.ajouterRedac) {
      const id = d.remplacerRedac || d.ajouterRedac;
      const r = redaction.get(id);
      maj((s) => { const ph = phM(s, id); ph.html = nettoyerHTML(d.remplacerRedac ? r.html : ph.html + r.html); }, { rendu: false });
      redaction.delete(id); rerendre();
      toast('Phase mise à jour — relis-la et ajuste-la à ta classe', 'ok');
    }
    if ('versJournal' in d) versJournal(seq, se);
    if ('apercu' in d) apercu(seq, se);
  });
  racine.querySelectorAll('.apercu-redac').forEach((x) => decorer(x, { fermer: false }));
}
