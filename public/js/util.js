// Petites aides d'interface

export const esc = (s = '') => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ─── Dates (toujours en heure locale, format AAAA-MM-JJ) ───
export const isoDate = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const parseISO = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const ajouterJours = (s, n) => { const d = parseISO(s); d.setDate(d.getDate() + n); return isoDate(d); };
export const nomJour = (s) => parseISO(s).toLocaleDateString('fr-FR', { weekday: 'long' });
export const dateLongue = (s) => {
  const t = parseISO(s).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  return t.charAt(0).toUpperCase() + t.slice(1);
};
export const dateCourte = (s) => parseISO(s).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
export function lundiDe(s) { const d = parseISO(s); const j = (d.getDay() + 6) % 7; d.setDate(d.getDate() - j); return isoDate(d); }

export const minutes = (h) => { const [a, b] = h.split(':').map(Number); return a * 60 + b; };
export const duree = (c) => Math.max(0, minutes(c.fin) - minutes(c.debut));
export const fmtDuree = (m) => (m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? ` ${String(m % 60).padStart(2, '0')}` : ''}` : `${m} min`);

// ─── Notifications ───
export function toast(message, type = 'info') {
  let zone = document.getElementById('toasts');
  if (!zone) { zone = document.createElement('div'); zone.id = 'toasts'; document.body.append(zone); }
  const el = document.createElement('div');
  el.className = `toast toast-${type}`;
  el.textContent = message;
  zone.append(el);
  setTimeout(() => el.classList.add('sortie'), 3200);
  setTimeout(() => el.remove(), 3600);
}

// ─── Fenêtre modale ───
// contenu : HTML ; onMonte(racine, fermer) pour brancher les événements
export function modale({ titre, contenu, large = false, onMonte }) {
  const fond = document.createElement('div');
  fond.className = 'modale-fond';
  fond.innerHTML = `<div class="modale ${large ? 'large' : ''}" role="dialog" aria-modal="true" aria-label="${esc(titre)}">
    <header><h2>${esc(titre)}</h2><button class="btn-icone" data-fermer aria-label="Fermer">✕</button></header>
    <div class="modale-corps">${contenu}</div></div>`;
  const fermer = () => { fond.remove(); document.removeEventListener('keydown', echap); };
  const echap = (e) => { if (e.key === 'Escape') fermer(); };
  fond.addEventListener('mousedown', (e) => { if (e.target === fond) fermer(); });
  fond.querySelector('[data-fermer]').addEventListener('click', fermer);
  document.addEventListener('keydown', echap);
  document.body.append(fond);
  onMonte?.(fond.querySelector('.modale'), fermer);
  fond.querySelector('input, textarea, select')?.focus();
  return fermer;
}

export function telecharger(nom, contenu, type = 'application/json') {
  const url = URL.createObjectURL(new Blob([contenu], { type }));
  const a = Object.assign(document.createElement('a'), { href: url, download: nom });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
