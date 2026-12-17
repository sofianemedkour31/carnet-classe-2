import { etat, maj, remplacer, reinitialiser, PERIODES_DEFAUT } from '../store.js';
import { periodes, semaines } from '../periodes.js';
import { esc, toast, telecharger, isoDate } from '../util.js';
import { icone } from '../icones.js';
import { sante } from '../api.js';
import { renduCloud, brancherCloud } from '../cloud-ui.js';

let dernierEtat = null;

export function rendu() {
  const r = etat.reglages;
  const s = dernierEtat;
  return `
  <div class="entete-page"><div><p class="surtitre">Réglages</p><h1>Ma classe et Albert</h1></div></div>
  <div class="reglages">
    <div id="reglages-cloud">${renduCloud()}</div>
    <section class="carte">
      <h2>Classe</h2>
      <label class="champ"><span>Nom de la classe</span><input data-r="classe" value="${esc(r.classe)}"></label>
      <div class="ligne-champs">
        <label class="champ"><span>Niveau par défaut</span><select data-r="niveau">${['CP', 'CE1', 'CE2'].map((n) => `<option ${n === r.niveau ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
        <label class="champ"><span>Année scolaire</span><input data-r="annee" value="${esc(r.annee)}"></label>
      </div>
      <p class="note">Le niveau peut aussi être changé séance par séance dans le cahier journal (classe à plusieurs niveaux, ULIS).</p>
    </section>

    <section class="carte">
      <h2>Périodes de l’année</h2>
      <p class="note">Elles découpent les programmations, numérotent les semaines des progressions et grisent les vacances dans le calendrier. Valeurs par défaut : zone B (académie de Lille), 2026-2027.</p>
      <div class="periodes">${periodes().map((p, i) => `<div class="ligne-periode"><strong>P${i + 1}</strong>
        <label><span class="sr">Début P${i + 1}</span><input type="date" data-periode="${i}" data-bord="debut" value="${p.debut}"></label><span>→</span>
        <label><span class="sr">Fin P${i + 1}</span><input type="date" data-periode="${i}" data-bord="fin" value="${p.fin}"></label></div>`).join('')}</div>
      <p class="note">${semaines().length} semaines de classe.</p>
      <button class="btn" data-periodes-defaut>Rétablir 2026-2027 zone B</button>
    </section>

    <section class="carte">
      <h2>Connexion à Albert</h2>
      <p class="note">La clé Albert est stockée sur le serveur (variable <code>ALBERT_API_KEY</code>), jamais dans le navigateur. Seuls le titre de la séance, les précisions, la discipline et le niveau sont envoyés : aucune donnée d’élève.</p>
      <label class="champ"><span>Code d’accès du relais</span><input data-r="codeAcces" type="password" value="${esc(r.codeAcces)}" placeholder="Seulement si APP_ACCESS_CODE est défini sur le serveur" autocomplete="off"></label>
      <button class="btn btn-primaire" data-tester>${icone('etincelle', 15)} Tester la connexion</button>
      <div class="etat-albert" aria-live="polite">${s ? (s.erreur
        ? `<p class="ko">✕ ${esc(s.erreur)}</p>`
        : `<ul>
            <li class="${s.relais ? 'ok' : 'ko'}">Relais joignable</li>
            <li class="${s.cle ? 'ok' : 'ko'}">Clé Albert ${s.cle ? 'configurée' : 'absente (mode mots-clés)'}</li>
            ${s.cle ? `<li class="${s.albert ? 'ok' : 'ko'}">API Albert ${s.albert ? 'joignable' : `injoignable${s.message ? ` : ${esc(s.message)}` : ''}`}</li>` : ''}
            ${s.albert ? `<li class="${s.chatDisponible ? 'ok' : 'ko'}">Modèle de chat : <code>${esc(s.modeleChat)}</code></li>
              <li class="${s.embeddingsDisponible ? 'ok' : 'ko'}">Modèle d’embeddings : <code>${esc(s.modeleEmbeddings)}</code></li>` : ''}
          </ul>`) : ''}</div>
    </section>

    <section class="carte">
      <h2>Sauvegarde</h2>
      <p class="note">Le carnet affiché est conservé sur cet appareil et synchronisé dans Drive lorsque votre compte est connecté. L’export permet aussi de garder une sauvegarde indépendante.</p>
      <div class="boutons">
        <button class="btn" data-exporter>Exporter (.json)</button>
        <label class="btn">Importer<input type="file" accept="application/json" data-importer hidden></label>
        <button class="btn btn-danger" data-reinit>Tout réinitialiser</button>
      </div>
    </section>
  </div>`;
}

export function brancher(racine, _p, rerendre) {
  brancherCloud(racine);
  racine.addEventListener('input', (e) => {
    const k = e.target.dataset.r;
    if (k) maj((s) => { s.reglages[k] = e.target.value; }, { rendu: k === 'niveau' });
  });
  racine.addEventListener('change', async (e) => {
    if (e.target.dataset.periode !== undefined) {
      const i = Number(e.target.dataset.periode);
      maj((s) => { s.reglages.periodes ??= PERIODES_DEFAUT.map((p) => ({ ...p })); s.reglages.periodes[i][e.target.dataset.bord] = e.target.value; });
      return;
    }
    if (!e.target.matches('[data-importer]')) return;
    const f = e.target.files[0];
    if (!f) return;
    try { remplacer(JSON.parse(await f.text())); toast('Sauvegarde importée', 'ok'); } catch (err) { toast(`Import impossible : ${err.message}`, 'erreur'); }
  });
  racine.addEventListener('click', async (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.hasAttribute('data-tester')) {
      b.disabled = true;
      try { dernierEtat = await sante(); } catch (err) { dernierEtat = { erreur: err.message.includes('fetch') ? 'Relais injoignable (lance « npm run dev » ou déploie sur Vercel).' : err.message }; }
      rerendre();
    }
    if (b.hasAttribute('data-periodes-defaut')) maj((s) => { s.reglages.periodes = PERIODES_DEFAUT.map((p) => ({ ...p })); });
    if (b.hasAttribute('data-exporter')) telecharger(`carnet-classe-${isoDate()}.json`, JSON.stringify(etat, null, 1));
    if (b.hasAttribute('data-reinit') && confirm('Réinitialiser le carnet affiché ? Si Google est connecté, ce nouveau carnet sera aussi synchronisé dans Drive. Exportez une sauvegarde avant de continuer.')) { reinitialiser(); toast('Données réinitialisées'); }
  });
}
