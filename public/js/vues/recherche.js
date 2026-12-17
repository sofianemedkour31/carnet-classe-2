// Fenêtre de recherche dans le référentiel (Ctrl K) — aussi utilisée pour ajouter une compétence à la main.
import { etat } from '../store.js';
import { esc, modale, toast } from '../util.js';
import { referentiel } from '../api.js';
import { classer, filtrer, matiereReferentiel } from '../matcher.js';

export async function ouvrirRecherche({ niveau, matiere, requete = '', onChoisir } = {}) {
  const ref = await referentiel();
  let niv = niveau || etat.reglages.niveau;
  let mat = matiereReferentiel(matiere) || '';
  const choisis = new Set();

  modale({
    titre: onChoisir ? 'Choisir dans le programme' : 'Rechercher une compétence du programme',
    large: true,
    contenu: `
      <div class="filtres-ref">
        <input type="search" class="champ-recherche" placeholder="Mots-clés : fractions, il reste, accord sujet-verbe, périmètre…" value="${esc(requete)}" aria-label="Rechercher">
        <select data-f="niveau" aria-label="Niveau">${['CP', 'CE1', 'CE2'].map((n) => `<option ${n === niv ? 'selected' : ''}>${n}</option>`).join('')}</select>
        <select data-f="matiere" aria-label="Discipline"><option value="">Français et maths</option>${['Français', 'Mathématiques'].map((m) => `<option ${m === mat ? 'selected' : ''}>${m}</option>`).join('')}</select>
      </div>
      <div class="resultats-ref" role="list"></div>
      ${onChoisir ? '<footer class="modale-pied"><span class="compte"></span><button class="btn btn-primaire" data-valider disabled>Ajouter à la séance</button></footer>' : '<p class="note-ref">Clique sur un identifiant pour le copier.</p>'}`,
    onMonte(racine, fermer) {
      const champ = racine.querySelector('.champ-recherche');
      const zone = racine.querySelector('.resultats-ref');
      const majListe = () => {
        const pool = filtrer(ref.items, { niveau: niv, matiere: mat || undefined });
        const q = champ.value.trim();
        const liste = q ? classer(pool, q, 40).map((x) => x.item) : pool;
        let dernierGroupe = '';
        zone.innerHTML = liste.length ? liste.map((it) => {
          const groupe = `${it.matiere} · ${it.domaine} · ${it.sousDomaine}`;
          const titre = !q && groupe !== dernierGroupe ? `<h3 class="groupe-ref">${esc(groupe)}</h3>` : '';
          dernierGroupe = groupe;
          return `${titre}<label class="item-ref" role="listitem">
            ${onChoisir ? `<input type="checkbox" value="${esc(it.id)}" ${choisis.has(it.id) ? 'checked' : ''}>` : ''}
            <span><span class="item-lib">${esc(it.libelle)}</span>
            <small>${q ? `${esc(it.sousDomaine)} · ` : ''}${it.repere ? `${esc(it.repere)} · ` : ''}<button type="button" class="id-copier" data-copier="${esc(it.id)}">${esc(it.id)}</button></small></span></label>`;
        }).join('') : '<p class="vide">Aucun résultat. Essaie un autre mot, ou change de niveau.</p>';
      };
      champ.addEventListener('input', majListe);
      racine.querySelectorAll('[data-f]').forEach((s) => s.addEventListener('change', () => {
        if (s.dataset.f === 'niveau') niv = s.value; else mat = s.value;
        majListe();
      }));
      zone.addEventListener('click', (e) => {
        const b = e.target.closest('[data-copier]');
        if (!b) return;
        e.preventDefault();
        navigator.clipboard?.writeText(b.dataset.copier).then(() => toast(`${b.dataset.copier} copié`, 'ok'), () => {});
      });
      zone.addEventListener('change', (e) => {
        if (e.target.type !== 'checkbox') return;
        e.target.checked ? choisis.add(e.target.value) : choisis.delete(e.target.value);
        const btn = racine.querySelector('[data-valider]');
        btn.disabled = !choisis.size;
        racine.querySelector('.compte').textContent = choisis.size ? `${choisis.size} sélectionnée${choisis.size > 1 ? 's' : ''}` : '';
      });
      racine.querySelector('[data-valider]')?.addEventListener('click', () => { onChoisir([...choisis]); fermer(); });
      majListe();
      champ.focus();
      champ.select();
    },
  });
}
