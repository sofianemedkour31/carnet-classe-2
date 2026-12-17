// Emploi du temps du dispositif ULIS : modèle et moteur de contraintes.
// Module pur (aucun accès au DOM ni au stockage) : testable sous Node, réutilisable partout.
import { estTempsPartiel } from './presences.js';

export const TYPES = {
  RU: { court: 'RU', libelle: 'Regroupement ULIS', couleur: '#CAEEFB', bord: '#0F9ED5' },
  CR: { court: 'CR', libelle: 'Classe de référence', couleur: '#D9F2D0', bord: '#4EA72E' },
  AESH: { court: 'AESH', libelle: 'Présence de l’AESH', couleur: '#FFFFB7', bord: '#C4B443' },
  SOIN: { court: 'SANTÉ', libelle: 'Prise en charge extérieure · santé', couleur: '#FFFFFF', bord: '#7A869A' },
};

// Teintes du thème Office du PowerPoint fourni (lumMod/lumOff compris).
export const STYLES_ULIS = {
  CR: TYPES.CR,
  CO: { court: 'CR + coordo', libelle: 'Co-intervention avec le coordo', couleur: '#F6C6AD', bord: '#E97132' },
  AESH: TYPES.AESH,
  RU: TYPES.RU,
  SOIN: TYPES.SOIN,
};
export const COULEURS_ULIS = {
  ...Object.fromEntries(Object.entries(STYLES_ULIS).map(([cle, s]) => [cle, { libelle: s.libelle, couleur: s.couleur }])),
  RU_AESH: { libelle: 'Regroupement ULIS avec AESH', couleur: '#C1E5F5' },
  ABSENCE: { libelle: 'Absence de l’élève', couleur: '#E8E8E8' },
};
export const couleurValide = (valeur) => typeof valeur === 'string' && /^#[0-9a-f]{6}$/i.test(valeur);

/** Anciennes sauvegardes et vues sans palette : couleurs du modèle fourni. */
export function paletteUlis(u, mode) {
  const personnalisation = ['coordo', 'eleve'].includes(mode) ? u?.couleurs?.[mode] : null;
  return Object.fromEntries(Object.entries(COULEURS_ULIS).map(([cle, s]) => [cle,
    couleurValide(personnalisation?.[cle]) ? personnalisation[cle] : s.couleur]));
}

export function styleCreneau(c, u, mode) {
  const cle = c.type === 'CR' && c.coordo ? 'CO' : c.type === 'RU' && c.aesh?.length ? 'RU_AESH' : TYPES[c.type] ? c.type : 'CR';
  const style = cle === 'RU_AESH' ? TYPES.RU : STYLES_ULIS[cle];
  return { ...style, couleur: paletteUlis(u, mode)[cle] };
}

export const TRAME_ULIS = [
  { debut: '08:20', fin: '08:30', libelle: 'Accueil', commun: true, hauteur: 524899 },
  { debut: '08:30', fin: '10:00', libelle: '', hauteur: 735901 },
  { debut: '10:00', fin: '10:15', libelle: 'Récréation', commun: true, hauteur: 480303 },
  { debut: '10:15', fin: '11:30', libelle: '', hauteur: 573864 },
  { debut: '11:30', fin: '13:20', libelle: 'Pause méridienne', commun: true, hauteur: 316389 },
  { debut: '13:20', fin: '13:30', libelle: 'Accueil', commun: true, hauteur: 326590 },
  { debut: '13:30', fin: '14:00', libelle: '', hauteur: 624994 },
  { debut: '14:00', fin: '15:00', libelle: '', hauteur: 620663 },
  { debut: '15:00', fin: '15:15', libelle: 'Récréation', commun: true, hauteur: 336255 },
  { debut: '15:15', fin: '16:30', libelle: '', hauteur: 624994 },
];

export const JOURS_ULIS = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi'];

const uid = () => Math.random().toString(36).slice(2, 9);
export const min = (h) => { const [a, b] = String(h || '0:0').split(':').map(Number); return a * 60 + b; };
export const hhmm = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const chevauche = (a, b) => a.jour === b.jour && min(a.debut) < min(b.fin) && min(b.debut) < min(a.fin);
const actifEn = (x, p) => !x.periodes?.length || x.periodes.includes(p);

