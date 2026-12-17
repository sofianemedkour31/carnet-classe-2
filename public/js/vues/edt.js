// Emploi du temps type : la trame qui génère chaque journée du cahier journal.
import { etat, maj, matiere, creneauxDuJour, uid, JOURS, COULEURS } from '../store.js';
import { esc, modale, minutes, duree, fmtDuree, toast } from '../util.js';
import { icone } from '../icones.js';
import * as ulis from './ulis.js';

const PX = 1.15; // pixels par minute

export function rendu(params = []) {
  if (params[0] === 'ulis') return ulis.rendu(params.slice(1));
  const jours = JOURS.filter((j) => etat.reglages.joursClasse.includes(j));
  const tous = etat.edt.creneaux.filter((c) => jours.includes(c.jour));
  const debut = Math.min(8 * 60, ...tous.map((c) => minutes(c.debut)));
  const fin = Math.max(16 * 60 + 30, ...tous.map((c) => minutes(c.fin)));
  const heures = [];
  for (let h = Math.ceil(debut / 60) * 60; h <= fin; h += 60) heures.push(h);
  const dizaines = [];
  for (let m = Math.ceil(debut / 10) * 10; m <= fin; m += 10) if (m % 60) dizaines.push(m);

  return `
  <div class="entete-page">
    <div><p class="surtitre">Emploi du temps · Ma classe</p><h1>Semaine type</h1></div>
    <div class="nav-date">
      <button class="btn" data-matieres>${icone('livre', 16)} Disciplines</button>
      <button class="btn btn-primaire" data-ajouter>${icone('plus', 16)} Créneau</button>
    </div>
  </div>
  <fieldset class="jours-classe"><legend>Jours de classe</legend>
    ${JOURS.map((j) => `<label><input type="checkbox" data-jour="${j}" ${etat.reglages.joursClasse.includes(j) ? 'checked' : ''}> ${j}</label>`).join('')}
  </fieldset>
  <div class="edt" style="--cols:${jours.length}">
    <div class="edt-heures" style="height:${(fin - debut) * PX}px">${heures.map((h) => `<span style="top:${(h - debut) * PX}px">${h / 60}h</span>`).join('')}</div>
    ${jours.map((j) => `
      <div class="edt-col">
        <h3>${j}<small>${fmtDuree(creneauxDuJour(j).filter((c) => !matiere(c.matiereId).pause).reduce((s, c) => s + duree(c), 0))}</small></h3>
        <input class="libelle-jour" data-libelle-jour="${j}" value="${esc(etat.reglages.libellesJours?.[j] || '')}" placeholder="niveau(x)" aria-label="Niveau(x) du ${j}">
        <div class="edt-piste" style="height:${(fin - debut) * PX}px">
          ${dizaines.map((m) => `<i class="ligne-10" style="top:${(m - debut) * PX}px"></i>`).join('')}
          ${heures.map((h) => `<i class="ligne-h" style="top:${(h - debut) * PX}px"></i>`).join('')}
          ${creneauxDuJour(j).map((c) => {
            const m = matiere(c.matiereId);
            const h = duree(c) * PX;
            return `<button class="edt-creneau ${m.pause ? 'pause' : ''} ${h < 34 ? 'court' : ''}" data-creneau="${c.id}" style="top:${(minutes(c.debut) - debut) * PX}px;height:${h}px;--c:${m.couleur}" title="${esc(`${c.debut}–${c.fin} ${m.nom} ${c.intitule || ''}`)}">
              <span class="edt-h">${esc(c.debut)}–${esc(c.fin)}</span><strong>${esc(m.nom)}</strong>${c.intitule && h >= 50 ? `<span class="edt-i">${esc(c.intitule)}</span>` : ''}${c.niveau && h >= 50 ? `<span class="edt-niv">${esc(c.niveau)}</span>` : ''}</button>`;
          }).join('')}
        </div>
      </div>`).join('')}
  </div>`;
}

