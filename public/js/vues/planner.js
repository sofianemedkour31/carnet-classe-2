// Planner : Vue 108h (obligations de service hors classe) et vue calendrier.
import { etat, maj, uid, COULEURS } from '../store.js';
import { esc, modale, toast, isoDate, parseISO, ajouterJours, lundiDe, fmtDuree, minutes } from '../util.js';
import { icone } from '../icones.js';
import { estEnVacances } from '../periodes.js';

const P = () => etat.planner108;
const categorie = (id) => P().categories.find((c) => c.id === id);
const maintenant = () => { const d = new Date(); return { date: isoDate(d), heure: d.getHours() * 60 + d.getMinutes() }; };

export function estPasse(ev) {
  const n = maintenant();
  if (ev.date < n.date) return true;
  if (ev.date > n.date) return false;
  return ev.debut ? minutes(ev.debut) + (ev.duree || 0) <= n.heure : false;
}

/** Minutes planifiées et réalisées pour une catégorie (sous-catégories « incluses » comprises). */
function cumul(catId) {
  const ids = new Set([catId, ...P().categories.filter((c) => c.inclusDans === catId).map((c) => c.id)]);
  const evs = P().evenements.filter((e) => ids.has(e.categorieId));
  return { planifie: evs.reduce((s, e) => s + (e.duree || 0), 0), fait: evs.filter(estPasse).reduce((s, e) => s + (e.duree || 0), 0) };
}

const fmt = (m) => (m ? fmtDuree(m).replace(' ', '') : '0m');
const heureFr = (h) => (h ? h.replace(':', 'h') : '');
const jourMois = (d) => { const x = parseISO(d); return { j: x.getDate(), m: x.toLocaleDateString('fr-FR', { month: 'short' }) }; };

function carteEvenement(ev, couleur) {
  const { j, m } = jourMois(ev.date);
  return `<div class="evt-carte ${estPasse(ev) ? 'passe' : ''}">
    <div class="evt-date-bloc" style="--c:${couleur}"><strong>${j}</strong><span>${esc(m)}</span></div>
    <div class="evt-corps">
      <h4>${esc(ev.titre)}</h4>
      ${ev.debut || ev.duree ? `<p class="evt-heure">${icone('horloge', 14)} ${esc(heureFr(ev.debut))}${ev.debut && ev.duree ? ' - ' : ''}${ev.duree ? fmtDuree(ev.duree) : ''}</p>` : ''}
      ${ev.description ? `<p class="evt-desc">${esc(ev.description)}</p>${ev.description.length > 90 ? `<button class="btn-lien" data-voir-plus>Voir plus</button>` : ''}` : ''}
    </div>
    <button class="btn-icone evt-menu" data-editer-evt="${ev.id}" aria-label="Modifier ${esc(ev.titre)}">…</button>
  </div>`;
}

