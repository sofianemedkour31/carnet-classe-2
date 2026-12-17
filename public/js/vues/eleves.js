// Élèves : une seule liste pour la classe et le dispositif ULIS, avec un profil d'accompagnement
// (points d'appui, obstacles, besoins, adaptations, plan, AESH) et des observations datées.
// Tout reste dans ce navigateur. Rien de cet écran n'est envoyé à Albert.

import { etat, maj, eleve, ulisEtat } from '../store.js';
import { esc, modale, toast, isoDate, fmtDuree, dateCourte } from '../util.js';
import { icone } from '../icones.js';
import { periodeDe, periodeProche } from '../periodes.js';
import { nouvelEleve, nomComplet, DISPOSITIFS, ADAPTATIONS, resumePeriode, etatBilan, NIVEAUX } from '../eleves.js';
import { totauxEleve, JOURS_ULIS } from '../ulis.js';

let filtre = 'tous';
let recherche = '';
const uid = () => Math.random().toString(36).slice(2, 9);
const NIV = ['', 'CP', 'CE1', 'CE2', 'CM1', 'CM2'];
const ETATS_BILAN = { vide: ['Bilan à faire', ''], notes: ['Notes prises', 'etiquette-orange'], redige: ['Bilan rédigé', 'etiquette-orange'], valide: ['Bilan validé', 'etiquette-verte'] };
const nomClasseRef = (id) => etat.ulis.classes.find((c) => c.id === id)?.nom || '';

function badges(e) {
  return [
    e.dansClasse ? '<span class="badge b-classe">Ma classe</span>' : '',
    e.ulis ? `<span class="badge b-ulis">ULIS${e.classeId ? ` · ${esc(nomClasseRef(e.classeId))}` : ''}</span>` : '',
    e.dispositif && !(e.ulis && e.dispositif === 'PPS') ? `<span class="badge b-plan">${esc(e.dispositif)}</span>` : e.ulis ? '<span class="badge b-plan">PPS</span>' : '',
    e.tempsPartiel && e.ulis ? '<span class="badge b-tp">temps partiel</span>' : '',
    e.profil?.aesh ? `<span class="badge b-aesh">AESH ${e.profil.aesh === 'individuelle' ? 'indiv.' : 'mutu.'}</span>` : '',
  ].join('');
}

// ───────────────────────── Liste ─────────────────────────
function rendreListe() {
  const tous = etat.eleves;
  const p = periodeProche();
  const n = { tous: tous.length, classe: tous.filter((e) => e.dansClasse).length, ulis: tous.filter((e) => e.ulis).length };
  const q = recherche.trim().toLowerCase();
  const liste = tous
    .filter((e) => filtre === 'tous' || (filtre === 'classe' ? e.dansClasse : e.ulis))
    .filter((e) => !q || nomComplet(e).toLowerCase().includes(q))
    .sort((a, b) => nomComplet(a).localeCompare(nomComplet(b), 'fr'));

  return `
  <div class="entete-page">
    <div><p class="surtitre">Élèves</p><h1>Élèves <small class="sous-titre">${tous.length} élève${tous.length > 1 ? 's' : ''}</small></h1></div>
    <div class="nav-date">
      <button class="btn" data-ajout-liste>${icone('copier', 15)} Ajouter une liste</button>
      <button class="btn btn-primaire" data-ajout-eleve>${icone('plus', 16)} Élève</button>
    </div>
  </div>
  ${tous.length ? `
  <div class="ug-barre">
    <div class="segments" role="group" aria-label="Filtrer">${[['tous', 'Tous'], ['classe', 'Ma classe'], ['ulis', 'Dispositif ULIS']].map(([k, l]) => `<button type="button" data-filtre="${k}" class="${filtre === k ? 'actif' : ''}">${l} <small>${n[k]}</small></button>`).join('')}</div>
    <input class="recherche-eleve" type="search" placeholder="Chercher un élève…" value="${esc(recherche)}" data-recherche aria-label="Chercher un élève">
    <span class="note marge-auto">${icone('verrou', 14)} Ces données restent sur cet appareil.</span>
  </div>
  <div class="carte carte-table">
    <table class="tab-totaux tab-eleves">
      <thead><tr><th>Élève</th><th>Situation</th><th>Projet individuel · P${p}</th><th></th></tr></thead>
      <tbody>${liste.map((e) => {
        const r = resumePeriode(e, p);
        const nb = e.carnet.objectifs.length;
        const [txt, cls] = ETATS_BILAN[etatBilan(e, p)];
        return `<tr>
          <td><a class="lien-eleve" href="#/eleves/${e.id}"><strong>${esc(nomComplet(e))}</strong></a>${e.niveau ? ` <small class="niv">${esc(e.niveau)}</small>` : ''}</td>
          <td><div class="badges">${badges(e) || '<small class="note">—</small>'}</div></td>
          <td>${nb ? `<span class="mini-niveaux" title="${NIVEAUX.map((x, i) => `${x.libelle} : ${r[i]}`).join('\n')}">${r.map((c, i) => (c ? `<i style="background:${NIVEAUX[i].couleur};flex:${c}"></i>` : '')).join('')}</span><small>${nb} objectif${nb > 1 ? 's' : ''}</small> <span class="etiquette ${cls}">${txt}</span>` : (e.ulis || e.dispositif ? '<small class="note">Aucun objectif</small>' : '')}</td>
          <td class="actions-ligne"><a class="btn btn-mini" href="#/eleves/${e.id}">Fiche</a>${e.ulis || e.dispositif || nb ? `<a class="btn btn-mini" href="#/carnets/${e.id}">${icone('carnet', 14)} Carnet</a>` : ''}</td>
        </tr>`;
      }).join('') || '<tr><td colspan="4" class="note">Aucun élève ne correspond.</td></tr>'}</tbody>
    </table>
  </div>` : `
  <div class="vide-jour">
    ${icone('eleves', 34)}
    <h2>Aucun élève pour l’instant</h2>
    <p>Une seule liste pour ta classe et le dispositif ULIS : un élève peut appartenir aux deux. Les élèves ULIS sont repris dans l’emploi du temps du dispositif et ont un carnet de suivi de leur projet individuel.</p>
    <div class="boutons"><button class="btn btn-primaire" data-ajout-liste>${icone('copier', 15)} Coller une liste de prénoms</button><button class="btn" data-ajout-eleve>${icone('plus', 15)} Un élève</button></div>
    <p class="note">${icone('verrou', 14)} Ces informations restent sur cet appareil et ne sont jamais envoyées à Albert.</p>
  </div>`}`;
}

