// Programmations (par période) et progressions (par semaine), construites sur le référentiel du programme.
// La couleur de chaque objectif vient du cahier journal : ce qui a réellement été travaillé, pas seulement prévu.

import { etat, maj, uid, couverture, matiere } from '../store.js';
import { esc, modale, toast, isoDate, dateLongue } from '../util.js';
import { icone } from '../icones.js';
import { referentiel } from '../api.js';
import { colonnes, COULEURS_PERIODES, periodeDe } from '../periodes.js';

let REF = null;
referentiel().then((r) => { REF = r; }).catch(() => {});

const trouver = (id) => etat.programmations.find((p) => p.id === id);
const cleLigne = (it) => `${it.domaine}|${it.sousDomaine}`;

function lignesProgrammation(p) {
  if (!REF) return [];
  const items = REF.items.filter((i) => i.matiere === p.matiere && i.niveau === p.niveau);
  const groupes = new Map();
  for (const it of items) {
    const k = cleLigne(it);
    if (!groupes.has(k)) groupes.set(k, { cle: k, domaine: it.domaine, sousDomaine: it.sousDomaine, items: [] });
    groupes.get(k).items.push(it);
  }
  return [...groupes.values()];
}

function statut(id, col, cov, auj) {
  const c = cov.get(id);
  if (c) return { cls: 'st-fait', titre: `Travaillé ${c.n} fois — dernière fois le ${dateLongue(c.dates.at(-1))}` };
  if (col.fin < auj) return { cls: 'st-retard', titre: 'Prévu sur une période passée, pas encore dans le cahier journal' };
  if (col.debut <= auj && auj <= col.fin) return { cls: 'st-encours', titre: 'Prévu maintenant' };
  return { cls: 'st-avenir', titre: 'À venir' };
}

// ───────────────────────── Liste ─────────────────────────
function rendreListe() {
  const cov = couverture();
  return `
  <div class="entete-page">
    <div><p class="surtitre">Programmations</p><h1>Programmations et progressions</h1></div>
    <a class="btn btn-primaire" href="#/programmations/nouveau">${icone('plus', 16)} Créer</a>
  </div>
  ${etat.programmations.length ? `<div class="cartes cartes-seq">${etat.programmations.map((p) => {
    const ids = [...new Set(Object.values(p.cellules).flatMap((cols) => Object.values(cols).flat()))];
    const faits = ids.filter((id) => cov.has(id)).length;
    return `<a class="carte carte-seq" href="#/programmations/${p.id}">
      <div class="carte-haut"><span class="etiquette ${p.type === 'semaines' ? 'etiquette-orange' : 'etiquette-verte'}">${p.type === 'semaines' ? 'Progression · semaines' : 'Programmation · périodes'}</span></div>
      <h2>${esc(p.titre)}</h2>
      <p>${esc(p.matiere)} · ${esc(p.niveau)} · ${ids.length} objectif${ids.length > 1 ? 's' : ''} placé${ids.length > 1 ? 's' : ''}, ${faits} travaillé${faits > 1 ? 's' : ''}</p>
      <div class="jauge"><span style="width:${ids.length ? Math.round((faits / ids.length) * 100) : 0}%"></span></div>
    </a>`;
  }).join('')}</div>`
  : `<div class="vide-jour">${icone('programmation', 34)}<h2>Aucune programmation</h2><p>Répartis les objectifs du programme sur l’année ; le cahier journal montrera ensuite ce qui a vraiment été travaillé.</p><a class="btn btn-primaire" href="#/programmations/nouveau">${icone('plus', 16)} Créer</a></div>`}`;
}

