// Exports sans dépendance ni service distant. Le rendu est figé dans le PPTX
// pour conserver les polices, les pictogrammes et la géométrie de l'aperçu.
import { dessinerModele, xml } from './ulis-modele.js';

const encoder = new TextEncoder();
const octets = (s) => typeof s === 'string' ? encoder.encode(s) : s;
const joindre = (parties) => {
  const sortie = new Uint8Array(parties.reduce((n, p) => n + p.length, 0));
  let position = 0; for (const p of parties) { sortie.set(p, position); position += p.length; }
  return sortie;
};
const u16 = (n) => new Uint8Array([n & 255, (n >>> 8) & 255]);
const u32 = (n) => new Uint8Array([n & 255, (n >>> 8) & 255, (n >>> 16) & 255, (n >>> 24) & 255]);

function crc32(data) {
  let crc = 0xFFFFFFFF;
  for (const b of data) { crc ^= b; for (let i = 0; i < 8; i++) crc = (crc >>> 1) ^ (crc & 1 ? 0xEDB88320 : 0); }
  return (crc ^ 0xFFFFFFFF) >>> 0;
}

/** ZIP non compressé : les PNG embarqués sont déjà compressés. */
export function archiveZip(fichiers) {
  const locaux = [], centraux = []; let position = 0;
  for (const [nom, contenu] of Object.entries(fichiers)) {
    const nomBytes = octets(nom), data = octets(contenu), crc = crc32(data);
    const commun = joindre([u16(0x800), u16(0), u16(0), u16(33), u32(crc), u32(data.length), u32(data.length), u16(nomBytes.length)]);
    const local = joindre([u32(0x04034B50), u16(20), commun, u16(0), nomBytes, data]);
    centraux.push(joindre([u32(0x02014B50), u16(20), u16(20), commun, u16(0), u16(0), u16(0), u16(0), u32(0), u32(position), nomBytes]));
    locaux.push(local); position += local.length;
  }
  const central = joindre(centraux);
  return joindre([...locaux, central, u32(0x06054B50), u16(0), u16(0), u16(centraux.length), u16(centraux.length), u32(central.length), u32(position), u16(0)]);
}

const enTete = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const nsP = 'http://schemas.openxmlformats.org/presentationml/2006/main';
const nsA = 'http://schemas.openxmlformats.org/drawingml/2006/main';
const nsR = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const relations = (items) => `${enTete}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${items.map(([id, type, cible]) => `<Relationship Id="${id}" Type="${nsR}/${type}" Target="${xml(cible)}"/>`).join('')}</Relationships>`;
const groupeVide = '<p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>';

export function fichierPPTX(pages) {
  if (!pages.length) throw new Error('Aucune vue à exporter.');
  const fichiers = {};
  const types = [['/ppt/presentation.xml', 'presentation'], ['/ppt/slideMasters/slideMaster1.xml', 'slideMaster'], ['/ppt/slideLayouts/slideLayout1.xml', 'slideLayout']];
  fichiers['_rels/.rels'] = relations([['rId1', 'officeDocument', 'ppt/presentation.xml']]);
  fichiers['ppt/presentation.xml'] = `${enTete}<p:presentation xmlns:p="${nsP}" xmlns:a="${nsA}" xmlns:r="${nsR}"><p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst><p:sldIdLst>${pages.map((_, i) => `<p:sldId id="${256 + i}" r:id="rId${i + 2}"/>`).join('')}</p:sldIdLst><p:sldSz cx="12192000" cy="6858000" type="screen16x9"/><p:notesSz cx="6858000" cy="9144000"/></p:presentation>`;
  fichiers['ppt/_rels/presentation.xml.rels'] = relations([['rId1', 'slideMaster', 'slideMasters/slideMaster1.xml'], ...pages.map((_, i) => [`rId${i + 2}`, 'slide', `slides/slide${i + 1}.xml`])]);
  fichiers['ppt/slideMasters/slideMaster1.xml'] = `${enTete}<p:sldMaster xmlns:p="${nsP}" xmlns:a="${nsA}" xmlns:r="${nsR}"><p:cSld><p:spTree>${groupeVide}</p:spTree></p:cSld><p:clrMap accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" bg1="lt1" bg2="lt2" folHlink="folHlink" hlink="hlink" tx1="dk1" tx2="dk2"/><p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst><p:txStyles><p:titleStyle/><p:bodyStyle/><p:otherStyle/></p:txStyles></p:sldMaster>`;
  fichiers['ppt/slideMasters/_rels/slideMaster1.xml.rels'] = relations([['rId1', 'slideLayout', '../slideLayouts/slideLayout1.xml'], ['rId2', 'theme', '../theme/theme1.xml']]);
  fichiers['ppt/slideLayouts/slideLayout1.xml'] = `${enTete}<p:sldLayout xmlns:p="${nsP}" xmlns:a="${nsA}" type="blank" preserve="1"><p:cSld name="Vide"><p:spTree>${groupeVide}</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sldLayout>`;
  fichiers['ppt/slideLayouts/_rels/slideLayout1.xml.rels'] = relations([['rId1', 'slideMaster', '../slideMasters/slideMaster1.xml']]);
  // Thème minimal conforme ; le rendu ne dépend d'aucune police chez le destinataire.
  const couleurs = { dk1: '000000', lt1: 'FFFFFF', dk2: '0E2841', lt2: 'E8E8E8', accent1: '156082', accent2: 'E97132', accent3: '196B24', accent4: '0F9ED5', accent5: 'A02B93', accent6: '4EA72E', hlink: '467886', folHlink: '96607D' };
  fichiers['ppt/theme/theme1.xml'] = `${enTete}<a:theme xmlns:a="${nsA}" name="ULIS"><a:themeElements><a:clrScheme name="Office">${Object.entries(couleurs).map(([k, v]) => `<a:${k}><a:srgbClr val="${v}"/></a:${k}>`).join('')}</a:clrScheme><a:fontScheme name="Office"><a:majorFont><a:latin typeface="Arial"/><a:ea typeface=""/><a:cs typeface=""/></a:majorFont><a:minorFont><a:latin typeface="Arial"/><a:ea typeface=""/><a:cs typeface=""/></a:minorFont></a:fontScheme><a:fmtScheme name="Office"><a:fillStyleLst>${'<a:solidFill><a:schemeClr val="phClr"/></a:solidFill>'.repeat(3)}</a:fillStyleLst><a:lnStyleLst>${'<a:ln w="12700"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:prstDash val="solid"/></a:ln>'.repeat(3)}</a:lnStyleLst><a:effectStyleLst>${'<a:effectStyle><a:effectLst/></a:effectStyle>'.repeat(3)}</a:effectStyleLst><a:bgFillStyleLst>${'<a:solidFill><a:schemeClr val="phClr"/></a:solidFill>'.repeat(3)}</a:bgFillStyleLst></a:fmtScheme></a:themeElements></a:theme>`;
  pages.forEach(({ png, titre }, i) => {
    const n = i + 1;
    fichiers[`ppt/media/vue${n}.png`] = png;
    fichiers[`ppt/slides/slide${n}.xml`] = `${enTete}<p:sld xmlns:p="${nsP}" xmlns:a="${nsA}" xmlns:r="${nsR}"><p:cSld name="${xml(titre)}"><p:spTree>${groupeVide}<p:pic><p:nvPicPr><p:cNvPr id="2" name="Emploi du temps" descr="${xml(titre)}"/><p:cNvPicPr><a:picLocks noChangeAspect="1"/></p:cNvPicPr><p:nvPr/></p:nvPicPr><p:blipFill><a:blip r:embed="rId2"/><a:stretch><a:fillRect/></a:stretch></p:blipFill><p:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="12192000" cy="6858000"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr></p:pic></p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sld>`;
    fichiers[`ppt/slides/_rels/slide${n}.xml.rels`] = relations([['rId1', 'slideLayout', '../slideLayouts/slideLayout1.xml'], ['rId2', 'image', `../media/vue${n}.png`]]);
    types.push([`/ppt/slides/slide${n}.xml`, 'slide']);
  });
  fichiers['[Content_Types].xml'] = `${enTete}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Override PartName="/ppt/theme/theme1.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/>${types.map(([p, t]) => `<Override PartName="${p}" ContentType="application/vnd.openxmlformats-officedocument.presentationml.${t}${t === 'presentation' ? '.main' : ''}+xml"/>`).join('')}</Types>`;
  return archiveZip(fichiers);
}