function formCreneau(c) {
  c ??= {}; // nouveau créneau : editerCreneau(null)
  const jours = JOURS;
  return `<form class="form-creneau">
    <div class="ligne-champs">
      <label class="champ"><span>Jour</span><select name="jour">${jours.map((j) => `<option ${j === (c.jour || 'lundi') ? 'selected' : ''}>${j}</option>`).join('')}</select></label>
      <label class="champ"><span>Début</span><input type="time" name="debut" value="${esc(c.debut || '08:30')}" required step="300"></label>
      <label class="champ"><span>Fin</span><input type="time" name="fin" value="${esc(c.fin || '09:30')}" required step="300"></label>
    </div>
    <label class="champ"><span>Discipline</span><select name="matiereId">${etat.matieres.map((m) => `<option value="${m.id}" ${m.id === c.matiereId ? 'selected' : ''}>${esc(m.nom)}</option>`).join('')}</select></label>
    <div class="ligne-champs">
      <label class="champ"><span>Intitulé (facultatif)</span><input name="intitule" value="${esc(c.intitule || '')}" placeholder="Lecture, calcul mental, dictée…"></label>
      <label class="champ"><span>Niveau visé</span><select name="niveau"><option value="">Niveau de la classe (${esc(etat.reglages.niveau)})</option>${['CP', 'CE1', 'CE2'].map((n) => `<option ${n === c.niveau ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
    </div>
    <fieldset class="copier-vers"><legend>Copier aussi vers</legend>${jours.map((j) => `<label><input type="checkbox" name="copie" value="${j}"> ${j}</label>`).join('')}</fieldset>
    <div class="modale-pied">
      ${c.id ? `<button type="button" class="btn btn-danger" data-supprimer>${icone('poubelle', 15)} Supprimer</button>` : '<span></span>'}
      <button class="btn btn-primaire" type="submit">Enregistrer</button>
    </div></form>`;
}

function editerCreneau(c) {
  modale({
    titre: c ? 'Modifier le créneau' : 'Nouveau créneau',
    contenu: formCreneau(c),
    onMonte(racine, fermer) {
      const form = racine.querySelector('form');
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const fd = new FormData(form);
        const v = { jour: fd.get('jour'), debut: fd.get('debut'), fin: fd.get('fin'), matiereId: fd.get('matiereId'), intitule: fd.get('intitule').trim(), niveau: fd.get('niveau') || undefined };
        if (minutes(v.fin) <= minutes(v.debut)) { toast('La fin doit être après le début', 'erreur'); return; }
        const copies = fd.getAll('copie').filter((j) => j !== v.jour);
        maj((s) => {
          if (c) Object.assign(s.edt.creneaux.find((x) => x.id === c.id), v);
          else s.edt.creneaux.push({ id: uid(), ...v });
          for (const j of copies) s.edt.creneaux.push({ id: uid(), ...v, jour: j });
        });
        fermer();
      });
      racine.querySelector('[data-supprimer]')?.addEventListener('click', () => {
        maj((s) => { s.edt.creneaux = s.edt.creneaux.filter((x) => x.id !== c.id); });
        fermer();
        toast('Créneau supprimé (les séances déjà saisies restent dans le cahier journal)');
      });
    },
  });
}

function editerMatieres() {
  const ligne = (m) => `<li data-id="${m.id}">
    <input type="color" value="${m.couleur}" data-m="couleur" aria-label="Couleur">
    <input value="${esc(m.nom)}" data-m="nom" aria-label="Nom">
    <label class="petit"><input type="checkbox" data-m="pause" ${m.pause ? 'checked' : ''}> pause</label>
    <button class="btn-x" data-suppr aria-label="Supprimer">✕</button></li>`;
  modale({
    titre: 'Disciplines',
    contenu: `<p class="note">Une discipline marquée « pause » (récréation, cantine) apparaît dans l’emploi du temps mais pas dans le cahier journal.</p>
      <ul class="liste-matieres">${etat.matieres.map(ligne).join('')}</ul>
      <button class="btn" data-nouvelle>${icone('plus', 15)} Ajouter une discipline</button>`,
    onMonte(racine) {
      const liste = racine.querySelector('.liste-matieres');
      liste.addEventListener('input', (e) => {
        const li = e.target.closest('li');
        const champ = e.target.dataset.m;
        maj((s) => {
          const m = s.matieres.find((x) => x.id === li.dataset.id);
          m[champ] = champ === 'pause' ? e.target.checked : e.target.value;
        });
      });
      liste.addEventListener('click', (e) => {
        if (!e.target.closest('[data-suppr]')) return;
        const li = e.target.closest('li');
        const utilisee = etat.edt.creneaux.some((c) => c.matiereId === li.dataset.id);
        if (utilisee) { toast('Discipline utilisée dans l’emploi du temps : modifie d’abord les créneaux', 'erreur'); return; }
        maj((s) => { s.matieres = s.matieres.filter((m) => m.id !== li.dataset.id); });
        li.remove();
      });
      racine.querySelector('[data-nouvelle]').addEventListener('click', () => {
        const m = { id: uid(), nom: 'Nouvelle discipline', couleur: COULEURS[etat.matieres.length % COULEURS.length] };
        maj((s) => { s.matieres.push(m); });
        liste.insertAdjacentHTML('beforeend', ligne(m));
        liste.lastElementChild.querySelector('[data-m="nom"]').select();
      });
    },
  });
}

export function brancher(racine, params = [], rerendre) {
  if (params[0] === 'ulis') { ulis.brancher(racine, params.slice(1), rerendre); return; }
  racine.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.creneau) editerCreneau(etat.edt.creneaux.find((c) => c.id === b.dataset.creneau));
    if (b.hasAttribute('data-ajouter')) editerCreneau(null);
    if (b.hasAttribute('data-matieres')) editerMatieres();
  });
  racine.addEventListener('input', (e) => {
    const j = e.target.dataset.libelleJour;
    if (j) maj((s) => { s.reglages.libellesJours ??= {}; s.reglages.libellesJours[j] = e.target.value; }, { rendu: false });
  });
  racine.addEventListener('change', (e) => {
    if (!e.target.dataset.jour) return;
    maj((s) => {
      const set = new Set(s.reglages.joursClasse);
      e.target.checked ? set.add(e.target.dataset.jour) : set.delete(e.target.dataset.jour);
      s.reglages.joursClasse = JOURS.filter((j) => set.has(j));
    });
  });
}
