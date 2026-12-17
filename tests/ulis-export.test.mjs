import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ulisInitial, styleCreneau, conflits, elevesDisponibles, totauxEleve, paletteUlis } from '../public/js/ulis.js';
import { creerModele, lignesModele, modeleSVG, imageSure, calendrierEleve, pictogrammesCreneau, sourcePicto, libelleCreneau } from '../public/js/ulis-modele.js';
import { fichierPPTX, fichierPDF } from '../public/js/ulis-export.js';

const configuration = () => ({ ...ulisInitial(), classes: [{ id: 'cl', nom: 'CE1' }], eleves: [{ id: 'e', prenom: 'Élève <test>', classeId: 'cl' }] });
const cr = (extra = {}) => ({ id: 'cr', periode: 1, jour: 'lundi', debut: '08:30', fin: '10:00', type: 'CR', coordo: false, eleves: ['e'], aesh: [], classeId: 'cl', ...extra });

test('code couleur : classe verte, co-intervention orange, AESH jaune et RU bleu', () => {
  assert.equal(styleCreneau(cr()).couleur, '#D9F2D0');
  assert.equal(styleCreneau(cr({ coordo: true })).couleur, '#F6C6AD');
  assert.equal(styleCreneau(cr({ type: 'AESH' })).couleur, '#FFFFB7');
  assert.equal(styleCreneau(cr({ type: 'RU' })).couleur, '#CAEEFB');
  assert.equal(styleCreneau(cr({ type: 'RU', aesh: ['a'] })).couleur, '#C1E5F5');
});

test('modèle fourni : quatre jours, deux accueils, deux récréations et repas', () => {
  const u = configuration();
  const lignes = lignesModele(u, []);
  assert.equal(lignes.length, 10);
  assert.deepEqual(lignes.filter((r) => r.commun).map((r) => r.libelle), ['Accueil', 'Récréation', 'Pause méridienne', 'Accueil', 'Récréation']);
  const scene = creerModele(u, { mode: 'eleve', id: 'e' }, [], { titre: 'Emploi du temps <élève>' });
  assert.equal(scene.zones.length, 20);
  assert.ok(scene.elements.every((e) => Number.isFinite(e.x) && Number.isFinite(e.y)));
  assert.match(modeleSVG(scene), /Emploi du temps &lt;élève&gt;/);
});

test('pictogramme importé et AESH superposée : une case, plusieurs pictogrammes', () => {
  const u = configuration(), v = { mode: 'eleve', id: 'e' };
  const image = 'data:image/png;base64,AAAA';
  const scene = creerModele(u, v, [cr({ image }), cr({ id: 'a', type: 'AESH' })]);
  assert.ok(scene.elements.some((e) => e.type === 'image' && e.src === image));
  const zones = scene.zones.filter((z) => z.cr);
  assert.equal(zones.length, 1);
  const calendrier = calendrierEleve(u, u.eleves[0], [cr({ image }), cr({ id: 'a', type: 'AESH' })]);
  const caseIntervention = calendrier.find((r) => r.cr);
  assert.equal(caseIntervention.fond, '#FFFFB7');
  assert.ok(caseIntervention.sources.includes(image));
  assert.ok(caseIntervention.sources.includes(sourcePicto('accompagnement')));
  assert.deepEqual(calendrierEleve(u, u.eleves[0], [cr({ picto: 'aucun' })]).find((r) => r.cr).sources, []);
  const ancienReglage = creerModele(u, v, [cr()], { pictos: false });
  assert.ok(ancienReglage.elements.some((e) => e.type === 'image'));
  assert.ok(ancienReglage.elements.filter((e) => e.type === 'texte').every((e) => e.repere));
  assert.equal(imageSure('https://exemple.fr/image.png'), false);
  assert.equal(imageSure('data:image/svg+xml;base64,AAAA'), false);
});

test('calendrier élève : jours et tous les horaires conservés, aucun texte dans les contenus', () => {
  const u = configuration();
  u.eleves[0].tempsPartiel = true;
  u.eleves[0].presences = [{ jour: 'lundi', debut: '08:30', fin: '11:30' }];
  const scene = creerModele(u, { mode: 'eleve', id: 'e' }, [cr({ objet: 'Texte interdit' })], { titre: 'Titre interdit', pictos: false });
  const textes = scene.elements.filter((e) => e.type === 'texte');
  assert.equal(textes.length, 14);
  assert.deepEqual(textes.slice(0, 4).map((e) => e.texte), ['LUNDI', 'MARDI', 'JEUDI', 'VENDREDI']);
  assert.ok(textes.slice(4).every((e) => /^\d{1,2}h\d{2} – \d{1,2}h\d{2}$/.test(e.texte)));
  assert.ok(textes.some((e) => e.texte === '11h30 – 13h20'), 'horaires du repas conservés');
  assert.ok(textes.every((e) => e.repere));
  assert.ok(!textes.some((e) => /interdit|Absent|Accueil|Récréation|Élève|Classe de référence/.test(e.texte)));
  assert.match(modeleSVG(scene), />LUNDI<\/text>/);
  assert.ok(scene.elements.some((e) => e.type === 'image'));
});

