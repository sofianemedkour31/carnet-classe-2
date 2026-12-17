// Assistant : trouver les compétences d'une séance sans passer par le cahier journal
// (préparer une fiche, une programmation, répondre à une question d'un collègue…).
import { etat, maj, matiere, creneauxDuJour, seanceMutable } from '../store.js';
import { esc, modale, toast, isoDate, nomJour } from '../util.js';
import { icone } from '../icones.js';
import { suggererCompetences } from '../api.js';

export function ouvrirAssistant() {
  const matieres = etat.matieres.filter((m) => !m.pause);
  const aujourdHui = isoDate();
  const creneaux = creneauxDuJour(nomJour(aujourdHui)).filter((c) => !matiere(c.matiereId).pause);

  modale({
    titre: 'Assistant — compétences d’une séance',
    large: true,
    contenu: `
      <p class="intro-assistant">Décris la séance comme tu l’écrirais dans ton cahier journal. Albert cherche les objectifs correspondants dans les programmes du cycle 2 ; il ne peut proposer que des objectifs qui existent dans le BO.</p>
      <form class="form-assistant">
        <label class="champ"><span>Titre de la séance</span><input name="titre" required placeholder="ex. Problème : on cherche ce qu’il reste"></label>
        <div class="ligne-champs">
          <label class="champ"><span>Discipline</span><select name="matiere">${matieres.map((m) => `<option>${esc(m.nom)}</option>`).join('')}</select></label>
          <label class="champ"><span>Niveau</span><select name="niveau">${['CP', 'CE1', 'CE2'].map((n) => `<option ${n === etat.reglages.niveau ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
        </div>
        <label class="champ"><span>Précisions (facultatif)</span><textarea name="details" rows="2" placeholder="Support, type de problème, notion visée…"></textarea></label>
        <button class="btn btn-primaire" type="submit">${icone('etincelle', 16)} Chercher dans les programmes</button>
      </form>
      <div class="resultat-assistant" aria-live="polite"></div>`,
    onMonte(racine) {
      const form = racine.querySelector('form');
      const zone = racine.querySelector('.resultat-assistant');
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const f = Object.fromEntries(new FormData(form));
        zone.innerHTML = '<div class="panneau-ia chargement"><span class="spinner"></span>Albert cherche dans les programmes…</div>';
        const r = await suggererCompetences(f);
        if (r.erreur) { zone.innerHTML = `<div class="panneau-ia erreur">${esc(r.erreur)}</div>`; return; }
        const items = [...r.suggestions, ...(r.candidats || []).slice(0, 4)];
        zone.innerHTML = `<div class="panneau-ia">
          <div class="panneau-tete"><h4>Résultat</h4>${r.mode === 'albert' ? `<span class="badge badge-ia">Albert · ${esc(r.modele || '')}</span>` : '<span class="badge badge-local">Mots-clés</span>'}${r.raison ? `<span class="raison">${esc(r.raison)}</span>` : ''}</div>
          ${r.suggestions.length ? '' : '<p class="vide">Aucune correspondance nette.</p>'}
          ${items.map((it, i) => `<label class="choix-comp ${i >= r.suggestions.length ? 'secondaire' : ''}"><input type="checkbox" value="${esc(it.id)}" ${i < r.suggestions.length ? 'checked' : ''}>
            <span><strong>${esc(it.libelle)}</strong><small>${esc(it.niveau)} · ${esc(it.sousDomaine)} · <code>${esc(it.id)}</code></small>${it.justification && i < r.suggestions.length ? `<span class="justif">${esc(it.justification)}</span>` : ''}</span></label>`).join('')}
          ${r.objectif ? `<p class="precision">Objectif proposé : <strong>${esc(r.objectif)}</strong></p>` : ''}
          ${r.precision ? `<p class="precision">${esc(r.precision)}</p>` : ''}
          <div class="panneau-actions">
            <button class="btn" data-copier>${icone('copier', 15)} Copier</button>
            ${creneaux.length ? `<select data-cible aria-label="Séance du jour"><option value="">Ajouter à une séance d’aujourd’hui…</option>${creneaux.map((c) => `<option value="${c.id}">${esc(c.debut)} · ${esc(matiere(c.matiereId).nom)}${c.intitule ? ` — ${esc(c.intitule)}` : ''}</option>`).join('')}</select>` : ''}
          </div></div>`;
        const coches = () => [...zone.querySelectorAll('input[type=checkbox]:checked')].map((x) => items.find((it) => it.id === x.value));
        zone.querySelector('[data-copier]').addEventListener('click', () => {
          const txt = coches().map((it) => `- ${it.libelle} (${it.id})`).join('\n') + (r.objectif ? `\nObjectif : ${r.objectif}` : '');
          navigator.clipboard?.writeText(txt).then(() => toast('Compétences copiées', 'ok'), () => toast('Copie impossible', 'erreur'));
        });
        zone.querySelector('[data-cible]')?.addEventListener('change', (ev) => {
          const cid = ev.target.value;
          if (!cid) return;
          const c = creneaux.find((x) => x.id === cid);
          maj((s) => {
            const se = seanceMutable(s, aujourdHui, cid);
            se.creneau = { debut: c.debut, fin: c.fin, matiereId: c.matiereId, intitule: c.intitule };
            if (!se.titre) se.titre = f.titre;
            se.competences = [...new Set([...(se.competences || []), ...coches().map((it) => it.id)])];
            if (!se.objectif && r.objectif) se.objectif = r.objectif;
          });
          toast('Ajouté au cahier journal d’aujourd’hui', 'ok');
          ev.target.value = '';
        });
      });
    },
  });
}