export function ulisInitial() {
  return {
    periode: 1,
    jours: ['lundi', 'mardi', 'jeudi', 'vendredi'],
    journee: { debut: '08:20', fin: '16:30' },
    pauses: TRAME_ULIS.filter((r) => r.commun && r.libelle !== 'Accueil').map(({ debut, fin, libelle }) => ({ debut, fin, libelle })),
    trame: TRAME_ULIS.map((r) => ({ ...r })),
    couleurs: { coordo: {}, eleve: {} },
    site: 'Site principal',
    trajet: 10,
    coordo: { nom: 'Coordonnateur·rice', quotite: 0 },
    aesh: [{ id: uid(), nom: 'AESH-co', quotite: 0 }],
    classes: [],
    eleves: [],
    creneaux: [],
  };
}

// ───────────────────────── Sélecteurs ─────────────────────────
export const classeDe = (u, eleve) => u.classes.find((c) => c.id === eleve?.classeId);
export const creneauxPeriode = (u, p = u.periode) => u.creneaux.filter((c) => c.periode === p);
export const siteDe = (u, cr) => (cr.type === 'RU' || !cr.classeId ? u.site : u.classes.find((c) => c.id === cr.classeId)?.site || u.site);
export const intervenants = (cr) => [...(cr.coordo ? ['coordo'] : []), ...(cr.aesh || [])];
export const nomIntervenant = (u, id) => (id === 'coordo' ? u.coordo.nom : u.aesh.find((a) => a.id === id)?.nom || 'AESH');

/** Plages où un élève ne peut pas être pris en charge hors de sa classe (EPS) ou n'est pas à l'école (temps partiel). */
export function indisposEleve(u, eleve, p = u.periode) {
  const out = [];
  const classe = classeDe(u, eleve);
  for (const s of classe?.sport || []) {
    if (actifEn(s, p)) out.push({ jour: s.jour, debut: s.debut, fin: s.fin, motif: 'sport', texte: `${s.libelle || 'EPS'} de ${classe.nom}` });
  }
  if (estTempsPartiel(eleve, p)) {
    for (const jour of u.jours) {
      const presences = (eleve.presences || []).filter((x) => x.jour === jour && actifEn(x, p)).sort((a, b) => min(a.debut) - min(b.debut));
      let t = min(u.journee.debut);
      for (const pr of presences) {
        if (min(pr.debut) > t) out.push({ jour, debut: hhmm(t), fin: pr.debut, motif: 'absent', texte: 'absent (temps partiel)' });
        t = Math.max(t, min(pr.fin));
      }
      if (t < min(u.journee.fin)) out.push({ jour, debut: hhmm(t), fin: u.journee.fin, motif: 'absent', texte: 'absent (temps partiel)' });
    }
  }
  return out;
}

/** Plages déjà occupées pour un intervenant (« coordo » ou id d'AESH). */
export const occupationIntervenant = (u, id, p = u.periode, sauf = null) =>
  creneauxPeriode(u, p).filter((c) => c.id !== sauf && intervenants(c).includes(id));

// ───────────────────────── Conflits ─────────────────────────
/**
 * Conflits d'une période. Renvoie Map creneauId → [{ niveau: 'bloquant' | 'attention', message }].
 * Règles :
 *  - RU pendant l'EPS de la classe de l'élève : bloquant (l'élève doit être en classe pour l'EPS) ;
 *  - élève à temps partiel absent pendant une prise en charge : bloquant ;
 *  - un élève en RU et en CR en même temps : bloquant (la présence AESH, elle, se superpose normalement) ;
 *  - un intervenant à deux endroits en même temps : bloquant ;
 *  - CR avec un élève qui n'est pas de cette classe : attention ;
 *  - hors des horaires de la journée ou pendant une pause : attention ;
 *  - deux créneaux d'un même intervenant sur des sites différents sans le temps de trajet : attention.
 */