function rendreChoix() {
  const vignette = (etiquettes, couleurs, barre) => `<div class="vignette" aria-hidden="true">
    <div class="vignette-tetes">${etiquettes.map((t, i) => `<span style="background:${couleurs[i]}">${t}</span>`).join('')}</div>
    <div class="vignette-barre" style="background:${barre}"></div>
    <div class="vignette-grille">${'<i></i>'.repeat(8)}</div></div>`;
  return `
  <div class="choix-creation">
    <a class="btn-icone retour" href="#/programmations" aria-label="Retour">${icone('gauche')}</a>
    <h1>Que voulez-vous créer ?</h1>
    <div class="choix-cartes">
      <button class="carte choix-carte" data-type="semaines"><h2>Des progressions</h2><p>Détaillez par semaine</p>${vignette(['Semaine 1', 'Semaine 2', 'Sem'], ['#fde68a', '#fdba8c', '#a5b4fc'], '#fca5a5')}</button>
      <button class="carte choix-carte" data-type="periodes"><h2>Des programmations</h2><p>Détaillez par période</p>${vignette(['Période 1', 'Période 2', 'P'], ['#bbf7d0', '#fbcfe8', '#bae6fd'], '#d9f99d')}</button>
    </div>
  </div>`;
}

// ───────────────────────── Éditeur ─────────────────────────
function rendreProgrammation(p) {
  if (!REF) return '<div class="panneau-ia chargement"><span class="spinner"></span>Chargement du programme…</div>';
  const cols = colonnes(p.type);
  const lignes = lignesProgrammation(p);
  const cov = couverture();
  const auj = isoDate();
  const parId = new Map(REF.items.map((i) => [i.id, i]));
  const tous = lignes.flatMap((l) => l.items.map((i) => i.id));
  const places = new Set(Object.values(p.cellules).flatMap((c) => Object.values(c).flat()));
  const faits = [...places].filter((id) => cov.has(id)).length;
  const retard = lignes.reduce((n, l) => n + cols.reduce((m, c) => m + (p.cellules[l.cle]?.[c.id] || []).filter((id) => statut(id, c, cov, auj).cls === 'st-retard').length, 0), 0);
  const horsProg = [...cov.keys()].filter((id) => tous.includes(id) && !places.has(id)).length;
  const seqs = etat.sequences.filter((s) => s.rattachement?.progId === p.id);
  const pc = periodeDe(auj);

  let domainePrec = '';
  const corps = lignes.map((l) => {
    const cells = p.cellules[l.cle] || {};
    const nbPlaces = l.items.filter((i) => places.has(i.id)).length;
    const titreDom = l.domaine !== domainePrec ? `<tr class="ligne-domaine"><th colspan="${cols.length + 1}">${esc(l.domaine)}</th></tr>` : '';
    domainePrec = l.domaine;
    return `${titreDom}<tr>
      <th class="col-sd"><span>${esc(l.sousDomaine)}</span><small class="${nbPlaces === l.items.length ? 'complet' : ''}">${nbPlaces}/${l.items.length} placés</small></th>
      ${cols.map((c) => `<td class="${c.debut <= auj && auj <= c.fin ? 'col-actuelle' : ''}">
        ${(cells[c.id] || []).map((id) => { const it = parId.get(id); const st = statut(id, c, cov, auj); return `<span class="obj ${st.cls}" title="${esc(`${it?.libelle || id}\n${st.titre}`)}">${esc((it?.libelle || id).replace(/\.$/, ''))}</span>`; }).join('')}
        <button class="ajout-cellule" data-ligne="${esc(l.cle)}" data-col="${c.id}" aria-label="Placer des objectifs : ${esc(l.sousDomaine)}, ${esc(c.libelle)}">${icone('plus', 14)}</button>
      </td>`).join('')}
    </tr>`;
  }).join('');

  return `
  <div class="entete-page">
    <div>
      <p class="surtitre">${p.type === 'semaines' ? 'Progression' : 'Programmation'} · ${esc(p.matiere)} · ${esc(p.niveau)}</p>
      <input class="titre-prog" data-titre-prog value="${esc(p.titre)}" aria-label="Titre">
    </div>
    <div class="nav-date">
      <button class="btn" data-imprimer-prog>${icone('imprimer', 16)} Imprimer</button>
      <button class="btn btn-danger" data-suppr-prog>${icone('poubelle', 15)} Supprimer</button>
    </div>
  </div>
  <div class="barre-jour">
    <p><strong>${places.size}</strong> objectifs placés sur ${tous.length} · <strong>${faits}</strong> travaillés dans le cahier journal${retard ? ` · <strong class="txt-retard">${retard}</strong> en retard` : ''}${horsProg ? ` · ${horsProg} travaillé${horsProg > 1 ? 's' : ''} hors programmation` : ''}${pc ? ` · période ${pc} en cours` : ' · vacances'}</p>
    <div class="legende"><span class="obj st-fait">travaillé</span><span class="obj st-encours">prévu maintenant</span><span class="obj st-retard">en retard</span><span class="obj st-avenir">à venir</span></div>
  </div>
  <div class="prog-scroll">
    <table class="prog prog-${p.type}">
      <thead>
        <tr><th class="col-sd"></th>${cols.map((c) => `<th class="${c.debut <= auj && auj <= c.fin ? 'col-actuelle' : ''}"><span class="tete-col" style="background:${COULEURS_PERIODES[(c.periode - 1) % 5]}">${esc(c.libelle)}</span><small>${esc(c.sous)}</small></th>`).join('')}</tr>
        <tr class="ligne-seq"><th class="col-sd">Séquences</th>${cols.map((c) => `<td>${seqs.filter((s) => s.rattachement.col === c.id).map((s) => `<a class="seq-puce" href="#/fiches/${s.id}/sommaire" style="--c:${matiere(s.matiereId).couleur}">${esc(s.titre)}</a>`).join('')}</td>`).join('')}</tr>
      </thead>
      <tbody>${corps}</tbody>
    </table>
  </div>`;
}