function ajouterListe() {
  modale({
    titre: 'Ajouter une liste d’élèves',
    contenu: `<label class="champ"><span>Un élève par ligne (prénom, éventuellement nom ou initiale)</span><textarea rows="8" data-noms placeholder="Inès B.\nRayan\nLéa M."></textarea></label>
      <div class="ligne-champs">
        <label class="champ"><span>Appartenance</span><select data-groupe><option value="classe">Ma classe</option><option value="ulis">Dispositif ULIS</option><option value="deux">Les deux</option></select></label>
        <label class="champ"><span>Niveau</span><select data-niveau>${NIV.map((n) => `<option ${n === etat.reglages.niveau ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
      </div>
      <div class="modale-pied"><span class="note">${icone('verrou', 14)} Reste sur cet appareil.</span><button class="btn btn-primaire" data-ok>Ajouter</button></div>`,
    onMonte(racine, fermer) {
      racine.querySelector('[data-ok]').addEventListener('click', () => {
        const lignes = racine.querySelector('[data-noms]').value.split('\n').map((l) => l.trim()).filter(Boolean);
        if (!lignes.length) { toast('Colle au moins un prénom', 'erreur'); return; }
        const g = racine.querySelector('[data-groupe]').value;
        const niveau = racine.querySelector('[data-niveau]').value;
        maj((s) => {
          for (const l of lignes) {
            const [prenom, ...reste] = l.split(/\s+/);
            s.eleves.push(nouvelEleve({ prenom, nom: reste.join(' '), niveau, dansClasse: g !== 'ulis', ulis: g !== 'classe' }));
          }
        });
        fermer();
        toast(`${lignes.length} élève${lignes.length > 1 ? 's' : ''} ajouté${lignes.length > 1 ? 's' : ''}`, 'ok');
      });
    },
  });
}

// ───────────────────────── Fiche ─────────────────────────
const zone = (cle, titre, aide, valeur) => `<label class="champ"><span>${titre}</span>${aide ? `<small class="aide">${aide}</small>` : ''}<textarea rows="3" data-profil="${cle}">${esc(valeur || '')}</textarea></label>`;

function rendreFiche(id) {
  const e = eleve(id);
  if (!e) return `<div class="vide-jour"><h2>Élève introuvable</h2><a class="btn btn-primaire" href="#/eleves">Retour à la liste</a></div>`;
  const pr = e.profil;
  const u = ulisEtat();
  const t = e.ulis ? totauxEleve(u, e.id, u.periode) : null;
  const persos = (pr.adaptations || []).filter((a) => !ADAPTATIONS.includes(a));
  const obs = [...e.observations].sort((a, b) => b.date.localeCompare(a.date));

  return `
  <nav class="fil"><a href="#/eleves">Élèves</a> › <span>${esc(nomComplet(e))}</span></nav>
  <div class="entete-page">
    <div><h1>${esc(nomComplet(e))}${e.niveau ? ` <small class="sous-titre">${esc(e.niveau)}</small>` : ''}</h1><div class="badges">${badges(e)}</div></div>
    <div class="nav-date">
      ${e.ulis ? `<button class="btn" data-voir-edt>${icone('calendrier', 15)} Emploi du temps</button>` : ''}
      <a class="btn btn-primaire" href="#/carnets/${e.id}">${icone('carnet', 15)} Carnet de suivi</a>
      <button class="btn-icone btn-danger-ico" data-suppr-eleve aria-label="Supprimer l’élève">${icone('poubelle', 16)}</button>
    </div>
  </div>
  <p class="bandeau-local">${icone('verrou', 15)} Fiche conservée uniquement sur cet appareil (et dans tes exports). Elle n’est jamais envoyée à Albert ; pour un bilan, seules les notes du carnet partent, prénoms remplacés.</p>

  <div class="fiche-eleve">
    <div class="fe-col">
      <section class="carte">
        <h2>Identité et situation</h2>
        <div class="ligne-champs">
          <label class="champ"><span>Prénom</span><input data-e="prenom" value="${esc(e.prenom)}"></label>
          <label class="champ"><span>Nom ou initiale</span><input data-e="nom" value="${esc(e.nom)}"></label>
          <label class="champ"><span>Niveau</span><select data-e="niveau">${NIV.map((n) => `<option ${n === e.niveau ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
        </div>
        <div class="boutons">
          <label class="interrupteur"><input type="checkbox" data-bool="dansClasse" ${e.dansClasse ? 'checked' : ''}> Dans ma classe</label>
          <label class="interrupteur"><input type="checkbox" data-bool="ulis" ${e.ulis ? 'checked' : ''}> Élève du dispositif ULIS</label>
        </div>
        ${e.ulis ? `
        <div class="fe-ulis">
          <div class="ligne-champs">
            <label class="champ"><span>Classe de référence</span><select data-e="classeId"><option value="">—</option>${etat.ulis.classes.map((c) => `<option value="${c.id}" ${c.id === e.classeId ? 'selected' : ''}>${esc(c.nom)}</option>`).join('')}</select></label>
            <div class="champ"><span>Temps de scolarisation</span><label class="interrupteur"><input type="checkbox" data-bool="tempsPartiel" ${e.tempsPartiel ? 'checked' : ''}> Temps partiel</label></div>
          </div>
          ${etat.ulis.classes.length ? '' : '<p class="note">Les classes de référence se créent dans <a href="#/edt/ulis/parametres">les paramètres de l’emploi du temps ULIS</a>.</p>'}
          ${e.tempsPartiel ? `<div class="sports"><p class="note">Présences à l’école (hors de ces plages, l’élève est absent) :</p>
            ${e.presences.map((x, k) => `<div class="ligne-param sport"><span class="badge-presence">présent</span>
              <select data-pres="${k}" data-k="jour">${JOURS_ULIS.map((j) => `<option ${j === x.jour ? 'selected' : ''}>${j}</option>`).join('')}</select>
              <input type="time" data-pres="${k}" data-k="debut" value="${x.debut}"><span>→</span><input type="time" data-pres="${k}" data-k="fin" value="${x.fin}">
              <button class="btn-icone btn-danger-ico" data-suppr-pres="${k}" aria-label="Supprimer">${icone('poubelle', 15)}</button></div>`).join('')}
            <button class="btn btn-mini" data-ajout-pres>${icone('plus', 14)} Plage de présence</button></div>` : ''}
          <p class="fe-temps">Période ${u.periode} : <b>${t.RU ? fmtDuree(t.RU) : '0 h'}</b> en regroupement · <b>${t.CR ? fmtDuree(t.CR) : '0 h'}</b> de co-intervention en classe · <b>${t.AESH ? fmtDuree(t.AESH) : '0 h'}</b> avec l’AESH</p>
        </div>` : ''}
      </section>

      <section class="carte">
        <h2>Plan d’accompagnement</h2>
        <div class="ligne-champs">
          <label class="champ"><span>Cadre</span><select data-e="dispositif">${DISPOSITIFS.map((d) => `<option value="${d}" ${d === e.dispositif ? 'selected' : ''}>${d || 'Aucun'}</option>`).join('')}</select></label>
          <label class="champ"><span>Aide humaine (AESH)</span><select data-profil="aesh">${[['', 'Aucune'], ['individuelle', 'Individuelle'], ['mutualisee', 'Mutualisée']].map(([v, l]) => `<option value="${v}" ${v === pr.aesh ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
          ${pr.aesh ? `<label class="champ"><span>Heures notifiées / sem.</span><input type="number" min="0" step="0.5" data-profil="aeshHeures" value="${pr.aeshHeures || ''}"></label>` : ''}
          <label class="champ"><span>Prochaine échéance (ESS, équipe éducative…)</span><input type="date" data-profil="echeance" value="${esc(pr.echeance || '')}"></label>
        </div>
        ${zone('partenaires', 'Partenaires et suivis', 'SESSAD, orthophonie, CMP… (sans détail médical)', pr.partenaires)}
      </section>

      <section class="carte">
        <h2>Adaptations et aménagements</h2>
        <p class="note">Coche ce qui est mis en place ; ces choix sont repris dans le carnet et la fiche de co-intervention.</p>
        <div class="puces-eleves">${ADAPTATIONS.map((a) => `<label class="puce-eleve ${pr.adaptations.includes(a) ? 'actif' : ''}"><input type="checkbox" data-adapt="${esc(a)}" ${pr.adaptations.includes(a) ? 'checked' : ''}>${esc(a)}</label>`).join('')}
          ${persos.map((a) => `<label class="puce-eleve actif"><input type="checkbox" data-adapt="${esc(a)}" checked>${esc(a)}</label>`).join('')}</div>
        <form class="ajout-adapt"><input name="a" placeholder="Autre adaptation…" aria-label="Autre adaptation"><button class="btn btn-mini">${icone('plus', 14)} Ajouter</button></form>
      </section>
    </div>

    <div class="fe-col">
      <section class="carte">
        <h2>Profil de l’élève</h2>
        ${zone('pointsAppui', 'Points d’appui', 'Ce sur quoi on peut s’appuyer : réussites, intérêts, stratégies efficaces.', pr.pointsAppui)}
        ${zone('difficultes', 'Obstacles observés', 'Ce qui gêne l’accès aux apprentissages, décrit en situation.', pr.difficultes)}
        ${zone('besoins', 'Besoins', 'Ce dont l’élève a besoin pour apprendre (étayage, outils, organisation).', pr.besoins)}
      </section>

      <section class="carte">
        <h2>Observations</h2>
        <p class="note">Notes datées, rattachées à leur période : elles nourrissent le bilan du carnet.</p>
        <form class="ajout-obs">
          <input type="date" name="date" value="${isoDate()}" aria-label="Date">
          <textarea name="texte" rows="2" placeholder="Ce que tu as observé, en situation…" aria-label="Observation"></textarea>
          <button class="btn btn-primaire">${icone('plus', 15)} Noter</button>
        </form>
        ${obs.length ? `<ul class="liste-obs">${obs.map((o) => `<li><span class="obs-date">${esc(dateCourte(o.date))}<small>P${o.periode}</small></span><span class="obs-texte">${esc(o.texte)}</span><button class="btn-x" data-suppr-obs="${o.id}" aria-label="Supprimer">✕</button></li>`).join('')}</ul>` : ''}
      </section>
    </div>
  </div>`;
}

// ───────────────────────── Branchements ─────────────────────────
export function rendu([id]) {
  return id ? rendreFiche(id) : rendreListe();
}

export function brancher(racine, [id], rerendre) {
  if (!id) {
    racine.addEventListener('click', (ev) => {
      const b = ev.target.closest('button');
      if (!b) return;
      if (b.dataset.filtre) { filtre = b.dataset.filtre; rerendre(); }
      if ('ajoutListe' in b.dataset) ajouterListe();
      if ('ajoutEleve' in b.dataset) {
        const e = nouvelEleve({ prenom: '', niveau: etat.reglages.niveau, dansClasse: filtre !== 'ulis', ulis: filtre === 'ulis' });
        maj((s) => { s.eleves.push(e); }, { rendu: false });
        location.hash = `#/eleves/${e.id}`;
      }
    });
    racine.querySelector('[data-recherche]')?.addEventListener('input', (ev) => {
      recherche = ev.target.value;
      const pos = ev.target.selectionStart;
      rerendre();
      const champ = document.querySelector('[data-recherche]');
      champ?.focus(); champ?.setSelectionRange(pos, pos);
    });
    return;
  }

  const modif = (fn, rendu = false) => maj((s) => { const e = s.eleves.find((x) => x.id === id); if (e) fn(e, s); }, { rendu });
  racine.addEventListener('input', (ev) => {
    const el = ev.target, d = el.dataset;
    if (d.e && el.tagName !== 'SELECT') modif((e) => { e[d.e] = el.value; });
    if (d.profil && el.tagName === 'TEXTAREA') modif((e) => { e.profil[d.profil] = el.value; });
  });
  racine.addEventListener('change', (ev) => {
    const el = ev.target, d = ev.target.dataset;
    if (d.e && el.tagName === 'SELECT') modif((e) => { e[d.e] = el.value; if (d.e === 'classeId' && !e.niveau) e.niveau = etat.ulis.classes.find((c) => c.id === el.value)?.niveau || ''; }, true);
    if (d.profil && el.tagName !== 'TEXTAREA') modif((e) => { e.profil[d.profil] = el.type === 'number' ? Number(el.value) : el.value; }, el.tagName === 'SELECT');
    if (d.bool) {
      modif((e, s) => {
        e[d.bool] = el.checked;
        if (d.bool === 'ulis' && el.checked && !e.dispositif) e.dispositif = 'PPS';
        if (d.bool === 'ulis' && !el.checked) s.ulis.creneaux.forEach((c) => { c.eleves = (c.eleves || []).filter((x) => x !== id); });
        if (d.bool === 'tempsPartiel' && el.checked && !e.presences.length) e.presences = s.ulis.jours.map((j) => ({ id: uid(), jour: j, debut: s.ulis.journee.debut, fin: '12:00', periodes: [] }));
      }, true);
    }
    if (d.adapt !== undefined) modif((e) => { const set = new Set(e.profil.adaptations); el.checked ? set.add(d.adapt) : set.delete(d.adapt); e.profil.adaptations = [...set]; }, true);
    if (d.pres !== undefined) modif((e) => { e.presences[Number(d.pres)][d.k] = el.value; });
  });
  racine.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const f = Object.fromEntries(new FormData(ev.target));
    if (ev.target.matches('.ajout-adapt') && f.a?.trim()) modif((e) => { e.profil.adaptations = [...new Set([...e.profil.adaptations, f.a.trim()])]; }, true);
    if (ev.target.matches('.ajout-obs')) {
      if (!f.texte?.trim()) { toast('Écris d’abord l’observation', 'erreur'); return; }
      modif((e) => { e.observations.push({ id: uid(), date: f.date || isoDate(), periode: periodeDe(f.date) || periodeProche(f.date), texte: f.texte.trim() }); }, true);
      toast('Observation notée', 'ok');
    }
  });
  racine.addEventListener('click', (ev) => {
    const b = ev.target.closest('button');
    if (!b) return;
    const d = b.dataset;
    if (d.supprObs) modif((e) => { e.observations = e.observations.filter((o) => o.id !== d.supprObs); }, true);
    if ('ajoutPres' in d) modif((e, s) => { e.presences.push({ id: uid(), jour: s.ulis.jours[0], debut: s.ulis.journee.debut, fin: '12:00', periodes: [] }); }, true);
    if (d.supprPres !== undefined) modif((e) => { e.presences.splice(Number(d.supprPres), 1); }, true);
    if ('voirEdt' in d) { maj((s) => { s.ulis.vue = { ...(s.ulis.vue || {}), mode: 'eleve', id }; }, { rendu: false }); location.hash = '#/edt/ulis'; }
    if ('supprEleve' in d && confirm('Supprimer définitivement cet élève, son profil et son carnet ?')) {
      maj((s) => { s.eleves = s.eleves.filter((x) => x.id !== id); s.ulis.creneaux.forEach((c) => { c.eleves = (c.eleves || []).filter((x) => x !== id); }); }, { rendu: false });
      location.hash = '#/eleves';
      toast('Élève supprimé');
    }
  });
  if (!eleve(id)?.prenom) racine.querySelector('[data-e="prenom"]')?.focus();
}