export function conflits(u, p = u.periode) {
  const crs = creneauxPeriode(u, p);
  const res = new Map(crs.map((c) => [c.id, []]));
  const ajout = (id, niveau, message) => { const l = res.get(id); if (!l.some((x) => x.message === message)) l.push({ niveau, message }); };
  const eleve = (id) => u.eleves.find((e) => e.id === id);

  for (const c of crs) {
    if (min(c.fin) <= min(c.debut)) ajout(c.id, 'bloquant', 'La fin est avant le début.');
    if (min(c.debut) < min(u.journee.debut) || min(c.fin) > min(u.journee.fin)) ajout(c.id, 'attention', `En dehors de la journée (${u.journee.debut}–${u.journee.fin}).`);
    for (const pz of u.pauses || []) if (chevauche(c, { ...pz, jour: c.jour })) ajout(c.id, 'attention', `Empiète sur : ${pz.libelle || 'pause'} (${pz.debut}–${pz.fin}).`);

    for (const eid of c.eleves || []) {
      const e = eleve(eid);
      if (!e) continue;
      for (const ind of indisposEleve(u, e, p)) {
        if (!chevauche(c, ind)) continue;
        if (ind.motif === 'absent' && c.type !== 'SOIN') ajout(c.id, 'bloquant', `${e.prenom} est absent·e (temps partiel) de ${ind.debut} à ${ind.fin}.`);
        if (ind.motif === 'sport' && c.type === 'RU') ajout(c.id, 'bloquant', `${e.prenom} a ${ind.texte} de ${ind.debut} à ${ind.fin}.`);
      }
      if (c.type === 'CR' && c.classeId && e.classeId !== c.classeId) ajout(c.id, 'attention', `${e.prenom} n'est pas de cette classe de référence.`);
    }
  }

  for (let i = 0; i < crs.length; i++) {
    for (let j = i + 1; j < crs.length; j++) {
      const a = crs[i], b = crs[j];
      if (!chevauche(a, b)) continue;
      // même élève à deux endroits (RU / CR) en même temps
      if (a.type !== 'AESH' && b.type !== 'AESH') {
        for (const eid of (a.eleves || []).filter((x) => (b.eleves || []).includes(x))) {
          const e = eleve(eid);
          ajout(a.id, 'bloquant', `${e?.prenom || 'Un élève'} est aussi en ${TYPES[b.type].court} à ce moment.`);
          ajout(b.id, 'bloquant', `${e?.prenom || 'Un élève'} est aussi en ${TYPES[a.type].court} à ce moment.`);
        }
      }
      // un intervenant à deux endroits
      for (const id of intervenants(a).filter((x) => intervenants(b).includes(x))) {
        ajout(a.id, 'bloquant', `${nomIntervenant(u, id)} est déjà prévu·e sur un autre créneau (${b.debut}–${b.fin}).`);
        ajout(b.id, 'bloquant', `${nomIntervenant(u, id)} est déjà prévu·e sur un autre créneau (${a.debut}–${a.fin}).`);
      }
    }
  }

  // temps de trajet entre deux sites, pour chaque intervenant
  const ids = ['coordo', ...u.aesh.map((a) => a.id)];
  for (const id of ids) {
    for (const jour of u.jours) {
      const liste = crs.filter((c) => c.jour === jour && intervenants(c).includes(id)).sort((a, b) => min(a.debut) - min(b.debut));
      for (let i = 1; i < liste.length; i++) {
        const a = liste[i - 1], b = liste[i];
        const ecart = min(b.debut) - min(a.fin);
        if (ecart >= 0 && ecart < (u.trajet || 0) && siteDe(u, a) !== siteDe(u, b)) {
          ajout(b.id, 'attention', `${nomIntervenant(u, id)} change de site (${siteDe(u, a)} → ${siteDe(u, b)}) avec ${ecart} min seulement.`);
        }
      }
    }
  }
  return res;
}

// ───────────────────────── Disponibilités ─────────────────────────
/**
 * Pour un jour, les plages bloquées (avec raisons) et libres, pour un groupe d'élèves et d'intervenants.
 * `type` compte : l'EPS de la classe ne bloque que le RU.
 */
