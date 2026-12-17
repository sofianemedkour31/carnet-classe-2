import { etat, maj } from '../store.js';
import { esc, modale, toast } from '../util.js';
import { importerPicto } from '../ulis-modele.js';
import { bibliothequePictos, enregistrerPicto, supprimerPicto, retablirPicto } from '../pictogrammes.js';

export function renduBibliotheque(u) {
  const tous = bibliothequePictos(u, { inclureMasques: true });
  return `<section class="carte bibliotheque-pictos">
    <h2>Bibliothèque de pictogrammes</h2>
    <p class="note">Ajoute tes images, renomme les pictogrammes ou remplace leur image. La bibliothèque est commune à toutes les périodes et synchronisée dans ton Drive avec le carnet. Les modifications d’une image s’appliquent aux créneaux qui utilisent ce pictogramme.</p>
    <button class="btn btn-primaire" data-biblio-ajouter>Ajouter un pictogramme</button>
    <div class="ulis-bibliotheque">${tous.filter((p) => !p.masque).map((p) => `<article class="ulis-biblio-picto">
      <img src="${esc(p.src)}" alt=""><strong>${esc(p.nom)}</strong>
      <div class="boutons"><button class="btn btn-mini" data-biblio-modifier="${esc(p.id)}" aria-label="Modifier ${esc(p.nom)}">Modifier</button>
        <button class="btn btn-mini btn-danger" data-biblio-supprimer="${esc(p.id)}" aria-label="Supprimer ${esc(p.nom)}">Supprimer</button>
        ${p.modele && Object.hasOwn(u.pictogrammes || {}, p.id) ? `<button class="btn btn-mini" data-biblio-retablir="${esc(p.id)}">Rétablir l’original</button>` : ''}</div>
    </article>`).join('')}</div>
    ${tous.some((p) => p.masque) ? `<div class="ulis-pictos-retires"><h3>Pictogrammes du modèle retirés</h3><div class="boutons">${tous.filter((p) => p.masque).map((p) => `<button class="btn btn-mini" data-biblio-retablir="${esc(p.id)}">Rétablir ${esc(p.nom)}</button>`).join('')}</div></div>` : ''}
    <p class="note">Pour utiliser une image : ouvre un créneau, sélectionne un ou plusieurs pictogrammes puis enregistre. Ils apparaissent dans le modèle PowerPoint et les exports PDF/PPTX, y compris dans les vues adultes. Les photos automatiques des adultes se règlent dans la section Intervenants.</p>
  </section>`;
}

function editerPicto(id) {
  const picto = bibliothequePictos(etat.ulis).find((p) => p.id === id);
  if (id && !picto) return;
  const identifiant = id || `perso-${Math.random().toString(36).slice(2, 11)}`;
  let src = picto?.src || '';
  let importEnCours = false;
  modale({
    titre: picto ? 'Modifier le pictogramme' : 'Ajouter un pictogramme',
    contenu: `<label class="champ"><span>Nom du pictogramme</span><input data-biblio-nom maxlength="80" value="${esc(picto?.nom || '')}" placeholder="Ex. Musique"></label>
      <label class="champ"><span>${picto ? 'Remplacer l’image (facultatif)' : 'Image du pictogramme'} · PNG, JPEG ou WebP, 5 Mo max.</span><input type="file" accept="image/png,image/jpeg,image/webp" data-biblio-fichier></label>
      <img class="ulis-picto-personnel" data-biblio-apercu ${src ? `src="${esc(src)}"` : 'hidden'} alt="Aperçu du pictogramme">
      <p class="note" data-biblio-statut role="status">L’image sera réduite pour la sauvegarde.</p>
      <div class="modale-pied"><span></span><button class="btn btn-primaire" data-biblio-enregistrer>Enregistrer le pictogramme</button></div>`,
    onMonte(racine, fermer) {
      const enregistrer = racine.querySelector('[data-biblio-enregistrer]');
      const statut = racine.querySelector('[data-biblio-statut]');
      racine.querySelector('[data-biblio-fichier]').addEventListener('change', async (e) => {
        if (!e.target.files[0] || importEnCours) return;
        importEnCours = true;
        enregistrer.disabled = true;
        statut.textContent = 'Import en cours…';
        try {
          const image = await importerPicto(e.target.files[0]);
          src = image;
          const apercu = racine.querySelector('[data-biblio-apercu]');
          apercu.src = src; apercu.hidden = false;
          statut.textContent = 'Image prête à enregistrer.';
        } catch (err) { statut.textContent = err.message; e.target.value = ''; }
        finally { importEnCours = false; enregistrer.disabled = false; }
      });
      enregistrer.addEventListener('click', () => {
        if (importEnCours) return;
        try {
          const nom = racine.querySelector('[data-biblio-nom]').value;
          const ajout = Math.max(0, src.length - (etat.ulis.pictogrammes?.[identifiant]?.src?.length || 0));
          if (JSON.stringify(etat).length + ajout > 2000000) throw new Error('Le carnet est presque plein. Retire quelques images avant d’en ajouter.');
          // Valider d'abord une copie pour ne pas modifier le carnet en cas d'erreur.
          const copie = { pictogrammes: { ...etat.ulis.pictogrammes } };
          enregistrerPicto(copie, { id: identifiant, nom, src });
          maj((s) => { s.ulis.pictogrammes = copie.pictogrammes; });
          fermer();
          toast('Pictogramme enregistré dans la bibliothèque', 'ok');
        } catch (err) { statut.textContent = err.message; }
      });
    },
  });
}

export function brancherBibliotheque(racine) {
  racine.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if ('biblioAjouter' in b.dataset) editerPicto();
    if (b.dataset.biblioModifier) editerPicto(b.dataset.biblioModifier);
    if (b.dataset.biblioSupprimer && confirm('Supprimer ce pictogramme de la bibliothèque et le retirer des créneaux de toutes les périodes ? Les autres données des créneaux sont conservées.')) {
      maj((s) => supprimerPicto(s.ulis, b.dataset.biblioSupprimer));
      toast('Pictogramme retiré de la bibliothèque', 'ok');
    }
    if (b.dataset.biblioRetablir) {
      maj((s) => retablirPicto(s.ulis, b.dataset.biblioRetablir));
      toast('Pictogramme du modèle rétabli', 'ok');
    }
  });
}