/** PDF multipage 16:9 ; flux binaires et offsets calculés en octets, accents compris. */
export function fichierPDF(pages) {
  if (!pages.length) throw new Error('Aucune vue à exporter.');
  const objets = [];
  const ajouter = (s) => { objets.push(octets(s)); return objets.length; };
  const flux = (proprietes, contenu) => joindre([octets(`<< ${proprietes} /Length ${contenu.length} >>\nstream\n`), contenu, octets('\nendstream')]);
  ajouter('<< /Type /Catalog /Pages 2 0 R >>'); ajouter('');
  const enfants = [];
  for (const { jpeg, largeur, hauteur } of pages) {
    const img = ajouter(flux(`/Type /XObject /Subtype /Image /Width ${largeur} /Height ${hauteur} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode`, jpeg));
    const contenu = ajouter(flux('', octets('q\n960 0 0 540 0 0 cm\n/Im0 Do\nQ')));
    enfants.push(ajouter(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 960 540] /Resources << /XObject << /Im0 ${img} 0 R >> >> /Contents ${contenu} 0 R >>`));
  }
  objets[1] = octets(`<< /Type /Pages /Count ${enfants.length} /Kids [${enfants.map((id) => `${id} 0 R`).join(' ')}] >>`);
  const parties = [octets('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n')], offsets = [0]; let position = parties[0].length;
  objets.forEach((contenu, i) => {
    offsets.push(position); const bloc = joindre([octets(`${i + 1} 0 obj\n`), contenu, octets('\nendobj\n')]); parties.push(bloc); position += bloc.length;
  });
  parties.push(octets(`xref\n0 ${objets.length + 1}\n0000000000 65535 f \n${offsets.slice(1).map((off) => `${String(off).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size ${objets.length + 1} /Root 1 0 R >>\nstartxref\n${position}\n%%EOF\n`));
  return joindre(parties);
}

export function telecharger(data, type, nom) {
  const url = URL.createObjectURL(new Blob([data], { type }));
  const a = document.createElement('a'); a.href = url; a.download = nom; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

export async function exporterModeles(scenes, format, nom) {
  const pages = [];
  // Séquentiel pour borner la mémoire même avec une grande liste d'élèves.
  for (const scene of scenes) {
    const canvas = await dessinerModele(scene, 2);
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, format === 'pdf' ? 'image/jpeg' : 'image/png', .98));
    if (!blob) throw new Error('Le navigateur n’a pas pu générer l’image de la vue.');
    const data = new Uint8Array(await blob.arrayBuffer());
    pages.push({ titre: scene.titre, png: format === 'pptx' ? data : undefined, jpeg: format === 'pdf' ? data : undefined, largeur: canvas.width, hauteur: canvas.height });
  }
  if (format === 'pptx') telecharger(fichierPPTX(pages), 'application/vnd.openxmlformats-officedocument.presentationml.presentation', `${nom}.pptx`);
  else telecharger(fichierPDF(pages), 'application/pdf', `${nom}.pdf`);
}