export function rendu([id]) {
  if (!id) return rendreListe();
  if (id === 'nouveau') return rendreChoix();
  const p = trouver(id);
  return p ? rendreProgrammation(p) : '<div class="vide-jour"><h2>Programmation introuvable</h2><a class="btn" href="#/programmations">Retour</a></div>';
}

function creer(type) {
  modale({
    titre: type === 'semaines' ? 'Nouvelle progression (par semaine)' : 'Nouvelle programmation (par période)',
    contenu: `<form>
      <div class="ligne-champs">
        <label class="champ"><span>Discipline</span><select name="matiere"><option>Mathématiques</option><option>Français</option></select></label>
        <label class="champ"><span>Niveau</span><select name="niveau">${['CP', 'CE1', 'CE2'].map((n) => `<option ${n === etat.reglages.niveau ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
      </div>
      <label class="champ"><span>Titre</span><input name="titre" placeholder="ex. Mathématiques CE2 ${etat.reglages.annee}"></label>
      <p class="note">Les lignes sont les sous-domaines du programme 2024 ; tu places ensuite les objectifs ${type === 'semaines' ? 'semaine par semaine' : 'période par période'}.</p>
      <div class="modale-pied"><span></span><button class="btn btn-primaire">Créer</button></div></form>`,
    onMonte(racine, fermer) {
      racine.querySelector('form').addEventListener('submit', (e) => {
        e.preventDefault();
        const f = Object.fromEntries(new FormData(e.target));
        const p = { id: uid(), type, matiere: f.matiere, niveau: f.niveau, titre: f.titre.trim() || `${f.matiere} ${f.niveau} ${etat.reglages.annee}`, cellules: {} };
        maj((s) => { s.programmations.unshift(p); }, { rendu: false });
        fermer();
        location.hash = `#/programmations/${p.id}`;
      });
    },
  });
}

