// Cahier journal du coordonnateur ULIS : volet « co-intervention » d'un créneau CR.
// Le coordonnateur y prépare, en amont de la séance de la classe de référence, ce qui en augmentera
// l'accessibilité au regard de l'objectif visé (CUA) ; Albert peut mettre ces notes en forme dans un
// texte institutionnel, conservé au cahier journal et transmissible à l'enseignant·e.

import { etat, maj, matiere } from '../store.js';
import { esc, toast, dateLongue } from '../util.js';
import { icone } from '../icones.js';
import { mettreEnForme, referentiel } from '../api.js';
import { anonymiser } from '../eleves.js';

export const MODALITES = [
  'Un enseigne, l’autre apporte un soutien ciblé',
  'Enseignement en ateliers',
  'Enseignement parallèle (deux groupes, même objectif)',
  'Enseignement alternatif (petit groupe ponctuel)',
  'Enseignement en tandem',
  'Un enseigne, l’autre observe',
];

export const LEVIERS = {
  representation: {
    titre: 'Représentation', sous: 'Le « quoi » : rendre l’information perceptible et compréhensible',
    banque: ['Consigne reformulée et segmentée', 'Consigne oralisée', 'Pictogrammes', 'Support aéré, agrandi', 'Exemple résolu au tableau', 'Matériel de manipulation', 'Schéma, code couleur', 'Vocabulaire clé enseigné avant'],
  },
  action: {
    titre: 'Action et expression', sous: 'Le « comment » : varier les façons d’agir et de montrer ce qu’on sait',
    banque: ['Réponse orale ou dictée à l’adulte', 'Étiquettes à déplacer', 'Quantité ajustée, même objectif', 'Outil d’aide (sous-main, référent)', 'Outil numérique, synthèse vocale', 'Étapes de la tâche affichées', 'Temps majoré'],
  },
  engagement: {
    titre: 'Engagement', sous: 'Le « pourquoi » : soutenir l’intérêt, l’effort, l’autorégulation',
    banque: ['Objectif et critères de réussite explicites', 'Choix du support', 'Travail en binôme', 'Rétroaction immédiate', 'Tâche fractionnée, étapes cochées', 'Auto-évaluation en fin de séance', 'Place et environnement adaptés'],
  },
};

const vide = () => ({ domaine: '', modalite: '', obstacles: '', leviers: { representation: [], action: [], engagement: [] }, outils: '', reflexions: '', texte: '' });
export const coint = (s) => ({ ...vide(), ...(s?.coint || {}), leviers: { ...vide().leviers, ...(s?.coint?.leviers || {}) } });

let REF = null;
referentiel().then((r) => { REF = r; }).catch(() => {});
const domainesRef = (nomMatiere) => [...new Set((REF?.items || []).filter((i) => i.matiere === nomMatiere).flatMap((i) => [i.domaine, `${i.domaine} — ${i.sousDomaine}`]))];
const libelle = (id) => REF?.items.find((i) => i.id === id)?.libelle || id;

const propositions = new Map(); // `${date}|${cid}` → { etat, texte, modele, message }

/** Dernière co-intervention préparée sur ce même créneau avant cette date. */
function precedente(date, cid) {
  const d = Object.keys(etat.journal).filter((x) => x < date && etat.journal[x].seances?.[cid]?.coint).sort().at(-1);
  return d ? { date: d, s: etat.journal[d].seances[cid] } : null;
}

function adaptationsEleves(ids = []) {
  return ids.map((id) => etat.eleves.find((e) => e.id === id)).filter((e) => e?.profil?.adaptations?.length)
    .map((e) => `<li><b>${esc(e.prenom)}</b> : ${esc(e.profil.adaptations.join(', '))}</li>`).join('');
}

