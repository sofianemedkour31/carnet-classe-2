// Tableau de bord : la journée en un coup d'œil, raccourcis vers les modules, planner et mémos.
import { etat, maj, matiere, creneauxDuJour, uid, couverture } from '../store.js';
import { esc, isoDate, dateLongue, nomJour, lundiDe, ajouterJours, dateCourte, duree, fmtDuree, parseISO } from '../util.js';
import { icone } from '../icones.js';

function resumeJour(date) {
  const cr = creneauxDuJour(nomJour(date)).filter((c) => !matiere(c.matiereId).pause);
  const se = etat.journal[date]?.seances || {};
  return { total: cr.length, titres: cr.filter((c) => se[c.id]?.titre?.trim()).length, comp: cr.filter((c) => se[c.id]?.competences?.length).length, cr, se };
}

function volumes() {
  const parMatiere = new Map();
  for (const c of etat.edt.creneaux) {
    const m = matiere(c.matiereId);
    if (m.pause) continue;
    parMatiere.set(m.nom, { m, min: (parMatiere.get(m.nom)?.min || 0) + duree(c) });
  }
  return [...parMatiere.values()].sort((a, b) => b.min - a.min);
}

export function rendu() {
  const auj = isoDate();
  const r = resumeJour(auj);
  const lundi = lundiDe(auj);
  const semaine = Array.from({ length: 7 }, (_, i) => ajouterJours(lundi, i));
  const evts = etat.planner108.evenements.filter((p) => p.date >= lundi && p.date <= semaine[6]).sort((a, b) => (a.date + (a.debut || '')).localeCompare(b.date + (b.debut || '')));
  const cat = (id) => etat.planner108.categories.find((c) => c.id === id);
  const plan108 = etat.planner108.evenements.filter((e) => e.categorieId).reduce((t, e) => t + (e.duree || 0), 0);
  const cov = couverture();
  const progs = etat.programmations;
  const placesProg = new Set(progs.flatMap((p) => Object.values(p.cellules).flatMap((c) => Object.values(c).flat())));
  const faitsProg = [...placesProg].filter((id) => cov.has(id)).length;
  const nbSeances = etat.sequences.reduce((n, q) => n + q.seances.length, 0);
  const vol = volumes();
  const total = vol.reduce((s, v) => s + v.min, 0);
  const prochain = r.cr.find((c) => !r.se[c.id]?.titre?.trim());
  const reperes = { 'Français': 600, 'Mathématiques': 300 }; // horaires hebdomadaires de référence au cycle 2 (en minutes)

  return `
  <div class="tableau-grille">
    <div class="tableau-principal">
      <h1 class="titre-date">${esc(dateLongue(auj))}</h1>

      <section class="carte carte-large">
        <div class="carte-ico">${icone('journal')}</div>
        <div class="carte-texte">
          <h2>Cahier journal</h2>
          ${r.total
            ? `<p>Aujourd’hui : ${r.total} séance${r.total > 1 ? 's' : ''} prévue${r.total > 1 ? 's' : ''}, ${r.titres} titrée${r.titres > 1 ? 's' : ''}, ${r.comp} avec compétences du programme.${prochain ? ` Prochaine à préparer : <strong>${esc(prochain.debut)} · ${esc(matiere(prochain.matiereId).nom)}</strong>.` : ''}</p>
               <div class="jauge" role="img" aria-label="${r.comp} séances sur ${r.total} avec compétences"><span style="width:${Math.round((r.comp / r.total) * 100)}%"></span></div>`
            : '<p>Pas de classe aujourd’hui d’après ton emploi du temps. Tu peux préparer un autre jour.</p>'}
          <a class="btn btn-contour" href="#/journal/${auj}">${icone('journal', 16)} Ouvrir le cahier journal</a>
        </div>
      </section>

      <div class="cartes">
        <section class="carte">
          <div class="carte-haut"><div class="carte-ico">${icone('calendrier')}</div><span class="etiquette etiquette-verte">${etat.edt.creneaux.length} créneaux</span></div>
          <h2>Emploi du temps</h2>
          <p>${fmtDuree(total)} d’enseignement par semaine.</p>
          <ul class="volumes">${vol.slice(0, 5).map(({ m, min }) => `<li><span class="vol-nom"><i style="background:${m.couleur}"></i>${esc(m.nom)}</span><span class="vol-val">${fmtDuree(min)}${reperes[m.nom] ? `<small> / ${fmtDuree(reperes[m.nom])} attendues</small>` : ''}</span></li>`).join('')}</ul>
          <a class="btn btn-primaire" href="#/edt">${icone('crayon', 15)} Modifier</a>
        </section>

        <section class="carte">
          <div class="carte-haut"><div class="carte-ico">${icone('etincelle')}</div><span class="etiquette etiquette-orange">Albert</span></div>
          <h2>Compétences du programme</h2>
          <p>Saisis le titre d’une séance : Albert retrouve l’objectif officiel correspondant (programmes 2024 du cycle 2, français et maths).</p>
          <button class="btn btn-primaire" data-action="assistant">${icone('etincelle', 15)} Essayer l’assistant</button>
        </section>

        <section class="carte">
          <div class="carte-haut"><div class="carte-ico">${icone('programmation')}</div><span class="etiquette ${progs.length ? 'etiquette-verte' : 'etiquette-orange'}">${progs.length} programmation${progs.length > 1 ? 's' : ''}</span></div>
          <h2>Programmations / progressions</h2>
          <p>${progs.length ? `${placesProg.size} objectifs du programme placés sur l’année, dont ${faitsProg} déjà travaillé${faitsProg > 1 ? 's' : ''} d’après le cahier journal.` : 'Planifiez vos apprentissages période par période ou semaine par semaine, et voyez ce qui a vraiment été travaillé.'}</p>
          ${progs.length ? `<div class="jauge"><span style="width:${placesProg.size ? Math.round((faitsProg / placesProg.size) * 100) : 0}%"></span></div>` : ''}
          <a class="btn btn-primaire" href="#/programmations${progs.length ? '' : '/nouveau'}">${icone(progs.length ? 'programmation' : 'plus', 15)} ${progs.length ? 'Ouvrir' : 'Ajouter'}</a>
        </section>

        <section class="carte">
          <div class="carte-haut"><div class="carte-ico">${icone('fiche')}</div><span class="etiquette ${nbSeances ? 'etiquette-verte' : 'etiquette-orange'}">${nbSeances} séance${nbSeances > 1 ? 's' : ''}</span></div>
          <h2>Fiches de prep</h2>
          <p>${etat.sequences.length ? `${etat.sequences.length} séquence${etat.sequences.length > 1 ? 's' : ''}. Objectifs, matériel et phases, avec Albert pour suggérer le programme et rédiger.` : 'Centralisez objectifs, matériel et étapes : vous gagnez du temps avant et pendant la classe.'}</p>
          <a class="btn btn-primaire" href="#/fiches">${icone(etat.sequences.length ? 'fiche' : 'plus', 15)} ${etat.sequences.length ? 'Ouvrir' : 'Ajouter'}</a>
        </section>
      </div>
    </div>

    <aside class="tableau-cote">
      <section class="planner">
        <h3>Planner</h3>
        <p class="planner-semaine">${dateCourte(lundi).replace('.', '')} → ${dateCourte(semaine[6]).replace('.', '')}</p>
        ${evts.length ? `<ul class="evts">${evts.map((p) => `<li><span class="evt-date">${esc(parseISO(p.date).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric' }))}</span><span>${cat(p.categorieId) ? `<i class="evt-pastille" style="background:${cat(p.categorieId).couleur}"></i>` : ''}${esc(p.titre)}${p.debut ? ` <small>${esc(p.debut.replace(':', 'h'))}</small>` : ''}</span><button class="btn-x" data-suppr-evt="${p.id}" aria-label="Supprimer">✕</button></li>`).join('')}</ul>`
          : '<p class="planner-vide">Ajoute tes réunions, projets et échéances de la semaine.</p>'}
        <p class="lien-108"><a href="#/planner">108 h : ${fmtDuree(plan108)} planifiées →</a></p>
        <form class="form-evt">
          <input type="date" name="date" value="${auj}" aria-label="Date" required>
          <input name="titre" placeholder="Réunion, sortie, échéance…" aria-label="Événement" required>
          <button class="btn-icone" aria-label="Ajouter l’événement">${icone('plus', 18)}</button>
        </form>
      </section>
      <section class="memos">
        <h3>Mémos</h3>
        ${etat.memos.map((m) => `<div class="memo"><textarea data-memo="${m.id}" aria-label="Mémo" rows="3">${esc(m.texte)}</textarea><button class="btn-x" data-suppr-memo="${m.id}" aria-label="Supprimer le mémo">✕</button></div>`).join('')}
        <button class="btn-ajout-memo" data-ajout-memo>${icone('plus', 16)} Nouveau mémo</button>
      </section>
    </aside>
  </div>`;
}

export function brancher(racine) {
  racine.querySelector('.form-evt').addEventListener('submit', (e) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target));
    if (!f.titre.trim()) return;
    maj((s) => { s.planner108.evenements.push({ id: uid(), categorieId: null, date: f.date, debut: '', duree: 0, titre: f.titre.trim(), description: '' }); });
  });
  racine.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.supprEvt) maj((s) => { s.planner108.evenements = s.planner108.evenements.filter((p) => p.id !== b.dataset.supprEvt); });
    if (b.dataset.supprMemo) maj((s) => { s.memos = s.memos.filter((m) => m.id !== b.dataset.supprMemo); });
    if (b.hasAttribute('data-ajout-memo')) {
      maj((s) => { s.memos.push({ id: uid(), texte: '' }); });
      racine.ownerDocument.querySelector('.memo:last-of-type textarea')?.focus();
    }
  });
  racine.addEventListener('input', (e) => {
    const t = e.target.closest('[data-memo]');
    if (t) maj((s) => { const m = s.memos.find((x) => x.id === t.dataset.memo); if (m) m.texte = t.value; }, { rendu: false });
  });
}