function rendre108() {
  const cats = P().categories;
  const racines = cats.filter((c) => !c.inclusDans);
  const budget = racines.reduce((s, c) => s + (c.budget || 0), 0);
  const tot = racines.reduce((a, c) => { const x = cumul(c.id); return { p: a.p + x.planifie, f: a.f + x.fait }; }, { p: 0, f: 0 });
  const sansCat = P().evenements.filter((e) => !e.categorieId);
  const tri = (a, b) => (a.date + (a.debut || '')).localeCompare(b.date + (b.debut || ''));
  return `
  <div class="entete-page">
    <div>
      <h1>Vue 108h</h1>
      <p class="resume-108">${fmt(tot.f)} complétées / ${fmt(tot.p)} planifiées / ${fmt(budget)}</p>
    </div>
    <div class="nav-date">
      <button class="btn-icone" data-imprimer-108 title="Imprimer / PDF">${icone('imprimer', 18)}</button>
      <button class="btn-icone" data-reglages-108 title="Catégories et budgets">${icone('reglages', 18)}</button>
      <a class="btn" href="#/planner/calendrier">${icone('calendrier', 16)} Vue calendrier</a>
      <button class="btn btn-primaire" data-ajout-cat>${icone('plus', 16)} Ajouter une catégorie</button>
    </div>
  </div>
  <div class="jauge-108" role="img" aria-label="${fmt(tot.f)} complétées et ${fmt(tot.p)} planifiées sur ${fmt(budget)}">
    <span class="j-plan" style="width:${Math.min(100, (tot.p / (budget || 1)) * 100)}%"></span>
    <span class="j-fait" style="width:${Math.min(100, (tot.f / (budget || 1)) * 100)}%"></span>
  </div>
  <div class="grille-108">
    ${cats.map((c) => {
      const x = cumul(c.id);
      const evs = P().evenements.filter((e) => e.categorieId === c.id).sort(tri);
      const mere = c.inclusDans && categorie(c.inclusDans);
      return `<section class="carte cat-108">
        <header><span class="cat-carre" style="background:${c.couleur}"></span><h2>${esc(c.nom)}</h2>
          <span class="cat-heures">${c.budget ? `${fmt(x.planifie)} /${fmt(c.budget)}` : mere ? `compte dans ${esc(mere.nom)}` : fmt(x.planifie)}</span>
          <button class="btn-icone btn-plat" data-editer-cat="${c.id}" aria-label="Modifier la catégorie">${icone('crayon', 18)}</button></header>
        ${c.budget ? `<div class="jauge jauge-cat"><span style="width:${Math.min(100, (x.planifie / c.budget) * 100)}%;background:${c.couleur}"></span></div>` : ''}
        <div class="evts-108">${evs.map((e) => carteEvenement(e, c.couleur)).join('')}</div>
        <button class="btn" data-ajout-evt="${c.id}">${icone('plus', 15)} Ajouter</button>
      </section>`;
    }).join('')}
    ${sansCat.length ? `<section class="carte cat-108"><header><span class="cat-carre" style="background:#cfd5e4"></span><h2>Autres événements</h2><span class="cat-heures">hors 108 h</span></header>
      <div class="evts-108">${sansCat.sort(tri).map((e) => carteEvenement(e, '#cfd5e4')).join('')}</div>
      <button class="btn" data-ajout-evt="">${icone('plus', 15)} Ajouter</button></section>` : ''}
  </div>`;
}

function rendreCalendrier(mois) {
  const m = /^\d{4}-\d{2}$/.test(mois || '') ? mois : isoDate().slice(0, 7);
  const premier = `${m}-01`;
  const d0 = parseISO(premier);
  const titre = d0.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
  const debut = lundiDe(premier);
  const precedent = isoDate(new Date(d0.getFullYear(), d0.getMonth() - 1, 1)).slice(0, 7);
  const suivant = isoDate(new Date(d0.getFullYear(), d0.getMonth() + 1, 1)).slice(0, 7);
  const auj = isoDate();
  const jours = Array.from({ length: 42 }, (_, i) => ajouterJours(debut, i));
  const fin = jours.findLastIndex((j) => j.slice(0, 7) === m);
  const visibles = jours.slice(0, Math.ceil((fin + 1) / 7) * 7);
  return `
  <div class="entete-page">
    <div><p class="surtitre">Planner</p><h1>${titre.charAt(0).toUpperCase() + titre.slice(1)}</h1></div>
    <div class="nav-date">
      <a class="btn-icone" href="#/planner/calendrier/${precedent}" aria-label="Mois précédent">${icone('gauche')}</a>
      <a class="btn" href="#/planner/calendrier/${auj.slice(0, 7)}">Aujourd’hui</a>
      <a class="btn-icone" href="#/planner/calendrier/${suivant}" aria-label="Mois suivant">${icone('droite')}</a>
      <a class="btn" href="#/planner">${icone('horloge', 16)} Vue 108h</a>
    </div>
  </div>
  <div class="calendrier">
    ${['lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.', 'dim.'].map((j) => `<div class="cal-tete">${j}</div>`).join('')}
    ${visibles.map((j) => {
      const evs = P().evenements.filter((e) => e.date === j).sort((a, b) => (a.debut || '').localeCompare(b.debut || ''));
      const dj = parseISO(j);
      const we = dj.getDay() === 0 || dj.getDay() === 6;
      return `<div class="cal-jour ${j.slice(0, 7) !== m ? 'hors-mois' : ''} ${j === auj ? 'auj' : ''} ${!we && estEnVacances(j) ? 'vacances' : ''} ${we ? 'we' : ''}">
        <button class="cal-num" data-ajout-evt-date="${j}" title="Ajouter un événement le ${dj.toLocaleDateString('fr-FR')}">${dj.getDate()}</button>
        ${evs.map((e) => { const c = categorie(e.categorieId); return `<button class="cal-evt" style="--c:${c?.couleur || '#cfd5e4'}" data-editer-evt="${e.id}">${e.debut ? `<b>${esc(heureFr(e.debut))}</b> ` : ''}${esc(e.titre)}</button>`; }).join('')}
      </div>`;
    }).join('')}
  </div>
  <p class="note">Les jours hachurés sont des vacances scolaires (dates des périodes réglables dans Réglages). Clique sur un numéro de jour pour ajouter un événement.</p>`;
}

