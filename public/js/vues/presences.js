import { etat, maj } from '../store.js';
import { esc, modale, toast } from '../util.js';
import { JOURS_ULIS } from '../ulis.js';
import { PERIODES_PRESENCES, estTempsPartiel, presencesDePeriode, definirTempsPartiel, modifierPresencePeriode,
  ajouterPresencePeriode, supprimerPresencePeriode, dupliquerPresencesPeriode } from '../presences.js';
const nombrePlages = (n) => `${n} plage${n > 1 ? 's' : ''}`;

export function renduPresences(eleve, u) {
  const p = PERIODES_PRESENCES.includes(eleve.periodePresencesAffichee) ? eleve.periodePresencesAffichee : u.periode;
  const partiel = estTempsPartiel(eleve, p);
  const liste = presencesDePeriode(eleve, p);
  const id = esc(eleve.id), nom = esc([eleve.prenom, eleve.nom].filter(Boolean).join(' ') || 'Élève');
  return `<section class="presences-par-periode" aria-label="Présences de ${nom}">
    <div class="eps-entete"><h3>Présences à l’école · ${nom}</h3>
      <div class="segments presences-periodes" role="group" aria-label="Période de présence · ${nom}">
        ${PERIODES_PRESENCES.map((n) => `<button type="button" data-presence-periode="${id}" data-p="${n}" class="${n === p ? 'actif' : ''}" aria-pressed="${n === p}" aria-label="Présences ${nom} · P${n}">P${n}<span class="eps-compte">${estTempsPartiel(eleve, n) ? presencesDePeriode(eleve, n).length : 'Complet'}</span></button>`).join('')}
      </div>
    </div>
    <label class="interrupteur"><input type="checkbox" data-presence-partiel="${id}" data-p="${p}" ${partiel ? 'checked' : ''}> Temps partiel en P${p}</label>
    ${partiel ? `<p class="note">Présences de P${p} uniquement. En dehors de ces plages, l’élève est considéré absent. Les autres périodes sont conservées.</p>
      ${liste.length ? liste.map(({ presence: pr, index }) => `<div class="ligne-param sport">
        <span class="badge-presence">P${p}</span>
        <select data-presence-eleve="${id}" data-presence-index="${index}" data-p="${p}" data-k="jour" aria-label="Jour de présence ${nom} P${p}">${JOURS_ULIS.map((j) => `<option ${j === pr.jour ? 'selected' : ''}>${j}</option>`).join('')}</select>
        <input type="time" data-presence-eleve="${id}" data-presence-index="${index}" data-p="${p}" data-k="debut" value="${esc(pr.debut)}" aria-label="Début de présence ${nom} P${p}"><span>→</span>
        <input type="time" data-presence-eleve="${id}" data-presence-index="${index}" data-p="${p}" data-k="fin" value="${esc(pr.fin)}" aria-label="Fin de présence ${nom} P${p}">
        <button class="btn-icone btn-danger-ico" data-presence-supprimer="${id}" data-presence-index="${index}" data-p="${p}" aria-label="Supprimer cette présence de ${nom} en P${p}">✕</button>
      </div>`).join('') : `<p class="eps-vide">Aucune présence renseignée en P${p} : l’élève est considéré absent sur toute la période.</p>`}
      <button class="btn btn-mini" data-presence-ajouter="${id}" data-p="${p}">Ajouter une présence en P${p}</button>`
      : `<p class="note">Temps complet en P${p} : présence sur les journées du dispositif. Les réglages des autres périodes restent indépendants.</p>`}
    <button class="btn btn-mini" data-presence-dupliquer="${id}" data-p="${p}">Dupliquer les présences de P${p}…</button>
  </section>`;
}

function ouvrirDuplication(id, source) {
  const eleve = etat.eleves.find((e) => e.id === id);
  if (!eleve) return;
  const partiel = estTempsPartiel(eleve, source);
  const n = presencesDePeriode(eleve, source).length;
  modale({
    titre: `Dupliquer les présences de P${source}`,
    contenu: `<p>Copier les présences de <strong>${esc([eleve.prenom, eleve.nom].filter(Boolean).join(' '))}</strong> en P${source} vers les périodes choisies.</p>
      <p class="note">${partiel ? `${nombrePlages(n)} de présence, à temps partiel.${n ? '' : ' Aucune plage : les destinations seront considérées sans présence.'}` : 'Temps complet sur les journées du dispositif.'}</p>
      <fieldset class="copier-vers"><legend>Périodes de destination</legend>${PERIODES_PRESENCES.filter((p) => p !== source).map((p) => `<label><input type="checkbox" data-presence-cible value="${p}">P${p} <small>(${estTempsPartiel(eleve, p) ? nombrePlages(presencesDePeriode(eleve, p).length) : 'temps complet'})</small></label>`).join('')}</fieldset>
      <p class="note">Les présences et le choix temps complet / temps partiel des périodes cochées seront remplacés. La période source et les périodes non cochées seront conservées.</p>
      <div class="modale-pied"><span></span><button class="btn btn-primaire" data-presence-confirmer>Dupliquer et remplacer les périodes choisies</button></div>`,
    onMonte(racine, fermer) {
      racine.querySelector('[data-presence-confirmer]').addEventListener('click', () => {
        const cibles = [...racine.querySelectorAll('[data-presence-cible]:checked')].map((el) => Number(el.value));
        if (!cibles.length) { toast('Choisis au moins une période de destination', 'erreur'); return; }
        maj((s) => {
          const e = s.eleves.find((x) => x.id === id);
          if (e) dupliquerPresencesPeriode(e, source, cibles);
        });
        fermer();
        toast(`Présences de P${source} dupliquées vers ${cibles.map((p) => `P${p}`).join(', ')}`, 'ok');
      });
    },
  });
}

export function brancherPresences(racine) {
  const modif = (id, fn, rendu = true) => maj((s) => {
    const e = s.eleves.find((x) => x.id === id);
    if (e) fn(e, s.ulis);
  }, { rendu });
  racine.addEventListener('change', (ev) => {
    const el = ev.target, d = el.dataset;
    if (d.presencePartiel) modif(d.presencePartiel, (e, u) => definirTempsPartiel(e, Number(d.p), el.checked,
      { jours: u.jours, debut: u.journee.debut, fin: u.journee.debut < '12:00' ? '12:00' : u.journee.fin }));
    if (d.presenceEleve) modif(d.presenceEleve, (e) => modifierPresencePeriode(e, Number(d.presenceIndex), Number(d.p), { [d.k]: el.value }), false);
  });
  racine.addEventListener('click', (ev) => {
    const b = ev.target.closest('button');
    if (!b) return;
    const d = b.dataset, p = Number(d.p);
    if (d.presencePeriode) modif(d.presencePeriode, (e) => { e.periodePresencesAffichee = p; });
    if (d.presenceAjouter) modif(d.presenceAjouter, (e, u) => ajouterPresencePeriode(e, p,
      { jour: u.jours[0] || 'lundi', debut: u.journee.debut, fin: u.journee.debut < '12:00' ? '12:00' : u.journee.fin }));
    if (d.presenceSupprimer) modif(d.presenceSupprimer, (e) => supprimerPresencePeriode(e, Number(d.presenceIndex), p));
    if (d.presenceDupliquer) ouvrirDuplication(d.presenceDupliquer, p);
  });
}
