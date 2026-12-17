import { etat, maj, abonner } from './store.js';
import { icone } from './icones.js';
import { esc } from './util.js';
import * as tableau from './vues/tableau.js';
import * as journal from './vues/journal.js';
import * as edt from './vues/edt.js';
import * as reglages from './vues/reglages.js';
import * as bientot from './vues/bientot.js';
import * as eleves from './vues/eleves.js';
import * as carnets from './vues/carnets.js';
import * as fiches from './vues/fiches.js';
import * as programmations from './vues/programmations.js';
import * as planner from './vues/planner.js';
import { ouvrirAssistant } from './vues/assistant.js';
import { ouvrirRecherche } from './vues/recherche.js';
import { demarrerCloud, abonnerCloud, libelleCloud } from './cloud.js';
import { renduCloud } from './cloud-ui.js';

const NAV = [
  { route: '', libelle: 'Tableau de bord', ico: 'tableau' },
  { route: 'journal', libelle: 'Cahier journal', ico: 'journal', enfants: [{ route: 'journal', libelle: 'Ma classe', sauf: 'journal/ulis' }, { route: 'journal/ulis', libelle: 'Dispositif ULIS' }] },
  { route: 'edt', libelle: 'Emploi du temps', ico: 'calendrier', enfants: [{ route: 'edt/ulis', libelle: 'Dispositif ULIS' }, { route: 'edt', libelle: 'Semaine de classe', exact: true }] },
  { route: 'programmations', libelle: 'Programmations', ico: 'programmation' },
  { route: 'fiches', libelle: 'Fiches de prep', ico: 'fiche' },
  { route: 'eleves', libelle: 'Élèves', ico: 'eleves' },
  { route: 'carnets', libelle: 'Carnets / Livrets', ico: 'carnet' },
  { route: 'planner', libelle: 'Planner', ico: 'planner', enfants: [{ route: 'planner', libelle: 'Vue 108h', exact: true }, { route: 'planner/calendrier', libelle: 'Vue calendrier' }] },
];

const VUES = { '': tableau, journal, edt, reglages, bientot, fiches, programmations, planner, eleves, carnets };

function routeCourante() {
  const h = location.hash.replace(/^#\/?/, '');
  const [nom, ...reste] = h.split('/');
  return { nom: VUES[nom] ? nom : '', params: reste, brut: h };
}

function dessinerNav() {
  const { brut } = routeCourante();
  const actif = (r) => (r === '' ? brut === '' : brut === r || brut.startsWith(`${r}/`));
  const actifEnfant = (e) => (e.sauf && (brut === e.sauf || brut.startsWith(`${e.sauf}/`)) ? false : e.exact ? brut === e.route : brut === e.route || brut.startsWith(`${e.route}/`));
  document.getElementById('nav').innerHTML = NAV.map((n) => `
    <a href="#/${n.route}" class="nav-lien ${actif(n.route) && !n.enfants ? 'actif' : ''}" ${actif(n.route) ? 'aria-current="page"' : ''}>
      ${icone(n.ico)}<span>${n.libelle}</span>${n.route.startsWith('bientot') ? '<em class="nav-bientot">bientôt</em>' : ''}
    </a>${n.enfants && actif(n.route) ? `<div class="nav-enfants">${n.enfants.map((e) => `<a href="#/${e.route}" class="nav-enfant ${actifEnfant(e) ? 'actif' : ''}">${e.libelle}</a>`).join('')}</div>` : ''}`).join('');
  document.getElementById('barre-pied').innerHTML = `
    <a href="#/reglages" class="nav-lien ${brut.startsWith('reglages') ? 'actif' : ''}">${icone('reglages')}<span>Réglages</span></a>
    <p class="barre-classe">${esc(etat.reglages.classe)} · ${esc(etat.reglages.niveau)}</p>`;
}

function dessinerHaut() {
  const annees = ['2025-2026', '2026-2027', '2027-2028'];
  document.getElementById('sel-annee').innerHTML = annees.map((a) => `<option ${a === etat.reglages.annee ? 'selected' : ''} value="${a}">${a.replace('-', ' - ')}</option>`).join('');
  document.getElementById('sel-niveau').innerHTML = ['CP', 'CE1', 'CE2'].map((n) => `<option ${n === etat.reglages.niveau ? 'selected' : ''}>${n}</option>`).join('');
}

let vueActive = null;
function rendre({ garderDefilement = true } = {}) {
  const { nom, params } = routeCourante();
  const vue = VUES[nom];
  const zone = document.getElementById('vue');
  const y = zone.scrollTop;
  const changement = vueActive !== nom + params.join('/');
  // Conteneur neuf à chaque rendu : les écouteurs de la vue précédente disparaissent avec lui
  const conteneur = document.createElement('div');
  conteneur.className = 'vue-contenu';
  conteneur.innerHTML = vue.rendu(params);
  zone.replaceChildren(conteneur);
  vue.brancher?.(conteneur, params, rendre);
  zone.className = `vue vue-${nom || 'tableau'}`;
  if (garderDefilement && !changement) zone.scrollTop = y;
  else { zone.scrollTop = 0; zone.focus({ preventScroll: true }); }
  vueActive = nom + params.join('/');
  dessinerNav();
  dessinerHaut();
}

document.querySelector('.recherche-ico').innerHTML = icone('recherche', 17);
document.getElementById('ico-assistant').innerHTML = icone('etincelle', 16);

document.getElementById('sel-niveau').addEventListener('change', (e) => maj((s) => { s.reglages.niveau = e.target.value; }));
document.getElementById('sel-annee').addEventListener('change', (e) => maj((s) => { s.reglages.annee = e.target.value; }));
document.addEventListener('click', (e) => {
  const a = e.target.closest('[data-action]');
  if (!a) return;
  if (a.dataset.action === 'assistant') ouvrirAssistant();
  if (a.dataset.action === 'chercher-competence') ouvrirRecherche();
});
document.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); ouvrirRecherche(); }
});

window.addEventListener('hashchange', () => rendre({ garderDefilement: false }));
abonner(() => rendre());
rendre({ garderDefilement: false });
abonnerCloud(() => {
  document.getElementById('cloud-statut').textContent = libelleCloud();
  const zone = document.getElementById('reglages-cloud');
  if (zone) zone.innerHTML = renduCloud();
});
demarrerCloud();