export function rendu([vue, mois]) {
  return vue === 'calendrier' ? rendreCalendrier(mois) : rendre108();
}

// ───────────────────────── Modales ─────────────────────────
const DUREES = [30, 45, 60, 90, 120, 180];

function editerEvenement(ev, defauts = {}) {
  const e = ev || { id: uid(), categorieId: defauts.categorieId ?? P().categories[0]?.id ?? null, date: defauts.date || isoDate(), debut: '17:00', duree: 60, titre: '', description: '' };
  modale({
    titre: ev ? 'Modifier l’événement' : 'Nouvel événement',
    contenu: `<form class="form-evt-108">
      <label class="champ"><span>Titre</span><input name="titre" required value="${esc(e.titre)}" placeholder="Conseil des maîtres, APC lecture…"></label>
      <div class="ligne-champs">
        <label class="champ"><span>Catégorie</span><select name="categorieId"><option value="">— hors 108 h —</option>${P().categories.map((c) => `<option value="${c.id}" ${c.id === e.categorieId ? 'selected' : ''}>${esc(c.nom)}</option>`).join('')}</select></label>
        <label class="champ"><span>Date</span><input type="date" name="date" required value="${e.date}"></label>
        <label class="champ"><span>Début</span><input type="time" name="debut" value="${esc(e.debut)}" step="300"></label>
      </div>
      <div class="champ"><span>Durée</span><div class="durees"><div class="segments">${DUREES.map((d) => `<button type="button" data-d="${d}" class="${e.duree === d ? 'actif' : ''}">${fmtDuree(d)}</button>`).join('')}</div>
        <label class="duree-libre"><input type="number" name="duree" min="0" max="600" value="${e.duree || 0}"> min</label></div></div>
      <label class="champ"><span>Description</span><textarea name="description" rows="3">${esc(e.description)}</textarea></label>
      <div class="modale-pied">
        ${ev ? `<div class="boutons"><button type="button" class="btn btn-danger" data-suppr>${icone('poubelle', 15)} Supprimer</button><button type="button" class="btn" data-dupliquer>${icone('copier', 15)} Dupliquer</button></div>` : '<span></span>'}
        <button class="btn btn-primaire">Enregistrer</button>
      </div></form>`,
    onMonte(racine, fermer) {
      const f = racine.querySelector('form');
      f.querySelectorAll('[data-d]').forEach((b) => b.addEventListener('click', () => {
        f.duree.value = b.dataset.d;
        f.querySelectorAll('[data-d]').forEach((x) => x.classList.toggle('actif', x === b));
      }));
      f.addEventListener('submit', (x) => {
        x.preventDefault();
        const v = { titre: f.titre.value.trim(), categorieId: f.categorieId.value || null, date: f.date.value, debut: f.debut.value, duree: Number(f.duree.value) || 0, description: f.description.value.trim() };
        maj((s) => {
          const ex = s.planner108.evenements.find((y) => y.id === e.id);
          if (ex) Object.assign(ex, v); else s.planner108.evenements.push({ id: e.id, ...v });
        });
        fermer();
      });
      racine.querySelector('[data-suppr]')?.addEventListener('click', () => { maj((s) => { s.planner108.evenements = s.planner108.evenements.filter((y) => y.id !== e.id); }); fermer(); toast('Événement supprimé'); });
      racine.querySelector('[data-dupliquer]')?.addEventListener('click', () => {
        maj((s) => { s.planner108.evenements.push({ ...e, id: uid(), date: ajouterJours(e.date, 7) }); });
        fermer(); toast('Copie créée la semaine suivante', 'ok');
      });
    },
  });
}

