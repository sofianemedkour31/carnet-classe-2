// Les créneaux restent compatibles avec les anciennes sauvegardes :
// periodes absent ou vide = toute l'année. Une modification isole la période visée.
export const PERIODES_EPS = [1, 2, 3, 4, 5];
const uid = () => Math.random().toString(36).slice(2, 11);
const actif = (s, p) => !s.periodes?.length || s.periodes.includes(p);
function verifierPeriode(p) {
  if (!PERIODES_EPS.includes(p)) throw new Error('Choisis une période de P1 à P5.');
}
function creneau(classe, index, p) {
  verifierPeriode(p);
  const s = Number.isInteger(index) && index >= 0 ? classe.sport?.[index] : null;
  if (!s || !actif(s, p)) throw new Error('Ce créneau d’EPS n’existe plus pour cette période.');
  return s;
}

export function sportsDePeriode(classe, p) {
  verifierPeriode(p);
  return (classe.sport || []).map((sport, index) => ({ sport, index })).filter(({ sport }) => actif(sport, p));
}

export function modifierSportPeriode(classe, index, p, changements) {
  const s = creneau(classe, index, p);
  if (!Object.entries(changements).every(([k, v]) => ['jour', 'debut', 'fin', 'libelle'].includes(k) && typeof v === 'string')) {
    throw new Error('Modification du créneau d’EPS non reconnue.');
  }
  const autres = PERIODES_EPS.filter((n) => n !== p && actif(s, n));
  if (autres.length) {
    // Garder le créneau édité au même index : les autres champs du formulaire
    // continuent de le modifier sans perdre le focus ni le clic suivant.
    classe.sport.push({ ...JSON.parse(JSON.stringify(s)), id: uid(), periodes: autres });
  }
  s.periodes = [p];
  Object.assign(s, changements);
  return s;
}

export function ajouterSportPeriode(classe, p, jour = 'lundi') {
  verifierPeriode(p);
  classe.sport ??= [];
  classe.sport.push({ id: uid(), jour, debut: '14:00', fin: '15:00', libelle: 'EPS', periodes: [p] });
}

export function supprimerSportPeriode(classe, index, p) {
  const s = creneau(classe, index, p);
  const autres = PERIODES_EPS.filter((n) => n !== p && actif(s, n));
  if (autres.length) s.periodes = autres;
  else classe.sport.splice(index, 1);
}
