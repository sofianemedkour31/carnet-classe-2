import { icone } from '../icones.js';

const MODULES = {
  eleves: ['eleves', 'Élèves', 'Liste, registre d’appel et trombinoscope. Les données d’élèves resteront sur cet appareil et ne seront jamais envoyées à l’IA.'],
  carnets: ['carnet', 'Carnets / Livrets', 'Carnets de réussites et livrets reliés aux compétences du programme.'],
};

export function rendu([cle]) {
  const [ico, titre, texte] = MODULES[cle] || ['info', 'Module', ''];
  return `<div class="bientot">${icone(ico, 36)}<p class="surtitre">Prochaine version</p><h1>${titre}</h1><p>${texte}</p>
    <a class="btn btn-primaire" href="#/journal">${icone('journal', 16)} Aller au cahier journal</a></div>`;
}
