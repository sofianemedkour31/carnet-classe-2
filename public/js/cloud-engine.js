import { donneesCloud, memesVersions } from './donnees-cloud.js';

// Moteur testable sans navigateur : l'état local reste disponible pendant les pannes.
export function creerSynchronisation({ store, requete, stockage, notifier = () => {}, programmer = setTimeout, annuler = clearTimeout }) {
  const statut = { configure: null, utilisateur: null, phase: 'chargement', erreur: '', versions: [], dossierId: null,
    attente: false, derniereSauvegarde: null, transfertDisponible: false, cacheDisponible: true, occupe: false };
  let meta = { versions: [], sale: false };
  let numero = 0;
  let minuteur;
  let pret = false;
  let bloque = false;
  let ongletBloque = false;
  const saisiesAvantConnexion = new Set();
  const cleMeta = () => `carnet-cloud-${statut.utilisateur.id}`;
  const publier = () => { statut.attente = meta.sale; notifier(statut); };
  function sauverMeta() {
    try { stockage.setItem(cleMeta(), JSON.stringify(meta)); }
    catch { statut.cacheDisponible = false; }
    publier();
  }
  function echouer(e) {
    statut.erreur = e.message || 'Connexion indisponible. Réessayez.';
    if (e.status === 409) { bloque = true; statut.phase = 'conflit'; }
    else if (e.status === 401) { bloque = true; statut.phase = 'reconnexion'; }
    else statut.phase = 'erreur';
    publier();
  }
  function verifierCompte(r) {
    if (r.compteId !== statut.utilisateur.id) {
      throw Object.assign(new Error('Le compte Google a changé dans un autre onglet. Rechargez la page pour ouvrir ce compte.'), { status: 401 });
    }
  }
  function planifier() {
    annuler(minuteur);
    if (pret && !bloque) minuteur = programmer(() => synchroniser(), 4000);
  }
  store.abonnerModifications(({ persiste }) => {
    if (!statut.utilisateur) {
      if (store.compteLocal()) saisiesAvantConnexion.add(store.compteLocal());
      return;
    }
    numero++;
    meta.sale = true;
    if (!persiste) statut.cacheDisponible = false;
    sauverMeta();
    planifier();
  });

  async function executer(fn) {
    if (statut.occupe) return;
    statut.occupe = true;
    publier();
    try { await fn(); }
    catch (e) { echouer(e); }
    finally { statut.occupe = false; publier(); }
  }

  function recevoir(r) {
    verifierCompte(r);
    statut.versions = r.versions;
    statut.dossierId = r.dossierId;
  }

  function appliquer(donnees, versions) {
    // Le code Albert n'est jamais envoyé à Drive ; il reste propre à cet appareil.
    donnees.reglages.codeAcces = store.etat.reglages.codeAcces || '';
    store.remplacer(donnees, { distant: true });
    meta = { versions, sale: false };
    sauverMeta();
  }

  async function envoyer() {
    const revision = numero;
    const r = await requete('/api/drive', { method: 'POST', body: { donnees: donneesCloud(store.etat), precedentes: meta.versions } });
    recevoir(r);
    meta.versions = r.versions.map((v) => v.id);
    meta.sale = numero !== revision; // une saisie pendant le réseau reste en attente
    statut.phase = 'synchronise';
    statut.erreur = '';
    statut.derniereSauvegarde = new Date().toISOString();
    sauverMeta();
    if (meta.sale) planifier();
  }

  async function verifier() {
    const r = await requete('/api/drive');
    recevoir(r);
    const ids = r.versions.map((v) => v.id);
    if (ids.length > 1 || (meta.sale && !memesVersions(ids, meta.versions))
      || (!ids.length && meta.versions.length)) {
      bloque = true;
      statut.phase = 'conflit';
      statut.erreur = 'Plusieurs versions existent. Exportez votre copie puis choisissez celle à reprendre.';
      return;
    }
    if (meta.sale) return envoyer();
    if (r.donnees && !memesVersions(ids, meta.versions)) appliquer(r.donnees, ids);
    if (!ids.length) {
      bloque = true;
      statut.phase = 'transfert';
    } else {
      statut.phase = 'synchronise';
      statut.erreur = '';
    }
  }

  async function initialiser() {
    if (ongletBloque) return;
    return executer(async () => {
      pret = false;
      bloque = true;
      const r = await requete('/api/google');
      statut.configure = r.configure;
      statut.utilisateur = r.utilisateur;
      statut.erreur = '';
      if (!r.utilisateur) {
        statut.phase = store.compteLocal() ? 'reconnexion' : 'local';
        return;
      }
      const cache = store.lireCarnetLocal(r.utilisateur.id);
      const ancienCompte = store.compteLocal();
      if (ancienCompte !== r.utilisateur.id) store.choisirCompte(r.utilisateur.id);
      try { meta = JSON.parse(stockage.getItem(cleMeta())) || { versions: [], sale: !!cache }; }
      catch { meta = { versions: [], sale: !!cache }; }
      if (!Array.isArray(meta.versions) || typeof meta.sale !== 'boolean') meta = { versions: [], sale: !!cache };
      if (!cache) meta = { versions: [], sale: false };
      if (saisiesAvantConnexion.has(r.utilisateur.id)) meta.sale = true;
      statut.transfertDisponible = !!store.lireCarnetLocal();
      bloque = false;
      // L'abonnement capture déjà les saisies intervenant pendant cette lecture.
      await verifier();
      pret = true;
      sauverMeta();
    });
  }

  async function synchroniser() {
    if (!statut.utilisateur || !pret || bloque) return;
    return executer(verifier);
  }

  async function conserverLocale({ transfert = false } = {}) {
    if (!statut.utilisateur || ongletBloque) return;
    return executer(async () => {
      // On relit les versions avant une résolution explicite de conflit.
      const r = await requete('/api/drive');
      recevoir(r);
      if (transfert) {
        const local = store.lireCarnetLocal();
        if (!local) throw new Error('Aucun carnet local à transférer.');
        store.remplacer(local);
      }
      meta.versions = r.versions.map((v) => v.id);
      meta.sale = true;
      sauverMeta();
      await envoyer();
      bloque = false;
      pret = true;
      if (meta.sale) planifier();
    });
  }

  async function choisirVersion(id) {
    if (!statut.utilisateur || ongletBloque) return;
    return executer(async () => {
      const revision = numero;
      const r = await requete(`/api/drive?version=${encodeURIComponent(id)}`);
      recevoir(r);
      if (numero !== revision) throw new Error('Le carnet a été modifié pendant le chargement. Exportez-le puis réessayez.');
      appliquer(r.donnees, r.versions.map((v) => v.id));
      // Une nouvelle version réunit les branches, les anciens fichiers sont conservés.
      meta.sale = r.versions.length > 1;
      sauverMeta();
      if (meta.sale) await envoyer();
      bloque = false;
      pret = true;
      statut.phase = 'synchronise';
      statut.erreur = '';
    });
  }

  async function deconnecter() {
    return executer(async () => {
      await requete('/api/google?action=deconnexion', { method: 'POST' });
      annuler(minuteur);
      pret = false;
      bloque = true;
      statut.utilisateur = null;
      meta = { versions: [], sale: false };
      statut.versions = [];
      statut.dossierId = null;
      statut.erreur = '';
      statut.phase = 'local';
      store.choisirCompte(null);
    });
  }

  function autreOnglet() {
    if (!statut.utilisateur) return;
    bloque = true;
    ongletBloque = true;
    statut.phase = 'onglet';
    statut.erreur = 'Le carnet a changé dans un autre onglet. Exportez vos modifications puis rechargez cette page.';
    publier();
  }
  return { statut, initialiser, synchroniser, conserverLocale, choisirVersion, deconnecter, autreOnglet };
}
