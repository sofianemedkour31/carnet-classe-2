// Présences par période, compatibles avec les anciennes plages annuelles.
export const PERIODES_PRESENCES = [1, 2, 3, 4, 5];
const uid = () => Math.random().toString(36).slice(2, 11);
const actif = (plage, p) => !plage.periodes?.length || plage.periodes.includes(p);
function verifierPeriode(p) {
  if (!PERIODES_PRESENCES.includes(p)) throw new Error('Choisis une période de P1 à P5.');
}
function plage(eleve, index, p) {
  verifierPeriode(p);
  const pr = Number.isInteger(index) && index >= 0 ? eleve.presences?.[index] : null;
  if (!pr || !actif(pr, p)) throw new Error('Cette présence n’existe plus pour cette période.');
  return pr;
}

export function estTempsPartiel(eleve, p) {
  const valeur = eleve.tempsPartielParPeriode?.[p];
  return typeof valeur === 'boolean' ? valeur : Boolean(eleve.tempsPartiel);
}

export function presencesDePeriode(eleve, p) {
  verifierPeriode(p);
  return (eleve.presences || []).map((presence, index) => ({ presence, index })).filter(({ presence }) => actif(presence, p));
}

export function definirTempsPartiel(eleve, p, partiel, { jours = ['lundi', 'mardi', 'jeudi', 'vendredi'], debut = '08:30', fin = '12:00' } = {}) {
  verifierPeriode(p);
  eleve.tempsPartielParPeriode ??= {};
  eleve.tempsPartielParPeriode[p] = Boolean(partiel);
  if (partiel && !presencesDePeriode(eleve, p).length) {
    for (const jour of jours) ajouterPresencePeriode(eleve, p, { jour, debut, fin });
  }
}

export function modifierPresencePeriode(eleve, index, p, changements) {
  const pr = plage(eleve, index, p);
  if (!Object.entries(changements).every(([k, v]) => ['jour', 'debut', 'fin'].includes(k) && typeof v === 'string')) {
    throw new Error('Modification de présence non reconnue.');
  }
  const autres = PERIODES_PRESENCES.filter((n) => n !== p && actif(pr, n));
  if (autres.length) eleve.presences.push({ ...JSON.parse(JSON.stringify(pr)), id: uid(), periodes: autres });
  pr.periodes = [p];
  Object.assign(pr, changements);
}

export function ajouterPresencePeriode(eleve, p, { jour = 'lundi', debut = '08:30', fin = '12:00' } = {}) {
  verifierPeriode(p);
  eleve.presences ??= [];
  eleve.presences.push({ id: uid(), jour, debut, fin, periodes: [p] });
}

export function supprimerPresencePeriode(eleve, index, p) {
  const pr = plage(eleve, index, p);
  const autres = PERIODES_PRESENCES.filter((n) => n !== p && actif(pr, n));
  if (autres.length) pr.periodes = autres;
  else eleve.presences.splice(index, 1);
}

export function dupliquerPresencesPeriode(eleve, source, destinations) {
  verifierPeriode(source);
  if (!Array.isArray(destinations) || !destinations.length) throw new Error('Choisis au moins une période de destination.');
  const cibles = [...new Set(destinations)];
  for (const p of cibles) {
    verifierPeriode(p);
    if (p === source) throw new Error('La période source ne peut pas être une destination.');
  }
  const partiel = estTempsPartiel(eleve, source);
  // Capturer la source avant de retirer des plages partagées avec les destinations.
  const copie = partiel ? presencesDePeriode(eleve, source).map(({ presence }) => JSON.parse(JSON.stringify(presence))) : [];
  eleve.tempsPartielParPeriode ??= {};
  for (const p of cibles) {
    eleve.presences = (eleve.presences || []).flatMap((pr) => {
      if (!actif(pr, p)) return [pr];
      const autres = PERIODES_PRESENCES.filter((n) => n !== p && actif(pr, n));
      return autres.length ? [{ ...pr, periodes: autres }] : [];
    });
    eleve.presences.push(...copie.map((pr) => ({ ...JSON.parse(JSON.stringify(pr)), id: uid(), periodes: [p] })));
    eleve.tempsPartielParPeriode[p] = partiel;
  }
}