export function disponibilites(u, { jour, eleves = [], intervenantsIds = [], type = 'RU', p = u.periode, sauf = null }) {
  const bloques = [];
  for (const pz of u.pauses || []) bloques.push({ debut: min(pz.debut), fin: min(pz.fin), raison: pz.libelle || 'Pause', motif: 'pause' });
  for (const eid of eleves) {
    const e = u.eleves.find((x) => x.id === eid);
    if (!e) continue;
    for (const ind of indisposEleve(u, e, p)) {
      if (ind.jour !== jour) continue;
      if (ind.motif === 'sport' && type !== 'RU') continue;
      if (ind.motif === 'absent' && type === 'SOIN') continue;
      bloques.push({ debut: min(ind.debut), fin: min(ind.fin), raison: `${e.prenom} : ${ind.texte}`, motif: ind.motif });
    }
    if (type !== 'AESH') {
      for (const c of creneauxPeriode(u, p)) {
        if (c.id === sauf || c.jour !== jour || c.type === 'AESH' || !(c.eleves || []).includes(eid)) continue;
        bloques.push({ debut: min(c.debut), fin: min(c.fin), raison: `${e.prenom} : déjà en ${TYPES[c.type].court}`, motif: 'occupe' });
      }
    }
  }
  for (const id of intervenantsIds) {
    for (const c of occupationIntervenant(u, id, p, sauf)) {
      if (c.jour !== jour) continue;
      bloques.push({ debut: min(c.debut), fin: min(c.fin), raison: `${nomIntervenant(u, id)} : déjà en ${TYPES[c.type].court}`, motif: 'occupe' });
    }
  }
  // plages libres = journée − union des plages bloquées
  const d0 = min(u.journee.debut), d1 = min(u.journee.fin);
  const tri = bloques.map((b) => ({ ...b, debut: Math.max(d0, b.debut), fin: Math.min(d1, b.fin) })).filter((b) => b.fin > b.debut).sort((a, b) => a.debut - b.debut);
  const libres = [];
  let t = d0;
  for (const b of tri) {
    if (b.debut > t) libres.push({ debut: t, fin: b.debut });
    t = Math.max(t, b.fin);
  }
  if (t < d1) libres.push({ debut: t, fin: d1 });
  return { bloques: tri, libres };
}

/**
 * Qui peut être pris en charge sur une plage donnée ? Pour chaque élève : disponible ou non, et pourquoi.
 * RU : l'EPS de la classe, l'absence (temps partiel) et un autre RU/CR au même moment empêchent.
 * CR : l'absence et un autre RU/CR. AESH : seule l'absence empêche.
 */
export function elevesDisponibles(u, { jour, debut, fin, type = 'RU', p = u.periode, sauf = null }) {
  const plage = { jour, debut, fin };
  return u.eleves.map((e) => {
    const raisons = [];
    for (const ind of indisposEleve(u, e, p)) {
      if (!chevauche(plage, ind)) continue;
      if (ind.motif === 'absent' && type !== 'SOIN') raisons.push({ motif: 'absent', texte: `absent·e ${ind.debut}–${ind.fin}` });
      if (ind.motif === 'sport' && type === 'RU') raisons.push({ motif: 'sport', texte: `${ind.texte} ${ind.debut}–${ind.fin}` });
    }
    if (type !== 'AESH') {
      for (const c of creneauxPeriode(u, p)) {
        if (c.id === sauf || c.type === 'AESH' || !(c.eleves || []).includes(e.id) || !chevauche(plage, c)) continue;
        raisons.push({ motif: 'occupe', texte: `déjà en ${TYPES[c.type].court} ${c.debut}–${c.fin}` });
      }
    }
    return { eleve: e, dispo: !raisons.length, raisons };
  });
}

/**
 * Classes de référence sur une plage, pour une co-intervention (CR) : disponibles ou non (EPS, autre
 * co-intervention déjà prévue), avec leurs élèves du dispositif présents à ce moment.
 */
export function classesDisponibles(u, { jour, debut, fin, p = u.periode, sauf = null }) {
  const plage = { jour, debut, fin };
  const presents = new Set(elevesDisponibles(u, { jour, debut, fin, type: 'CR', p, sauf }).filter((d) => d.dispo).map((d) => d.eleve.id));
  return u.classes.map((cl) => {
    const raisons = [];
    for (const s of cl.sport || []) if (actifEn(s, p) && chevauche(plage, s)) raisons.push({ motif: 'sport', texte: `${s.libelle || 'EPS'} ${s.debut}–${s.fin}` });
    for (const c of creneauxPeriode(u, p)) {
      if (c.id !== sauf && c.type === 'CR' && c.classeId === cl.id && chevauche(plage, c)) raisons.push({ motif: 'occupe', texte: `co-intervention déjà prévue ${c.debut}–${c.fin}` });
    }
    const eleves = u.eleves.filter((e) => e.classeId === cl.id).map((e) => e.id);
    return { classe: cl, dispo: !raisons.length, raisons, eleves, presents: eleves.filter((id) => presents.has(id)) };
  });
}

// ───────────────────────── Totaux ─────────────────────────
const duree = (c) => Math.max(0, min(c.fin) - min(c.debut));

export function totauxEleve(u, eleveId, p = u.periode) {
  const t = { RU: 0, CR: 0, AESH: 0 };
  for (const c of creneauxPeriode(u, p)) if ((c.eleves || []).includes(eleveId)) t[c.type] = (t[c.type] || 0) + duree(c);
  return t;
}