export function bloc(date, c, s = {}) {
  const k = coint(s);
  const att = `data-date="${date}" data-creneau="${c.id}"`;
  const prec = precedente(date, c.id);
  const prop = propositions.get(`${date}|${c.id}`);
  const nomMat = matiere(c.matiereId).nom;
  const adapt = adaptationsEleves(c.ulis?.elevesIds);
  return `<section class="bloc-coint" aria-label="Co-intervention">
    <div class="bloc-comp-tete">
      <h4>${icone('eleves', 15)} Co-intervention · accessibilité (CUA)</h4>
      <div class="bloc-comp-actions">${prec && !s.coint ? `<button class="btn" data-coint-reprendre ${att} title="Reprend domaine, modalité, obstacles, leviers et outils">${icone('copier', 14)} Reprendre celle du ${esc(new Date(prec.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }))}</button>` : ''}</div>
    </div>
    <p class="coint-info">L’objectif reste celui de la classe : tu prépares ce qui le rend accessible, en amont de la séance.</p>
    <datalist id="dom-${c.id}">${domainesRef(nomMat).map((d) => `<option value="${esc(d)}">`).join('')}</datalist>
    <div class="ligne-champs">
      <label class="champ"><span>Domaine travaillé</span><input list="dom-${c.id}" data-coint="domaine" ${att} value="${esc(k.domaine)}" placeholder="${nomMat === 'Mathématiques' ? 'Nombres, calcul et résolution de problèmes…' : 'Lecture, écriture…'}"></label>
      <label class="champ"><span>Modalité de co-intervention</span><select data-coint="modalite" ${att}><option value="">—</option>${MODALITES.map((m) => `<option ${m === k.modalite ? 'selected' : ''}>${esc(m)}</option>`).join('')}</select></label>
    </div>
    <label class="champ"><span>Obstacles anticipés</span><small class="aide">Ce qui pourrait empêcher d’atteindre l’objectif : lecture de la consigne, mémoire de travail, geste graphique, attention, vocabulaire…</small><textarea rows="2" data-coint="obstacles" ${att}>${esc(k.obstacles)}</textarea></label>
    <div class="cua-grille">${Object.entries(LEVIERS).map(([cle, L]) => {
      const choisis = k.leviers[cle] || [];
      const autres = choisis.filter((x) => !L.banque.includes(x));
      return `<div class="cua-col cua-${cle}"><h5>${L.titre}</h5><small>${L.sous}</small>
        <div class="cua-puces">${[...L.banque, ...autres].map((x) => `<button type="button" class="cua-puce ${choisis.includes(x) ? 'actif' : ''}" data-levier="${cle}" data-valeur="${esc(x)}" ${att}>${esc(x)}</button>`).join('')}</div>
        <input class="cua-autre" data-levier-autre="${cle}" ${att} placeholder="Autre… (Entrée)" aria-label="Autre levier ${L.titre}"></div>`;
    }).join('')}</div>
    ${adapt ? `<details class="coint-adapt"><summary>Adaptations déjà en place (fiches élèves)</summary><ul>${adapt}</ul></details>` : ''}
    <label class="champ"><span>Outils et supports proposés en amont</span><textarea rows="2" data-coint="outils" ${att} placeholder="Fiche adaptée, référent, matériel préparé et transmis avant la séance…">${esc(k.outils)}</textarea></label>
    <label class="champ"><span>Réflexions à partager avec l’enseignant·e</span><textarea rows="2" data-coint="reflexions" ${att} placeholder="Ce qu’on observera, ce qu’on ajustera ensemble, la place de chacun…">${esc(k.reflexions)}</textarea></label>
    <div class="coint-texte">
      <div class="bloc-comp-tete"><h4>Texte pour l’enseignant·e</h4>
        <div class="bloc-comp-actions">
          <button class="btn btn-ia" data-coint-albert ${att} ${prop?.etat === 'chargement' ? 'disabled' : ''}>${icone('etincelle', 15)} Mettre en forme</button>
          <button class="btn" data-coint-copier ${att}>${icone('copier', 14)} Copier</button>
          <button class="btn" data-coint-mail ${att}>Envoyer par mail</button>
          <button class="btn" data-coint-fiche ${att}>${icone('imprimer', 15)} Fiche</button>
        </div></div>
      ${prop ? `<div class="redaction">${prop.etat === 'chargement' ? '<div class="panneau-ia chargement" role="status"><span class="spinner"></span>Albert met tes notes en forme…</div>'
        : prop.etat === 'erreur' ? `<div class="panneau-ia erreur">${esc(prop.message)} <button class="btn-lien" data-coint-ignorer ${att}>Fermer</button></div>`
        : `<p class="redaction-titre">${icone('etincelle', 14)} Proposition d’Albert <small>${esc(prop.modele || '')}</small></p><div class="apercu-redac pre">${esc(prop.texte)}</div>
           <div class="panneau-actions"><button class="btn" data-coint-ignorer ${att}>Ignorer</button><button class="btn btn-primaire" data-coint-utiliser ${att}>${icone('coche', 15)} ${k.texte.trim() ? 'Remplacer le texte' : 'Utiliser'}</button></div>`}</div>` : ''}
      <textarea rows="7" class="coint-zone" data-coint="texte" ${att} placeholder="Texte conservé au cahier journal et transmis à l’enseignant·e. Rédige-le, ou laisse Albert le mettre en forme à partir des rubriques ci-dessus.">${esc(k.texte)}</textarea>
      <p class="note">${icone('verrou', 13)} Albert reçoit les rubriques ci-dessus, sans aucun prénom (remplacés par « un élève ») ni nom de classe ou d’enseignant.</p>
    </div>
  </section>`;
}

