// Texte riche des phases : nettoyage du HTML (liste blanche), encadrés, conversions.
import { esc } from './util.js';

export const ENCADRES = {
  professeur: { titre: 'Professeur·e', ico: '<circle cx="12" cy="8" r="3.5"/><path d="M5 20c0-3.9 3.1-7 7-7s7 3.1 7 7"/>' },
  differenciation: { titre: 'Différenciation', ico: '<path d="M10 4h4v3a2 2 0 1 0 0 4v3h-3a2 2 0 1 1-4 0H4v-4a2 2 0 1 0 0-4V4h3a2 2 0 1 1 3 0z"/>' },
  prolongement: { titre: 'Prolongement', ico: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5h.01"/>' },
  vigilance: { titre: 'Point de vigilance', ico: '<path d="M12 3l9.5 17h-19z"/><path d="M12 10v4M12 17.5h.01"/>' },
};

const BALISES = new Set(['P', 'DIV', 'BR', 'B', 'STRONG', 'I', 'EM', 'U', 'UL', 'OL', 'LI', 'SPAN']);
const CLASSES = /^(encadre|encadre-(professeur|differenciation|prolongement|vigilance)|encadre-titre|encadre-corps)$/;

/** Ne garde que les balises et classes autorisées. Tout le reste devient du texte. */
export function nettoyerHTML(html = '') {
  const doc = new DOMParser().parseFromString(`<div>${html}</div>`, 'text/html');
  const sortie = document.createElement('div');
  const copier = (src, dst) => {
    for (const n of src.childNodes) {
      if (n.nodeType === Node.TEXT_NODE) { dst.append(n.textContent); continue; }
      if (n.nodeType !== Node.ELEMENT_NODE) continue;
      if (n.classList?.contains('encadre-x')) continue; // bouton ajouté à l'affichage
      if (!BALISES.has(n.tagName)) { copier(n, dst); continue; }
      const el = document.createElement(n.tagName === 'B' ? 'strong' : n.tagName === 'I' ? 'em' : n.tagName.toLowerCase());
      const cls = [...(n.classList || [])].filter((c) => CLASSES.test(c));
      if (cls.length) el.className = cls.join(' ');
      copier(n, el);
      dst.append(el);
    }
  };
  copier(doc.body.firstChild, sortie);
  return sortie.innerHTML.replace(/(<br>\s*){3,}/g, '<br><br>').trim();
}

export function encadreHTML(type, contenu = '') {
  const e = ENCADRES[type] || ENCADRES.professeur;
  const lignes = String(contenu).split('\n').map((l) => l.trim()).filter(Boolean);
  const corps = lignes.length ? lignes.map((l) => `<div>${esc(l)}</div>`).join('') : '<div><br></div>';
  return `<div class="encadre encadre-${type}"><div class="encadre-titre">${e.titre}</div><div class="encadre-corps">${corps}</div></div>`;
}

export const texteVersHTML = (t = '') => String(t).split(/\n{1,}/).map((p) => p.trim()).filter(Boolean).map((p) => `<p>${esc(p)}</p>`).join('');

export function htmlVersTexte(html = '') {
  const d = document.createElement('div');
  d.innerHTML = html.replace(/<\/(p|div|li)>/g, '</$1>\n').replace(/<br>/g, '\n');
  d.querySelectorAll('.encadre-titre').forEach((t) => { t.textContent = `[${t.textContent}] `; });
  return d.textContent.replace(/\n{3,}/g, '\n\n').trim();
}

/** Ajoute à l'affichage ce qui ne doit pas être enregistré : titres non éditables, icônes, croix de fermeture. */
export function decorer(racine, { fermer = true } = {}) {
  racine.querySelectorAll('.encadre').forEach((b) => {
    const type = Object.keys(ENCADRES).find((t) => b.classList.contains(`encadre-${t}`)) || 'professeur';
    const titre = b.querySelector('.encadre-titre');
    if (titre) {
      titre.contentEditable = 'false';
      if (!titre.querySelector('svg')) titre.insertAdjacentHTML('afterbegin', `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ENCADRES[type].ico}</svg>`);
    }
    if (fermer && !b.querySelector('.encadre-x')) b.insertAdjacentHTML('afterbegin', '<button type="button" class="encadre-x" contenteditable="false" aria-label="Retirer l’encadré">✕</button>');
  });
}