export function totalIntervenant(u, id, p = u.periode) {
  return occupationIntervenant(u, id, p).reduce((s, c) => s + duree(c), 0);
}

/** Répartit les créneaux d'une journée en colonnes quand ils se chevauchent. */
export function couloirs(liste) {
  const tri = [...liste].sort((a, b) => min(a.debut) - min(b.debut) || min(b.fin) - min(a.fin));
  const fins = [];
  const place = new Map();
  for (const c of tri) {
    let i = fins.findIndex((f) => f <= min(c.debut));
    if (i < 0) { i = fins.length; fins.push(0); }
    fins[i] = min(c.fin);
    place.set(c.id, i);
  }
  // nombre de colonnes utiles pour chaque créneau = maximum des chevauchements de son groupe
  const groupes = [];
  for (const c of tri) {
    const g = groupes.find((x) => x.some((y) => min(y.debut) < min(c.fin) && min(c.debut) < min(y.fin)));
    if (g) g.push(c); else groupes.push([c]);
  }
  const largeur = new Map();
  for (const g of groupes) { const n = Math.max(...g.map((c) => place.get(c.id))) + 1; g.forEach((c) => largeur.set(c.id, n)); }
  return { place, largeur };
}

export function exemple() {
  const u = ulisInitial();
  const [a1] = u.aesh;
  a1.nom = 'Mme Benali (AESH-co)';
  a1.quotite = 24 * 60;
  u.coordo = { nom: 'Coordonnateur ULIS', quotite: 24 * 60 };
  u.site = 'École Jules Ferry';
  const cl = (nom, niveau, site, sport) => ({ id: uid(), nom, niveau, site, enseignant: '', sport: sport.map(([jour, debut, fin, libelle = 'EPS']) => ({ id: uid(), jour, debut, fin, libelle, periodes: [] })) });
  const cp = cl('CP A', 'CP', 'École Jules Ferry', [['mardi', '14:00', '15:00'], ['vendredi', '09:00', '10:00']]);
  const ce1 = cl('CE1 B', 'CE1', 'École Jules Ferry', [['lundi', '15:00', '16:00'], ['jeudi', '10:30', '11:30', 'Piscine']]);
  const ce2 = cl('CE2 A', 'CE2', 'Annexe Pasteur', [['mardi', '09:00', '10:00'], ['jeudi', '14:00', '15:00']]);
  u.classes = [cp, ce1, ce2];
  const el = (prenom, classe, extra = {}) => ({ id: uid(), prenom, classeId: classe.id, tempsPartiel: false, presences: [], ...extra });
  const eleves = [
    el('Inès', cp), el('Rayan', ce1), el('Léa', ce1),
    el('Noah', ce2, { tempsPartiel: true, presences: ['lundi', 'mardi', 'jeudi', 'vendredi'].map((jour) => ({ id: uid(), jour, debut: '08:30', fin: '12:00', periodes: [] })) }),
    el('Adam', ce2),
  ];
  u.eleves = eleves;
  const [ines, rayan, lea, noah, adam] = eleves;
  const cr = (jour, debut, fin, type, ids, extra = {}) => ({ id: uid(), periode: 1, jour, debut, fin, type, eleves: ids.map((e) => e.id), coordo: false, aesh: [], classeId: null, objet: '', ...extra });
  u.creneaux = [
    cr('lundi', '09:00', '10:00', 'RU', [rayan, lea, ines], { coordo: true, objet: 'Lecture — groupe de besoin' }),
    cr('lundi', '10:30', '11:30', 'RU', [noah, adam], { coordo: true, objet: 'Numération' }),
    cr('lundi', '09:00', '10:00', 'AESH', [noah], { aesh: [a1.id], classeId: ce2.id, objet: 'Accompagnement en classe' }),
    cr('lundi', '14:00', '15:00', 'CR', [rayan, lea], { classeId: ce1.id, coordo: true, objet: 'Co-intervention maths' }),
    cr('mardi', '09:00', '10:00', 'RU', [adam, ines], { coordo: true, objet: 'Production d’écrits' }),
    cr('mardi', '10:30', '11:30', 'AESH', [rayan], { aesh: [a1.id], classeId: ce1.id, objet: 'Étayage lecture' }),
    cr('jeudi', '09:00', '10:00', 'RU', [lea, rayan], { coordo: true, aesh: [a1.id], objet: 'Résolution de problèmes' }),
    cr('jeudi', '14:00', '15:00', 'RU', [noah], { coordo: true, objet: 'Lecture' }),
  ];
  return u;
}