test('palettes coordonnateur et élèves indépendantes, persistées et appliquées aux couleurs du modèle', () => {
  const u = configuration();
  u.couleurs.coordo = { CO: '#221144', RU: '#998877' };
  u.couleurs.eleve = { CO: '#BBCCDD', CR: '#112233', RU_AESH: '#ABCDEF', AESH: '#DDEEFF', SOIN: '#AABBCC', ABSENCE: '#8899AA' };
  const co = cr({ coordo: true });
  assert.equal(styleCreneau(co, u, 'coordo').couleur, '#221144');
  assert.equal(styleCreneau(co, u, 'eleve').couleur, '#BBCCDD');
  assert.equal(styleCreneau(co, u, 'aesh').couleur, '#F6C6AD');
  assert.equal(styleCreneau(co, u, 'ensemble').couleur, '#F6C6AD');
  const eleve = calendrierEleve(u, u.eleves[0], [co]);
  assert.equal(eleve.find((c) => c.cr).fond, '#BBCCDD');
  assert.ok(eleve.filter((c) => !c.cr).every((c) => c.fond === '#112233'));
  assert.equal(calendrierEleve(u, u.eleves[0], [cr({ type: 'RU', aesh: ['a'] })]).find((c) => c.cr).fond, '#ABCDEF');
  assert.equal(calendrierEleve(u, u.eleves[0], [cr({ type: 'SOIN' })]).find((c) => c.cr).fond, '#AABBCC');
  const scene = creerModele(u, { mode: 'coordo' }, [co]);
  assert.ok(scene.elements.some((e) => e.type === 'rect' && e.fond === '#221144'));
  assert.ok(scene.elements.some((e) => e.type === 'texte' && e.texte === 'CR + coordo' && e.couleur === '#FFFFFF'));
  assert.match(modeleSVG(scene), /fill="#FFFFFF">CR \+ coordo/);
  const copie = JSON.parse(JSON.stringify(u));
  assert.deepEqual(paletteUlis(copie, 'eleve'), paletteUlis(u, 'eleve'));
  delete copie.couleurs.coordo;
  assert.equal(styleCreneau(co, copie, 'coordo').couleur, '#F6C6AD');
  assert.equal(styleCreneau(co, copie, 'eleve').couleur, '#BBCCDD', 'réinitialiser le coordo ne change pas les élèves');
});

test('anciennes sauvegardes et couleurs invalides : repli sur la couleur du modèle sans modifier les données', () => {
  const u = configuration(); delete u.couleurs;
  const avant = JSON.stringify(u);
  assert.equal(paletteUlis(u, 'eleve').CR, '#D9F2D0');
  assert.equal(JSON.stringify(u), avant);
  u.couleurs = { coordo: { CO: 'red; url(test)' }, eleve: { CR: '#12' } };
  assert.equal(styleCreneau(cr({ coordo: true }), u, 'coordo').couleur, '#F6C6AD');
  assert.equal(paletteUlis(u, 'eleve').CR, '#D9F2D0');
});

test('classe ordinaire verte, EPS et piscine automatiques de la bonne classe et de la bonne période', () => {
  const u = configuration();
  u.classes[0].sport = [
    { jour: 'lundi', debut: '08:30', fin: '10:00', libelle: 'EPS' },
    { jour: 'mardi', debut: '13:30', fin: '15:00', libelle: 'Piscine', periodes: [1] },
    { jour: 'jeudi', debut: '08:30', fin: '10:00', libelle: 'Piscine', periodes: [2] },
  ];
  const cases = calendrierEleve(u, u.eleves[0], []);
  assert.ok(cases.every((c) => c.fond === '#D9F2D0'));
  assert.ok(cases.find((c) => c.jour === 'lundi' && c.debut === 510).sources.includes(sourcePicto('sport')));
  assert.ok(cases.find((c) => c.jour === 'mardi' && c.debut === 810).sources.includes(sourcePicto('piscine')));
  assert.deepEqual(cases.find((c) => c.jour === 'jeudi' && c.debut === 510).sources, [sourcePicto('classe')]);
  assert.ok(!cases.some((c) => c.debut >= 690 && c.fin <= 800), 'pas de classe implicite pendant le repas');
});