function editerCategorie(cat) {
  const c = cat || { id: uid(), nom: '', couleur: COULEURS[P().categories.length % COULEURS.length], budget: 0 };
  const autres = P().categories.filter((x) => x.id !== c.id && !x.inclusDans);
  modale({
    titre: cat ? 'Modifier la catégorie' : 'Nouvelle catégorie',
    contenu: `<form>
      <div class="ligne-champs">
        <label class="champ"><span>Nom</span><input name="nom" required value="${esc(c.nom)}"></label>
        <label class="champ"><span>Couleur</span><input type="color" name="couleur" value="${c.couleur}"></label>
      </div>
      <div class="ligne-champs">
        <label class="champ"><span>Budget annuel (heures)</span><input type="number" name="budget" min="0" step="0.5" value="${(c.budget || 0) / 60}"></label>
        <label class="champ"><span>Compte dans</span><select name="inclusDans"><option value="">— budget propre —</option>${autres.map((x) => `<option value="${x.id}" ${x.id === c.inclusDans ? 'selected' : ''}>${esc(x.nom)}</option>`).join('')}</select></label>
      </div>
      <p class="note">Répartition réglementaire : 36 h d’APC, 48 h de travaux en équipe, relations avec les parents et suivi des PPS, 18 h d’animations pédagogiques et de formation, 6 h de conseils d’école. Une catégorie qui « compte dans » une autre (ex. réunions parents dans les 48 h) n’a pas de budget propre.</p>
      <div class="modale-pied">${cat ? `<button type="button" class="btn btn-danger" data-suppr>${icone('poubelle', 15)} Supprimer</button>` : '<span></span>'}<button class="btn btn-primaire">Enregistrer</button></div></form>`,
    onMonte(racine, fermer) {
      const f = racine.querySelector('form');
      f.addEventListener('submit', (x) => {
        x.preventDefault();
        const v = { nom: f.nom.value.trim(), couleur: f.couleur.value, inclusDans: f.inclusDans.value || undefined, budget: f.inclusDans.value ? 0 : Math.round(Number(f.budget.value) * 60) || 0 };
        maj((s) => {
          const ex = s.planner108.categories.find((y) => y.id === c.id);
          if (ex) Object.assign(ex, v); else s.planner108.categories.push({ id: c.id, ...v });
        });
        fermer();
      });
      racine.querySelector('[data-suppr]')?.addEventListener('click', () => {
        const n = P().evenements.filter((e) => e.categorieId === c.id).length;
        if (n && !confirm(`${n} événement(s) passeront en « hors 108 h ». Continuer ?`)) return;
        maj((s) => {
          s.planner108.categories = s.planner108.categories.filter((y) => y.id !== c.id).map((y) => (y.inclusDans === c.id ? { ...y, inclusDans: undefined } : y));
          s.planner108.evenements.forEach((e) => { if (e.categorieId === c.id) e.categorieId = null; });
        });
        fermer();
      });
    },
  });
}