// ───────────────────────── Texte transmis ─────────────────────────
function entete(date, c, s) {
  const u = c.ulis || {};
  return [
    `Co-intervention ULIS — ${dateLongue(date)}, ${c.debut}–${c.fin}`,
    `Classe : ${[u.classe, u.enseignant].filter(Boolean).join(' · ') || '—'}`,
    `Élèves du dispositif : ${(u.eleves || []).join(', ') || '—'}`,
    `Séance : ${s.titre || '—'} (${matiere(c.matiereId).nom}${coint(s).domaine ? ` · ${coint(s).domaine}` : ''})`,
    s.objectif ? `Objectif visé : ${s.objectif}` : '',
  ].filter(Boolean).join('\n');
}

function corpsBrut(s) {
  const k = coint(s);
  return [
    k.modalite ? `Modalité : ${k.modalite}` : '',
    k.obstacles ? `Obstacles anticipés :\n${k.obstacles}` : '',
    ...Object.entries(LEVIERS).filter(([cle]) => k.leviers[cle]?.length).map(([cle, L]) => `${L.titre} : ${k.leviers[cle].join(' ; ')}`),
    k.outils ? `Outils et supports préparés en amont :\n${k.outils}` : '',
    k.reflexions ? `À échanger :\n${k.reflexions}` : '',
  ].filter(Boolean).join('\n\n');
}

export const texteTransmis = (date, c, s) => `${entete(date, c, s)}\n\n${coint(s).texte.trim() || corpsBrut(s)}`;