test('photos du coordo, de l’enseignant de la classe et des AESH selon les adultes présents', () => {
  const u = configuration();
  const coordo = 'data:image/png;base64,AAAA', enseignant = 'data:image/png;base64,BBBB', aesh = 'data:image/png;base64,CCCC';
  u.coordo.image = coordo; u.classes[0].imageEnseignant = enseignant; u.aesh[0].image = aesh;
  const co = cr({ coordo: true, aesh: [u.aesh[0].id] });
  assert.deepEqual(new Set(pictogrammesCreneau(co, u)), new Set([sourcePicto('classe'), coordo, enseignant, aesh]));
  assert.ok(!pictogrammesCreneau(cr({ type: 'RU', coordo: true }), u).includes(enseignant));
  assert.ok(pictogrammesCreneau(cr({ type: 'RU', coordo: true }), u).includes(coordo));
  assert.ok(calendrierEleve(u, u.eleves[0], []).every((c) => c.sources.includes(enseignant)));
  delete u.coordo.image;
  assert.ok(pictogrammesCreneau(co, u).includes(sourcePicto('enseignant')), 'photo du modèle proposée par défaut');
  const copie = JSON.parse(JSON.stringify(u));
  assert.equal(copie.classes[0].imageEnseignant, enseignant);
  assert.equal(copie.aesh[0].image, aesh);
});

test('soins extérieurs : pictogramme santé, fond blanc, jamais classe verte même hors présence scolaire', () => {
  const u = configuration();
  u.eleves[0].tempsPartiel = true; u.eleves[0].presences = [];
  const soin = cr({ type: 'SOIN', classeId: null }); u.creneaux = [soin];
  const cases = calendrierEleve(u, u.eleves[0], u.creneaux);
  const sante = cases.find((c) => c.etat === 'soin');
  assert.equal(sante.fond, '#FFFFFF'); assert.deepEqual(sante.sources, [sourcePicto('sante')]);
  assert.ok(!cases.some((c) => c.fond === '#D9F2D0'));
  assert.ok(!conflits(u).get('cr').some((c) => c.niveau === 'bloquant'));
  assert.equal(elevesDisponibles(u, { jour: 'lundi', debut: '08:30', fin: '10:00', type: 'SOIN', sauf: 'cr' })[0].dispo, true);
  assert.equal(totauxEleve(u, 'e').SOIN, 90);
});

test('exports adultes lisibles : modalité/classe/enseignant pour le coordo, classe/enseignant pour l’AESH, aucun élève', () => {
  const u = configuration(); u.classes[0].enseignant = 'Mme Martin';
  const c = cr({ coordo: true, objet: 'Séance détaillée à exclure' });
  assert.equal(libelleCreneau(u, 'coordo', c), 'CR + coordo\nCE1\nMme Martin');
  assert.equal(libelleCreneau(u, 'aesh', c), 'CE1\nMme Martin');
  for (const mode of ['ensemble', 'coordo', 'aesh', 'classe']) {
    const scene = creerModele(u, { mode, id: 'cl' }, [c]);
    const textes = scene.elements.filter((e) => e.type === 'texte').map((e) => e.texte).join(' ');
    assert.ok(textes.includes('Mme Martin'));
    assert.ok(!textes.includes('Élève <test>'));
    assert.ok(!textes.includes('Séance détaillée'));
  }
});

test('anciens horaires et pauses personnalisées sont conservés ; créneau hors journée représenté', () => {
  const u = configuration(); delete u.trame;
  u.journee.debut = '08:30'; u.pauses = [{ debut: '12:00', fin: '13:30', libelle: 'Repas adapté' }];
  const lignes = lignesModele(u, [cr({ debut: '08:00' })]);
  assert.equal(lignes[0].debut, 480);
  assert.ok(lignes.some((r) => r.libelle === 'Repas adapté'));
  const scene = creerModele(u, {}, [cr({ debut: '08:00', fin: '17:00', objet: 'UnTitreTrèsLongSansEspaces'.repeat(10) })]);
  assert.ok(scene.zones.filter((z) => z.cr).every((z) => z.h > 0 && z.y >= 70 && z.y + z.h < 683));
  assert.ok(scene.elements.filter((e) => e.type === 'texte').every((e) => e.taille > 0 && Number.isFinite(e.taille)));
});