function editerCellule(p, cle, colId, rerendre) {
  const ligne = lignesProgrammation(p).find((l) => l.cle === cle);
  const col = colonnes(p.type).find((c) => c.id === colId);
  const cov = couverture();
  const ailleurs = (id) => Object.entries(p.cellules[cle] || {}).filter(([c, ids]) => c !== colId && ids.includes(id)).map(([c]) => c);
  const actuels = new Set(p.cellules[cle]?.[colId] || []);
  modale({
    titre: `${ligne.sousDomaine} · ${col.libelle}`,
    large: true,
    contenu: `<p class="note">${esc(p.matiere)} · ${esc(p.niveau)} · ${esc(col.sous)}</p>
      <div class="resultats-ref">${ligne.items.map((it) => `<label class="item-ref"><input type="checkbox" value="${esc(it.id)}" ${actuels.has(it.id) ? 'checked' : ''}>
        <span><span class="item-lib">${esc(it.libelle)}</span><small><code>${esc(it.id)}</code>${ailleurs(it.id).length ? ` · aussi en ${ailleurs(it.id).join(', ')}` : ''}${cov.has(it.id) ? ` · <span class="txt-fait">travaillé ${cov.get(it.id).n} fois</span>` : ''}${it.repere ? ` · ${esc(it.repere)}` : ''}</small></span></label>`).join('')}</div>
      <div class="modale-pied"><span class="note">Un objectif peut revenir sur plusieurs ${p.type === 'semaines' ? 'semaines' : 'périodes'} (réactivation).</span><button class="btn btn-primaire" data-valider-cellule>Enregistrer</button></div>`,
    onMonte(racine, fermer) {
      racine.querySelector('[data-valider-cellule]').addEventListener('click', () => {
        const ids = [...racine.querySelectorAll('input:checked')].map((x) => x.value);
        maj((s) => {
          const q = s.programmations.find((x) => x.id === p.id);
          q.cellules[cle] ??= {};
          if (ids.length) q.cellules[cle][colId] = ids; else delete q.cellules[cle][colId];
        });
        fermer();
      });
    },
  });
}

function imprimerProg(p) {
  const zone = document.getElementById('impression');
  const tableau = document.querySelector('.prog').cloneNode(true);
  tableau.querySelectorAll('.ajout-cellule').forEach((b) => b.remove());
  zone.innerHTML = `<header><h1>${esc(p.titre)}</h1><p>${p.type === 'semaines' ? 'Progression' : 'Programmation'} · ${esc(p.matiere)} · ${esc(p.niveau)} · ${esc(etat.reglages.classe)} · ${esc(etat.reglages.annee)}</p></header>`;
  zone.append(tableau);
  zone.insertAdjacentHTML('beforeend', '<footer>Objectifs : programmes du cycle 2 (BO n°41 du 31/10/2024). Vert : travaillé d’après le cahier journal.</footer>');
  document.body.classList.add('impression-paysage');
  window.print();
  setTimeout(() => document.body.classList.remove('impression-paysage'), 500);
}

export function brancher(racine, [id], rerendre) {
  if (!REF) referentiel().then((r) => { REF = r; setTimeout(rerendre, 0); });
  racine.querySelectorAll('[data-type]').forEach((b) => b.addEventListener('click', () => creer(b.dataset.type)));
  const p = trouver(id);
  if (!p) return;
  racine.querySelector('[data-titre-prog]')?.addEventListener('input', (e) => maj((s) => { s.programmations.find((x) => x.id === p.id).titre = e.target.value; }, { rendu: false }));
  racine.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.ligne) editerCellule(p, b.dataset.ligne, b.dataset.col, rerendre);
    if ('imprimerProg' in b.dataset) imprimerProg(p);
    if ('supprProg' in b.dataset && confirm(`Supprimer « ${p.titre} » ? Les séquences rattachées seront simplement détachées.`)) {
      maj((s) => {
        s.programmations = s.programmations.filter((x) => x.id !== p.id);
        s.sequences.forEach((q) => { if (q.rattachement?.progId === p.id) q.rattachement = null; });
      }, { rendu: false });
      location.hash = '#/programmations';
      toast('Programmation supprimée');
    }
  });
}