/** Fiche imprimable pour l'enseignant·e (et trace du cahier journal). */
export function ficheHTML(date, c, s) {
  const k = coint(s);
  const u = c.ulis || {};
  return `<article class="fiche-coint">
    <header><p class="lv-sur">Dispositif ULIS · fiche de co-intervention</p><h1>${esc(s.titre || 'Séance')}</h1>
      <p>${esc(dateLongue(date))} · ${esc(c.debut)}–${esc(c.fin)} · ${esc([u.classe, u.enseignant].filter(Boolean).join(' · '))}</p></header>
    <table class="fc-table"><tbody>
      <tr><th>Discipline · domaine</th><td>${esc(matiere(c.matiereId).nom)}${k.domaine ? ` · ${esc(k.domaine)}` : ''}</td></tr>
      ${s.competences?.length ? `<tr><th>Compétences visées</th><td><ul>${s.competences.map((id) => `<li>${esc(libelle(id))}</li>`).join('')}</ul></td></tr>` : ''}
      ${s.objectif ? `<tr><th>Objectif visé</th><td>${esc(s.objectif)}</td></tr>` : ''}
      <tr><th>Élèves du dispositif</th><td>${esc((u.eleves || []).join(', ') || '—')}</td></tr>
      ${k.modalite ? `<tr><th>Modalité</th><td>${esc(k.modalite)}</td></tr>` : ''}
    </tbody></table>
    ${k.texte.trim() ? `<div class="fc-texte pre">${esc(k.texte)}</div>` : `
      ${k.obstacles ? `<h2>Obstacles anticipés</h2><p class="pre">${esc(k.obstacles)}</p>` : ''}
      ${Object.values(k.leviers).some((l) => l.length) ? `<h2>Aménagements (CUA)</h2><div class="fc-cua">${Object.entries(LEVIERS).map(([cle, L]) => `<div><h3>${L.titre}</h3><ul>${(k.leviers[cle] || []).map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>`).join('')}</div>` : ''}
      ${k.outils ? `<h2>Outils et supports préparés en amont</h2><p class="pre">${esc(k.outils)}</p>` : ''}
      ${k.reflexions ? `<h2>À échanger</h2><p class="pre">${esc(k.reflexions)}</p>` : ''}`}
    <footer>Coordonnateur·rice ULIS : ${esc(etat.ulis.coordo?.nom || '')}</footer>
  </article>`;
}

/** Données anonymisées envoyées à Albert. */
function donnees(date, c, s) {
  const k = coint(s);
  const a = (t) => anonymiser(t, etat.eleves, null, 'un élève');
  return {
    niveau: c.niveau || etat.reglages.niveau,
    duree: Math.max(0, (Number(c.fin.slice(0, 2)) * 60 + Number(c.fin.slice(3))) - (Number(c.debut.slice(0, 2)) * 60 + Number(c.debut.slice(3)))),
    discipline: matiere(c.matiereId).nom,
    domaine: a(k.domaine), titre: a(s.titre || ''), objectif: a(s.objectif || ''),
    competences: (s.competences || []).map(libelle),
    modalite: k.modalite, nbEleves: c.ulis?.eleves?.length || 0,
    obstacles: a(k.obstacles), outils: a(k.outils), reflexions: a(k.reflexions), texte: a(k.texte),
    leviers: Object.fromEntries(Object.entries(k.leviers).map(([cle, l]) => [cle, l.map(a)])),
  };
}

// ───────────────────────── Branchements (délégués par le cahier journal) ─────────────────────────
export function brancher(racine, { ligne, rerendre, snapshot, imprimerHTML }) {
  const modifier = (el, fn, rendu = false) => {
    const { date, creneau } = el.dataset;
    maj((e) => { const s = snapshot(e, date, creneau); s.coint = coint(s); fn(s.coint, s); }, { rendu });
  };
  racine.addEventListener('input', (ev) => {
    const el = ev.target;
    if (el.dataset.coint && el.tagName !== 'SELECT') modifier(el, (k) => { k[el.dataset.coint] = el.value; });
  });
  racine.addEventListener('change', (ev) => {
    const el = ev.target;
    if (el.dataset.coint && el.tagName === 'SELECT') modifier(el, (k) => { k[el.dataset.coint] = el.value; });
  });
  racine.addEventListener('keydown', (ev) => {
    const el = ev.target;
    if (ev.key !== 'Enter' || !el.dataset.levierAutre) return;
    ev.preventDefault();
    const v = el.value.trim();
    if (!v) return;
    modifier(el, (k) => { k.leviers[el.dataset.levierAutre] = [...new Set([...(k.leviers[el.dataset.levierAutre] || []), v])]; }, true);
  });
  racine.addEventListener('click', async (ev) => {
    const b = ev.target.closest('button');
    if (!b || !b.dataset.creneau) return;
    const { date, creneau: cid } = b.dataset;
    const cle = `${date}|${cid}`;
    const d = b.dataset;
    if (d.levier) {
      modifier(b, (k) => { const l = new Set(k.leviers[d.levier] || []); l.has(d.valeur) ? l.delete(d.valeur) : l.add(d.valeur); k.leviers[d.levier] = [...l]; }, true);
    }
    if ('cointReprendre' in d) {
      const p = precedente(date, cid);
      if (p) { modifier(b, (k) => { Object.assign(k, JSON.parse(JSON.stringify(coint(p.s))), { texte: '' }); }, true); toast('Co-intervention précédente reprise : ajuste-la pour cette séance', 'ok'); }
    }
    const l = ligne(date, cid);
    if (!l) return;
    if ('cointAlbert' in d) {
      propositions.set(cle, { etat: 'chargement' });
      rerendre();
      const r = await mettreEnForme('cointervention', donnees(date, l.creneau, l.s || {}));
      if (!propositions.has(cle)) return;
      propositions.set(cle, r.erreur ? { etat: 'erreur', message: r.erreur } : { etat: 'resultat', texte: r.texte, modele: r.modele });
      rerendre();
    }
    if ('cointIgnorer' in d) { propositions.delete(cle); rerendre(); }
    if ('cointUtiliser' in d) {
      const t = propositions.get(cle)?.texte || '';
      propositions.delete(cle);
      modifier(b, (k) => { k.texte = t; }, true);
      toast('Texte repris au cahier journal : relis-le avant de le transmettre', 'ok');
    }
    if ('cointCopier' in d) {
      try { await navigator.clipboard.writeText(texteTransmis(date, l.creneau, l.s || {})); toast('Texte copié', 'ok'); } catch { toast('Copie impossible dans ce navigateur', 'erreur'); }
    }
    if ('cointMail' in d) {
      const sujet = `Co-intervention ULIS — ${l.creneau.ulis?.classe || ''} — ${dateLongue(date)}`;
      location.href = `mailto:?subject=${encodeURIComponent(sujet)}&body=${encodeURIComponent(texteTransmis(date, l.creneau, l.s || {}))}`;
    }
    if ('cointFiche' in d) imprimerHTML(ficheHTML(date, l.creneau, l.s || {}));
  });
}