function imprimer108() {
  const cats = P().categories;
  document.getElementById('impression').innerHTML = `<header><h1>Suivi des 108 heures — ${esc(etat.reglages.annee)}</h1><p>${esc(etat.reglages.classe)}</p></header>
    <table><thead><tr><th>Date</th><th>Horaire</th><th>Catégorie</th><th>Intitulé</th><th>Durée</th></tr></thead><tbody>
    ${[...P().evenements].filter((e) => e.categorieId).sort((a, b) => (a.date + a.debut).localeCompare(b.date + b.debut)).map((e) => `<tr><td>${parseISO(e.date).toLocaleDateString('fr-FR')}</td><td>${esc(heureFr(e.debut))}</td><td>${esc(categorie(e.categorieId)?.nom || '')}</td><td>${esc(e.titre)}${e.description ? `<br><small>${esc(e.description)}</small>` : ''}</td><td>${fmtDuree(e.duree || 0)}</td></tr>`).join('')}
    </tbody></table>
    <h2>Totaux</h2><table><tbody>${cats.filter((c) => !c.inclusDans).map((c) => { const x = cumul(c.id); return `<tr><td>${esc(c.nom)}</td><td>${fmtDuree(x.fait)} effectuées</td><td>${fmtDuree(x.planifie)} planifiées</td><td>${fmtDuree(c.budget)} dues</td></tr>`; }).join('')}</tbody></table>`;
  window.print();
}

export function brancher(racine) {
  racine.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const d = b.dataset;
    if ('ajoutEvt' in d) editerEvenement(null, { categorieId: d.ajoutEvt || null });
    if (d.ajoutEvtDate) editerEvenement(null, { date: d.ajoutEvtDate });
    if (d.editerEvt) editerEvenement(P().evenements.find((x) => x.id === d.editerEvt));
    if (d.editerCat) editerCategorie(categorie(d.editerCat));
    if ('ajoutCat' in d) editerCategorie(null);
    if ('reglages108' in d) {
      modale({
        titre: 'Catégories et budgets',
        contenu: `<ul class="liste-cats">${P().categories.map((c) => `<li><span class="cat-carre" style="background:${c.couleur}"></span><span>${esc(c.nom)}</span><small>${c.inclusDans ? `dans ${esc(categorie(c.inclusDans)?.nom || '')}` : fmtDuree(c.budget || 0)}</small><button class="btn" data-cat="${c.id}">${icone('crayon', 14)} Modifier</button></li>`).join('')}</ul>
          <div class="modale-pied"><button class="btn" data-reinit-cats>Rétablir la répartition 36 / 48 / 18 / 6</button><button class="btn btn-primaire" data-nouvelle-cat>${icone('plus', 15)} Catégorie</button></div>`,
        onMonte(r, fermer) {
          r.addEventListener('click', (x) => {
            const bb = x.target.closest('button');
            if (!bb) return;
            if (bb.dataset.cat) { fermer(); editerCategorie(categorie(bb.dataset.cat)); }
            if ('nouvelleCat' in bb.dataset) { fermer(); editerCategorie(null); }
            if ('reinitCats' in bb.dataset && confirm('Remettre les budgets réglementaires sur les catégories existantes du même nom ?')) {
              const ref = { 'A.P.C': 36, Concertations: 48, 'Animations pédagogiques': 18, "Conseils d'école": 6 };
              maj((st) => st.planner108.categories.forEach((c) => { if (ref[c.nom] && !c.inclusDans) c.budget = ref[c.nom] * 60; }));
              fermer();
            }
          });
        },
      });
    }
    if ('imprimer108' in d) imprimer108();
    if ('voirPlus' in d) { b.previousElementSibling.classList.toggle('ouvert'); b.textContent = b.previousElementSibling.classList.contains('ouvert') ? 'Voir moins' : 'Voir plus'; }
  });
}
