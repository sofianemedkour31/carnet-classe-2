// Format commun au serveur et au navigateur. Les codes du relais restent sur l'appareil.
export function validerCarnet(e) {
  if (!e || ![1, 2, 3, 4].includes(e.v) || !e.reglages || typeof e.reglages !== 'object'
    || !Array.isArray(e.matieres) || !Array.isArray(e.edt?.creneaux)
    || !e.journal || typeof e.journal !== 'object' || Array.isArray(e.journal)) {
    throw new Error('Ce fichier ne contient pas un carnet de classe valide.');
  }
  if (e.v >= 2 && (!Array.isArray(e.sequences) || !Array.isArray(e.programmations) || !Array.isArray(e.planner108?.categories))) {
    throw new Error('Carnet incomplet : fiches, programmations ou planner manquants.');
  }
  if (e.v >= 3 && !e.ulis) throw new Error('Carnet incomplet : dispositif ULIS manquant.');
  return e;
}

export function donneesCloud(e) {
  const copie = JSON.parse(JSON.stringify(validerCarnet(e)));
  delete copie.reglages.codeAcces;
  return copie;
}

export function memesVersions(a, b) {
  return JSON.stringify([...a].sort()) === JSON.stringify([...b].sort());
}

// Une branche concurrente reste une tête du graphe : aucun fichier n'est écrasé.
export function tetesVersions(fichiers) {
  const parents = new Set(fichiers.flatMap((f) => f.precedentes));
  return fichiers.filter((f) => !parents.has(f.id)).sort((a, b) => b.createdTime.localeCompare(a.createdTime) || a.id.localeCompare(b.id));
}
