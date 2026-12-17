import { cloud, libelleCloud } from './cloud.js';
import { etat } from './store.js';
import { esc, telecharger, isoDate } from './util.js';

export function renduCloud() {
  const s = cloud.statut;
  const disabled = s.occupe ? 'disabled' : '';
  const boutonLocal = `<button class="btn btn-primaire" data-cloud="local" ${disabled}>${s.phase === 'transfert' ? 'Créer le carnet avec les données affichées' : 'Conserver ma version de cet appareil'}</button>`;
  const params = new URLSearchParams(location.search);
  return `<section class="carte carte-cloud" aria-labelledby="titre-cloud">
    <h2 id="titre-cloud">Mon carnet dans Google Drive</h2>
    <div class="cloud-etat" role="status"><span class="cloud-point ${s.attente || ['erreur', 'conflit', 'onglet'].includes(s.phase) ? 'cloud-alerte' : ''}"></span><strong>${esc(libelleCloud())}</strong></div>
    ${params.has('google') ? `<p class="cloud-message">${params.get('google') === 'annule' ? 'Connexion annulée. Vous pouvez réessayer quand vous le souhaitez.' : 'La connexion Google n’a pas abouti. Vérifiez la configuration du client OAuth, l’adresse de retour et les autorisations Drive.'}</p>` : ''}
    ${s.utilisateur ? `<p>Connecté avec <strong>${esc(s.utilisateur.email)}</strong></p>` : '<p class="note">Connectez le même compte Google sur chaque appareil pour retrouver vos élèves, emplois du temps, cahiers, fiches, programmations et images.</p>'}
    ${s.configure === false ? '<p class="cloud-message">La connexion Google reste à activer par le propriétaire de l’application. Les étapes sont décrites dans le guide Google Drive du projet.</p>' : ''}
    ${s.erreur ? `<p class="cloud-message" role="alert">${esc(s.erreur)}</p>` : ''}
    ${!s.cacheDisponible ? '<p class="cloud-message" role="alert">Le navigateur ne peut pas conserver la copie locale. Exportez votre carnet tant que la sauvegarde Drive n’est pas confirmée.</p>' : ''}
    ${s.phase === 'transfert' ? '<p class="note">Aucun carnet n’existe encore dans ce Drive. Transférez le carnet local de ce navigateur, ou créez un carnet à partir des données actuellement affichées. Le carnet local d’origine sera conservé.</p>' : ''}
    ${s.phase === 'conflit' ? '<p class="note">Les versions Drive précédentes sont conservées. Avant de reprendre une version Drive, une copie de votre carnet affiché sera téléchargée.</p>' : ''}
    <div class="boutons cloud-boutons">
      ${s.configure && (!s.utilisateur || s.phase === 'reconnexion') ? '<a class="btn btn-primaire" href="/api/google?action=connexion">Se connecter avec Google</a>' : ''}
      ${s.utilisateur && s.phase !== 'onglet' && s.phase !== 'reconnexion' ? `
        ${['transfert', 'conflit'].includes(s.phase) ? boutonLocal : `<button class="btn" data-cloud="sync" ${disabled}>Synchroniser maintenant</button>`}
        ${s.transfertDisponible ? `<button class="btn" data-cloud="transfert" ${disabled}>Transférer le carnet local d’origine</button>` : ''}
        ${s.phase === 'conflit' ? s.versions.map((v) => `<button class="btn" data-cloud="version" data-version="${esc(v.id)}" ${disabled}>Reprendre la version Drive du ${esc(new Date(v.createdTime).toLocaleString('fr-FR'))}</button>`).join('') : ''}
      ` : ''}
      ${s.phase === 'erreur' || (s.configure === null && !s.occupe) ? `<button class="btn" data-cloud="retry" ${disabled}>Réessayer la connexion</button>` : ''}
      ${s.phase === 'onglet' ? '<button class="btn" data-cloud="reload">Recharger la page</button>' : ''}
      ${s.dossierId ? `<a class="btn" href="https://drive.google.com/drive/folders/${encodeURIComponent(s.dossierId)}" target="_blank" rel="noopener noreferrer">Ouvrir mon dossier Drive</a>` : ''}
      ${s.utilisateur ? `<button class="btn" data-cloud="deconnexion" ${disabled}>Déconnecter ce compte</button>` : ''}
    </div>
    <p class="note">Les modifications sont envoyées automatiquement après 4 secondes sans saisie. Les autres appareils recherchent les nouvelles versions toutes les 30 secondes et à leur retour au premier plan. Une copie locale permet de continuer pendant une coupure réseau ; gardez la page ouverte jusqu’à la confirmation Drive.</p>
    <p class="note">Le dossier « Carnet de classe » contient des sauvegardes JSON privées, avec les photos et pictogrammes personnalisés. L’application accède uniquement à ses propres fichiers Drive. Le code d’accès à Albert reste sur chaque appareil.</p>
  </section>`;
}

export function brancherCloud(racine) {
  racine.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-cloud]');
    if (!b || b.disabled) return;
    const action = b.dataset.cloud;
    if (action === 'sync') await cloud.synchroniser();
    if (action === 'retry') await cloud.initialiser();
    if (action === 'reload') location.reload();
    if (action === 'transfert' && confirm('Transférer le carnet local d’origine dans ce compte Google ? Il deviendra le carnet actif. Les anciennes versions Drive seront conservées.')) await cloud.conserverLocale({ transfert: true });
    if (action === 'local' && (cloud.statut.phase === 'transfert' || confirm('Utiliser le carnet affiché sur cet appareil comme version active dans Drive ? Les versions précédentes seront conservées.'))) await cloud.conserverLocale();
    if (action === 'version' && confirm('Reprendre cette version Drive ? Une sauvegarde de votre carnet affiché sera téléchargée avant son remplacement.')) {
      telecharger(`carnet-avant-reprise-${isoDate()}.json`, JSON.stringify(etat, null, 1));
      await cloud.choisirVersion(b.dataset.version);
    }
    if (action === 'deconnexion' && (!cloud.statut.attente || confirm('Des modifications attendent leur envoi. Elles resteront dans le cache de ce compte sur cet appareil. Déconnecter quand même ?'))) await cloud.deconnecter();
  });
}