test('coordonnateur et ensemble : sigles des modalités dans les cases et la légende', () => {
  const u = configuration();
  for (const [type, coordo, sigle] of [['RU', true, 'RU'], ['CR', false, 'CR'], ['CR', true, 'CR + coordo'], ['AESH', false, 'AESH'], ['SOIN', false, 'SANTÉ']]) {
    const c = cr({ type, coordo });
    for (const mode of ['coordo', 'ensemble']) {
      assert.equal(libelleCreneau(u, mode, c).split('\n')[0], sigle);
      const scene = creerModele(u, { mode }, [c]);
      assert.ok(scene.elements.some((e) => e.type === 'texte' && e.texte === sigle));
      assert.ok(!scene.elements.some((e) => e.type === 'texte' && /Regroupement ULIS|Classe de référence|Co-intervention avec|Présence de l’AESH|Prise en charge extérieure/.test(e.texte)));
    }
  }
});

test('ensemble : RU avec coordonnateur et AESH affiche les intervenants affectés, sans doublon', () => {
  const u = configuration();
  u.coordo.nom = 'Mme Dupont';
  u.aesh = [{ id: 'a1', nom: 'Mme Durand' }, { id: 'a2', nom: 'M. Martin' }, { id: 'a3', nom: 'Non affectée' }];
  const c = cr({ type: 'RU', classeId: null, coordo: true, aesh: ['a1', 'a1', 'a2'] });
  const libelle = libelleCreneau(u, 'ensemble', c);
  assert.equal(libelle, 'RU\nDispositif ULIS\nCoordo : Mme Dupont\nAESH : Mme Durand\nAESH : M. Martin');
  const scene = creerModele(u, { mode: 'ensemble' }, [c]);
  const texteCase = scene.elements.filter((e) => e.type === 'texte' && e.y < 680).map((e) => e.texte).join(' ');
  assert.ok(texteCase.includes('Mme Dupont'));
  assert.ok(texteCase.includes('Mme Durand'));
  assert.ok(texteCase.includes('M. Martin'));
  assert.ok(!texteCase.includes('Non affectée'));
  assert.ok(!texteCase.includes('Élève <test>'));
  assert.match(modeleSVG(scene), /Mme Durand/);
});

test('ensemble : RU sans AESH ou sans coordonnateur ne crée pas une présence fictive', () => {
  const u = configuration();
  u.coordo.nom = 'Mme Dupont';
  u.aesh = [{ id: 'a1', nom: 'Mme Durand' }];
  const coordoSeul = libelleCreneau(u, 'ensemble', cr({ type: 'RU', classeId: null, coordo: true, aesh: [] }));
  assert.ok(coordoSeul.includes('Coordo : Mme Dupont'));
  assert.ok(!coordoSeul.includes('AESH'));
  const aeshSeule = libelleCreneau(u, 'ensemble', cr({ type: 'RU', classeId: null, coordo: false, aesh: ['a1'] }));
  assert.ok(aeshSeule.includes('AESH : Mme Durand'));
  assert.ok(!aeshSeule.includes('Mme Dupont'));
  assert.ok(!aeshSeule.includes('Coordo'));
});

test('ensemble : un accompagnement AESH distinct indique aussi son intervenant', () => {
  const u = configuration();
  u.aesh = [{ id: 'a1', nom: 'Mme Durand' }];
  const c = cr({ type: 'AESH', coordo: false, aesh: ['a1'] });
  assert.equal(libelleCreneau(u, 'ensemble', c), 'AESH\nCE1\nAESH : Mme Durand');
  assert.equal(libelleCreneau(u, 'aesh', c), 'CE1', 'la vue dédiée AESH conserve son contenu');
});

test('pause méridienne personnalisée : une seule ligne, avec horaires pour coordo, AESH et élève', () => {
  const u = configuration();
  // 13h20 appartient à l'ancienne trame et découpait le repas 11h30–13h30 en deux lignes.
  u.pauses = u.pauses.map((p) => p.libelle === 'Pause méridienne' ? { ...p, fin: '13:30' } : p);
  const repas = lignesModele(u, []).filter((r) => r.libelle === 'Pause méridienne');
  assert.equal(repas.length, 1);
  assert.equal(repas[0].debut, 11 * 60 + 30);
  assert.equal(repas[0].fin, 13 * 60 + 30);
  assert.equal(lignesModele(u, []).filter((r) => r.libelle === 'Récréation').length, 2);
  for (const mode of ['coordo', 'aesh', 'eleve']) {
    const scene = creerModele(u, { mode, id: 'e' }, []);
    const textes = scene.elements.filter((e) => e.type === 'texte');
    assert.equal(textes.filter((e) => e.texte === '11h30 – 13h30').length, 1);
    if (mode !== 'eleve') assert.equal(textes.filter((e) => e.texte === 'Pause méridienne').length, 1);
    assert.ok(!textes.some((e) => /11h30 – 13h20|13h20 – 13h30/.test(e.texte)));
  }
});

test('pause personnalisée traversant plusieurs lignes : les créneaux gardent leurs positions', () => {
  const u = configuration();
  u.pauses = [{ debut: '12:00', fin: '13:40', libelle: 'Pause méridienne' }, { debut: '12:00', fin: '13:40', libelle: 'Pause méridienne' }];
  const lignes = lignesModele(u, []);
  assert.equal(lignes.filter((r) => r.libelle === 'Pause méridienne').length, 1);
  const scene = creerModele(u, { mode: 'coordo' }, [cr({ debut: '13:40', fin: '15:00' })]);
  assert.ok(scene.zones.some((z) => z.cr === 'cr' && z.h > 0));
  assert.ok(scene.elements.every((e) => Number.isFinite(e.x) && Number.isFinite(e.y)));
});

// Lecteur ZIP indépendant limité aux fichiers stockés : contrôle les entrées et
// les références réellement émises, y compris les titres avec caractères XML.
function lireZip(bytes) {
  const b = Buffer.from(bytes), fichiers = new Map(); let p = 0;
  while (b.readUInt32LE(p) === 0x04034B50) {
    const taille = b.readUInt32LE(p + 18), nomLen = b.readUInt16LE(p + 26), extraLen = b.readUInt16LE(p + 28);
    const nom = b.subarray(p + 30, p + 30 + nomLen).toString();
    const debut = p + 30 + nomLen + extraLen;
    fichiers.set(nom, b.subarray(debut, debut + taille)); p = debut + taille;
  }
  assert.equal(b.readUInt32LE(p), 0x02014B50, 'répertoire central présent');
  const fin = b.length - 22;
  assert.equal(b.readUInt32LE(fin), 0x06054B50);
  assert.equal(b.readUInt16LE(fin + 10), fichiers.size);
  assert.equal(b.readUInt32LE(fin + 16), p);
  return fichiers;
}

test('PPTX multipage : paquet ZIP, images, format du modèle et relations des diapositives', () => {
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aYZkAAAAASUVORK5CYII=', 'base64');
  const fichiers = lireZip(fichierPPTX([{ png, titre: 'Élève <test>' }, { png, titre: 'Coordo' }]));
  assert.deepEqual(fichiers.get('ppt/media/vue2.png'), png);
  assert.match(fichiers.get('ppt/presentation.xml').toString(), /cx="12192000" cy="6858000"/);
  assert.equal((fichiers.get('ppt/presentation.xml').toString().match(/<p:sldId /g) || []).length, 2);
  assert.match(fichiers.get('ppt/slides/slide1.xml').toString(), /Élève &lt;test&gt;/);
  assert.match(fichiers.get('ppt/slides/_rels/slide2.xml.rels').toString(), /Target="..\/media\/vue2.png"/);
  assert.match(fichiers.get('[Content_Types].xml').toString(), /presentationml.presentation.main\+xml/);
});

test('PDF multipage : références de pages et offsets binaires valides', () => {
  const page = { jpeg: new Uint8Array([255, 216, 255, 217]), largeur: 2560, hauteur: 1440 };
  const data = Buffer.from(fichierPDF([page, page]));
  assert.ok(data.subarray(0, 8).equals(Buffer.from('%PDF-1.4')));
  const s = data.toString('latin1');
  assert.match(s, /\/Count 2/);
  assert.equal((s.match(/\/MediaBox \[0 0 960 540\]/g) || []).length, 2);
  const offset = Number(s.match(/startxref\n(\d+)/)[1]);
  assert.equal(data.subarray(offset, offset + 4).toString(), 'xref');
  const entrees = s.slice(offset).split('\n').slice(3, 11);
  entrees.forEach((entree, i) => { const off = Number(entree.slice(0, 10)); assert.equal(data.subarray(off, off + `${i + 1} 0 obj`.length).toString(), `${i + 1} 0 obj`); });
});
