# Carnet de classe

Tableau de bord enseignant (tableau de bord, emploi du temps, cahier journal) dont le cahier journal sait **retrouver dans les programmes officiels la compétence travaillée par une séance**, à partir de son seul titre, grâce à l'API Albert (DINUM).

> « Problème : on cherche ce qu'il reste » (CE2, mathématiques)
> → **Résoudre des problèmes additifs en une étape de types parties-tout et comparaison.** `MA-CE2-RP-01`
> *Recherche d'une partie, tout connu : structure parties-tout.*

Aucune dépendance, aucun build : des modules JavaScript natifs côté navigateur et des fonctions Node côté serveur.

## Sauvegarde cloud et compte Google

**Réglages → Mon carnet dans Google Drive** permet de connecter le même compte Google sur tous ses appareils. Le carnet complet, images comprises, est sauvegardé dans un dossier privé **Carnet de classe**. Le navigateur conserve un cache pour les coupures réseau. Les versions concurrentes sont conservées et demandent un choix explicite.

**[Ouvrir l'application en ligne](https://carnet-classe-2.vercel.app)**. La connexion Google est configurée pour le compte propriétaire, dans l'audience de test du projet Google Cloud existant. La première connexion et le consentement Google sont à effectuer dans le navigateur de l'utilisateur.

La connexion nécessite d'activer Google Drive API et de créer un client OAuth Google Cloud. Voir le **[guide de configuration et de migration Google Drive](docs/google-drive.md)** et les variables de **[.env.example](.env.example)**. Les identifiants Google sont configurés sur le serveur, jamais dans le code public.

## Modules

| Module | Ce qu'il fait |
|---|---|
| **Tableau de bord** | La journée, le volume horaire par discipline, l'avancement des programmations et des fiches, le planner de la semaine, les mémos. |
| **Cahier journal** | Deux cahiers : *Ma classe* (construit à partir de la semaine de classe) et *Dispositif ULIS* (construit à partir des créneaux du coordonnateur dans l'EDT ULIS). Pour chaque séance : titre → **compétences du programme suggérées par Albert**, objectif, déroulement, bilan. Les créneaux **CR** ont en plus un volet **co-intervention CUA** mis en forme par Albert et transmissible à l'enseignant·e (voir plus bas). Impression A4. |
| **Emploi du temps** | *Semaine de classe* : semaine type, jours de classe, niveau(x) affiché(s) par jour, niveau visé par créneau, grille de 10 min. *Dispositif ULIS* : emploi du temps **par période** du dispositif, avec RU, CR et présence AESH, **créneaux impossibles** (EPS des classes de référence, absences des élèves à temps partiel), vues Ensemble / Coordonnateur / AESH / Élève / Classe (voir plus bas). |
| **Programmations** | Au choix *progressions* (par semaine, 36 semaines) ou *programmations* (par période). Lignes = sous-domaines du programme ; cellules = objectifs. **Couleur = couverture réelle d'après le cahier journal** : travaillé, prévu maintenant, en retard, à venir. Les séquences rattachées s'affichent au-dessus de leur période. |
| **Fiches de prep** | Séquences → séances. Niveaux, éléments du programme (Discipline → Domaine → Sous-domaine → Objectif) avec **Suggestions IA**, objectif, matériel, phases avec durée et texte mis en forme, **encadrés** (Professeur·e, Différenciation, Prolongement, Point de vigilance), bouton ✨ pour qu'**Albert propose ou améliore une phase**. Aperçu PDF, envoi au cahier journal, rattachement à une programmation. |
| **Planner** | **Vue 108h** : APC 36 h, concertations 48 h (réunions parents comprises), animations pédagogiques 18 h, conseils d'école 6 h ; complété / planifié / dû, impression du relevé. **Vue calendrier** mensuelle avec les vacances grisées. |
| **Élèves** | Une seule liste pour la classe et le dispositif ULIS (un élève peut être dans les deux). Fiche : situation, classe de référence, temps partiel, plan (PPRE, PAP, PAI, PPS), aide humaine, points d'appui / obstacles / besoins, adaptations, observations datées. |
| **Carnets / Livrets** | Objectifs du projet individuel par domaine (libre), positionnés à chaque période sur 5 niveaux, réinvestissement en classe, bilan de période avec **brouillon rédigé par Albert à partir de données anonymisées**, livret imprimable avec signatures. |

---

## Démarrer en local

```bash
cp .env.example .env.local      # puis colle ta clé Albert dans ALBERT_API_KEY
npm run dev                     # → http://localhost:5173
   npm test                        # relais, données, exports, Google OAuth et synchronisation Drive simulés
```

Node 20 ou plus. Sans clé, tout fonctionne quand même : les suggestions se font par mots-clés (badge « Mots-clés »).

## Mettre en ligne sur Vercel

1. Pousse le dossier sur GitHub, puis « Add New Project » sur Vercel (aucun framework, aucune commande de build : `vercel.json` s'en charge).
2. *Settings → Environment Variables* :
   - `ALBERT_API_KEY` : ta clé (elle reste sur le serveur, jamais dans le code du navigateur) ;
   - `APP_ACCESS_CODE` : **recommandé** dès que l'app est en ligne, sinon n'importe qui ayant l'adresse consomme ton quota Albert. Le code se saisit une fois dans *Réglages → Code d'accès*.
3. Redéploie, puis *Réglages → Tester la connexion* : chaque ligne doit être verte.

Clé Albert : voir la page *Clefs API* de la documentation (<https://guides.ia.numerique.gouv.fr/albert-api/compte-and-usage/api-keys>).

---

## Comment la suggestion fonctionne

Albert **ne cherche pas librement** dans les programmes : un modèle de langage interrogé de mémoire reformule, mélange les programmes de 2018 et ceux de 2024, ou invente des intitulés. Ici, il **choisit** dans un référentiel fermé.

```
Titre de la séance + discipline + niveau
        │
        ▼
1. Filtre du référentiel ............ niveau + discipline du créneau
   (élargi aux deux disciplines si le titre relève nettement de l'autre :
    « tables de multiplication » saisi sur un créneau de français)
        │
        ▼
2. Pré-sélection hybride ............ 45 % mots-clés (BM25) + 55 % similarité sémantique
                                       (embeddings Albert, modèle bge-m3)  → 14 candidats
        │
        ▼
3. Choix par le modèle de chat ....... 1 à 3 identifiants PARMI les candidats,
                                       + justification + objectif de séance + précision
        │
        ▼
4. Contrôle ......................... tout identifiant absent des candidats est écarté
                                       (et signalé) → aucune compétence inventée
        │
        ▼
5. Panneau « Suggestions » .......... l'enseignant coche / décoche, puis Appliquer
```

Si Albert est indisponible (quota, réseau, clé absente), le relais renvoie le classement par mots-clés, et si le relais lui-même est injoignable, le navigateur le calcule seul. L'enseignant a toujours une proposition.

**Données envoyées à Albert** : titre de la séance, précisions éventuelles, discipline, niveau. Jamais de nom d'élève. Albert API est une offre sans rétention des données d'inférence.

### Quotas

Une suggestion = 1 appel de chat + 1 à 2 appels d'embeddings (le référentiel est mis en cache tant que l'instance reste chaude). Au palier « Expérimentation », `openweight-medium` est limité à 50 requêtes/minute et 1 000/jour. « Suggérer pour la journée » enchaîne les séances une par une pour rester sous ces limites.

### Modèles

Par défaut, les **alias** Albert : `openweight-medium` (chat) et `openweight-embeddings` (bge-m3). Les alias suivent les migrations annoncées par la DINUM (ex. remplacement de Mistral Small par Gemma 4 prévu le 1er décembre 2026), donc rien à changer le jour J. Pour forcer un autre modèle : `ALBERT_CHAT_MODEL`. Avec `openweight-large` (gpt-oss-120b, modèle de raisonnement), garde `max_tokens` large : c'est déjà le cas (1 500).

---

## Le référentiel

`public/data/referentiel.json` : **410 objectifs d'apprentissage**, français et mathématiques, CP-CE1-CE2, repris de la colonne « Objectifs d'apprentissage » des programmes du **BO n°41 du 31 octobre 2024** (annexes 3 et 4, en vigueur depuis la rentrée 2025).

Identifiant stable : `MATIÈRE-NIVEAU-SOUSDOMAINE-n°`, par exemple `MA-CE2-RP-01` (maths, CE2, résolution de problèmes, 1er objectif) ou `FR-CE1-OG-02` (français, CE1, orthographe grammaticale). Ces identifiants sont ce qui est stocké dans le cahier journal : ils serviront plus tard aux programmations et au suivi de couverture du programme.

Chaque objectif peut porter des **indices** (formulations d'enseignants ou d'élèves : « il reste », « combien de plus », « partage équitable »…). Ils aident le classement, ne sont jamais affichés et ne quittent pas le serveur.

⚠️ **À vérifier** : pour *Espace et géométrie*, *Organisation et gestion de données* et la fin de *Grandeurs et mesures* en CE2 (contenances, monnaie, durées), les intitulés viennent d'une synthèse du programme et non du PDF officiel. Ils sont marqués `aVerifier: true` et signalés « à vérifier » dans l'interface. Tout le reste est repris du texte du BO.

### Modifier ou étendre

Les sources sont dans `scripts/source-maths.mjs` et `scripts/source-francais.mjs`. Après modification :

```bash
npm run referentiel   # régénère le JSON
npm test              # vérifie que les titres de référence trouvent toujours la bonne compétence
```

Pour ajouter une discipline (Questionner le monde, EMC…), crée `scripts/source-<discipline>.mjs` sur le même modèle, ajoute-la dans `build-referentiel.mjs`, puis étends la correspondance des noms de disciplines dans `public/js/matcher.js` (`MATIERES`).

---

## Arborescence

```
api/                      Fonctions Vercel
  suggest.js              POST /api/suggest  { titre, details?, matiere?, niveau? }
  rediger.js              POST /api/rediger  { titreSeance, niveau, matiere, objectifs[], phase{titre,duree,texte}, consigne? }
  mise-en-forme.js        POST /api/mise-en-forme  { genre: 'cointervention' | 'bilan', donnees (anonymisées) }
  sante.js                GET  /api/sante    état de la clé et des modèles
server/
  albert.js               client Albert (chat JSON, embeddings, modèles)
  suggest.js              pipeline de suggestion (filtre → hybride → choix contraint → contrôle)
  rediger.js              rédaction d'une phase (JSON structuré, nettoyé ; jamais de HTML du modèle)
  mise-en-forme.js        textes institutionnels : co-intervention, bilan de période
  http.js                 code d'accès, lecture du corps
  dev.js                  serveur local sans dépendance (sert public/ + /api)
public/
  index.html, css/app.css
  data/referentiel.json   référentiel généré
  js/matcher.js           classement BM25 isomorphe (serveur + navigateur)
  js/store.js             état + sauvegarde localStorage
  js/periodes.js          périodes et semaines (zone B 2026-2027 par défaut, réglables)
  js/richtext.js          texte des phases : liste blanche HTML, encadrés
  js/ulis.js              moteur ULIS (contrôles, disponibilités, élèves et classes disponibles, totaux), sans interface
  js/eleves.js            élèves, carnets, anonymisation avant Albert, sans interface
  js/vues/                tableau, journal, cointervention, edt, ulis, eleves, carnets, fiches, programmations, planner, reglages, assistant, recherche
scripts/                  sources du référentiel + génération
tests/                    relais (Albert simulé) + jeu de titres de référence
```

## Rédaction des phases par Albert

Le bouton ✨ d'une phase envoie : titre de la séance, niveau, discipline, objectifs du programme cochés, titres des autres phases, titre et durée de la phase, texte déjà écrit et une demande facultative (« ajoute une aide pour un élève dys »). Le prompt impose les principes de l'enseignement explicite et le respect de la démarche déjà écrite par l'enseignant. Albert renvoie un JSON (`texte` + `encadres`) ; le relais retire toute balise, ne garde que les quatre types d'encadrés connus, et c'est le navigateur qui fabrique le HTML à partir de texte échappé. La proposition s'affiche à côté : *Utiliser / Remplacer*, *Ajouter à la suite* ou *Ignorer*.

## Emploi du temps du dispositif ULIS

*Emploi du temps → Dispositif ULIS*. Un emploi du temps par période (P1 à P5), réglé une fois dans **Paramètres** :

- **Dispositif** : site, horaires de la journée, jours, pauses, temps de trajet entre sites ;
- **Intervenants** : coordonnateur·rice et AESH, avec leur quotité hebdomadaire ;
- **Classes de référence** : niveau, site, enseignant·e et **créneaux d'EPS / piscine** (valables toute l'année ou seulement certaines périodes) ;
- **Élèves** : classe de référence, et pour un élève **à temps partiel**, ses plages de présence.

### Trois types de prise en charge

Couleurs du modèle fourni :

| Code | Sens retenu | Couleur |
|---|---|---|
| **RU** | Regroupement dans le dispositif, avec le coordonnateur et/ou l'AESH | bleu |
| **CR** | Inclusion en classe de référence | vert |
| **CR + coordo** | Co-intervention du coordonnateur en classe de référence | orange |
| **AESH** | Présence de l'AESH auprès d'un ou plusieurs élèves | jaune |
| **SANTÉ** | Prise en charge extérieure par un professionnel de santé | blanc |

### Règles de contrôle

**Impossible** (⛔, bloquant) :
- un élève en RU pendant l'EPS de sa classe de référence ;
- un élève placé à l'école alors qu'il est absent (temps partiel) ; un soin extérieur peut être renseigné hors de ses présences scolaires ;
- un élève en RU et en CR en même temps (la présence AESH, elle, peut se superposer) ;
- un intervenant à deux endroits en même temps.

**À vérifier** (⚠️) : élève en CR dans une classe qui n'est pas la sienne, créneau hors journée ou sur une pause, changement de site sans le temps de trajet.

Dans la fenêtre d'un créneau :
- **RU** : la liste des élèves **disponibles sur la plage choisie** (puis ceux qui ne le sont pas, avec la raison : EPS, absence, déjà en RU/CR) ; on coche, ou « tout cocher » ;
- **CR** : la liste des **classes de référence** sur la plage (disponible, en EPS, co-intervention déjà prévue) avec leurs élèves du dispositif ; un clic sur la classe la choisit et coche ses élèves présents ;
- les **disponibilités communes** de la semaine : un clic sur une zone verte place le créneau.

### Vues et impression

Dans **Paramètres ULIS → Classes de référence et créneaux de sport**, chaque classe possède son propre sélecteur **P1 à P5**. Les lignes affichées sont les créneaux d'EPS ou de piscine de cette période uniquement. Ajouter, modifier ou supprimer un créneau laisse les autres périodes intactes. Par exemple, un lundi 9h–10h en P1 peut coexister avec un jeudi 14h–15h en P2. Le nombre de créneaux est indiqué à côté de chaque période.

Les créneaux des anciennes sauvegardes sont repris pour leurs périodes d'origine ; un ancien créneau annuel reste présent en P1 à P5. À la première modification dans une période, ses anciens horaires sont conservés pour les autres périodes. Ces réglages font partie du carnet synchronisé dans Drive et sont utilisés pour les disponibilités, les contrôles de conflits et les calendriers élèves.

Les **présences des élèves** utilisent le même principe, depuis **Paramètres ULIS → Élèves du dispositif** ou depuis la **fiche Élève**. Pour chaque élève, sélectionner P1 à P5, puis choisir temps complet ou temps partiel et régler les plages de présence de cette seule période. Modifier ou supprimer une plage préserve les autres périodes. Un temps partiel sans aucune plage signifie que l'élève est absent sur cette période ; un temps complet suit les journées du dispositif.

Le bouton **Dupliquer les présences de P…** ouvre le choix d'une ou plusieurs périodes de destination. La copie reprend les horaires et le choix temps complet / temps partiel ; elle remplace les présences des seules destinations cochées. Chaque copie est ensuite indépendante. Les horaires annuels et les anciennes affectations par période sont conservés, sans migration destructive. Ces réglages, partagés entre les deux écrans, sont inclus dans la sauvegarde Drive.

*Ensemble* (tout le dispositif, créneaux simultanés côte à côte), *Coordonnateur*, *AESH* (une par AESH), *Élève*, *Classe*. *Copier la période* duplique un emploi du temps vers d'autres périodes.

L'affichage **Modèle PowerPoint**, proposé par défaut, reprend le format 16:9, la grille à bordures noires, les proportions des lignes et les lignes communes (accueils, récréations, repas) du fichier « Emploi du temps ULIS 2026-2027 — Période 2 ». Cliquer sur une case ouvre son créneau. **Grille de travail** retrouve l'affichage horaire et ses contraintes. Les horaires existants sont conservés : le bouton **Appliquer les horaires du PowerPoint**, dans les paramètres ULIS, reprend la journée 8h20–16h30 et les pauses du modèle. Les horaires atypiques et les créneaux simultanés restent représentés.

Le code couleur par défaut est commun à l'aperçu et aux exports : **vert** pour la classe de référence, **orange** pour la co-intervention avec le coordonnateur (CR avec coordo coché), **jaune** pour la présence AESH, **bleu** pour le regroupement ULIS (nuance du modèle lorsque l'AESH est aussi présente). Les palettes ci-dessous permettent de personnaliser ces couleurs séparément pour le coordonnateur et les élèves.

**Télécharger PDF** et **Télécharger PPTX** exportent soit la vue sélectionnée, soit un dossier avec une page/diapositive pour l'ensemble, le coordonnateur, chaque AESH et chaque élève, dans la période active. Les deux formats utilisent la même composition. Le PPTX embarque une image haute résolution par diapositive : son rendu est conservé même sans les polices du modèle, et ses textes se modifient dans l'application avant réexport. Les polices Audrey et Avenir Light sont utilisées si elles sont installées, sinon Arial les remplace. **Imprimer la vue** reprend aussi ce modèle épuré, même depuis la grille de travail.

Le **calendrier élève conserve les jours et les horaires**, y compris les horaires du repas, dans l'aperçu, l'impression et les exports PDF/PPTX. **Seuls les contenus des cases sont sans texte**, avec les couleurs, pictogrammes et photos : pas d'intitulés de séances, de noms d'élèves ni de légende textuelle. Les temps ordinaires en classe sont automatiquement verts par défaut, avec le pictogramme classe et la photo de l'enseignant si elle est renseignée. Les absences et les pauses ne sont pas complétées en classe. Les créneaux EPS/piscine de la bonne classe et de la période active reprennent automatiquement les pictogrammes sport/piscine. Les soins extérieurs utilisent le type **Prise en charge extérieure · santé**, avec fond blanc par défaut et pictogramme santé. L'AESH superposée à une activité est représentée dans la même case avec les images correspondantes.

Dans **Paramètres ULIS → Couleurs des emplois du temps**, deux palettes indépendantes permettent de régler les couleurs du **Coordonnateur** et des **Élèves** : classe, co-intervention, AESH, regroupement ULIS, regroupement avec AESH et santé extérieure ; la palette élèves comprend aussi les absences. Le choix se fait au sélecteur ou par code hexadécimal. Il est sauvegardé automatiquement, commun aux périodes et repris dans l'aperçu, l'impression, la grille de travail et les exports de la vue correspondante. Chaque palette possède son bouton pour rétablir les couleurs du modèle sans modifier l'autre. Les anciennes sauvegardes gardent les couleurs du PowerPoint ; les réglages sont inclus dans la sauvegarde JSON. Les vues Ensemble, Classe et AESH conservent les couleurs du modèle.

Les vues exportables ne listent aucun élève. La vue **Coordonnateur** affiche seulement la modalité d'intervention, la classe cible et le nom de son enseignant ; la vue **AESH** affiche seulement la classe et son enseignant. Les objets détaillés des séances restent dans la grille de travail.

Dans la fenêtre d'un créneau, les **pictogrammes du fichier fourni**, dont sport, piscine, santé et photo du coordonnateur, sont disponibles en sélection multiple. On peut les associer, les retirer ou ajouter une image PNG/JPEG/WebP (5 Mo maximum, réduite en PNG à 320 pixels pour le stockage). La photo du coordonnateur est ajoutée automatiquement lorsqu'il intervient, en RU ou co-intervention. Les images du créneau sont communes à ses élèves et restent dans les copies de période.

Dans **Paramètres ULIS**, les réglages **Photo du coordonnateur**, **Photo de l'AESH** (une par AESH) et **Photo de l'enseignant** (dans chaque classe de référence) permettent de personnaliser les adultes. Ces photos apparaissent automatiquement dans les calendriers élèves concernés. On peut retirer une photo et rétablir celle du modèle pour le coordonnateur. Les photos et pictogrammes sont locaux et inclus dans la sauvegarde JSON.

Les prénoms des élèves sont stockés dans le navigateur et, si Google est connecté, dans le Drive privé du compte : rien de ce module n'est envoyé à Albert. Les élèves de l'EDT ULIS sont ceux de l'onglet Élèves (cochés « dispositif ULIS »).

Dans les vues **Modèle PowerPoint → Coordonnateur** et **Ensemble**, les modalités utilisent les sigles **RU**, **CR**, **CR + coordo**, **AESH** et **SANTÉ**, dans les cases et la légende. La vue Ensemble indique aussi les intervenants réellement affectés : **Coordo : nom** et **AESH : nom**, y compris lorsque plusieurs AESH partagent un RU avec le coordonnateur. Une pause personnalisée qui traverse les repères de l'ancienne trame est affichée sur une seule ligne continue, avec ses horaires, également dans les vues AESH et élève.

**Paramètres ULIS → Bibliothèque de pictogrammes** permet d'ajouter une image PNG/JPEG/WebP, de renommer un pictogramme, de remplacer son image ou de le supprimer. La bibliothèque est commune aux périodes et incluse dans la sauvegarde Drive. Modifier une image met à jour les créneaux qui utilisent son identifiant ; supprimer un pictogramme retire ses affectations dans toutes les périodes. Les pictogrammes du modèle retirés peuvent être rétablis individuellement. Les photos automatiques des adultes restent réglées dans la section Intervenants.

Dans un créneau, sélectionner les pictogrammes souhaités puis **Enregistrer**. Les images choisies explicitement sont visibles aussi dans les vues adultes du modèle PowerPoint et dans les exports PDF/PPTX ; le calendrier élève conserve ses images et photos automatiques. Une image importée directement dans un créneau reste propre à ce créneau ; passer par la bibliothèque pour la réutiliser ailleurs.

## Cahier journal du coordonnateur et co-intervention (CUA)

*Cahier journal → Dispositif ULIS* reprend, pour chaque date, les créneaux de la période où le coordonnateur intervient. Un créneau RU se remplit comme une séance (discipline au choix, compétences suggérées par Albert). Un créneau **CR** a en plus un volet *Co-intervention · accessibilité* :

- domaine travaillé (liste issue du référentiel, saisie libre) et modalité de co-intervention ;
- obstacles anticipés au regard de l'objectif visé ;
- leviers CUA en trois colonnes (représentation, action et expression, engagement), à cocher ou à compléter ; les adaptations déjà notées dans les fiches des élèves sont rappelées ;
- outils et supports proposés en amont, réflexions à partager ;
- **Mettre en forme** : Albert rédige un texte institutionnel à partir de ces rubriques (sans rien inventer) ; *Utiliser* le reprend dans le cahier journal ;
- **Copier**, **Envoyer par mail** (messagerie de l'ordinateur) ou **Fiche** imprimable pour l'enseignant·e ;
- *Reprendre celle du …* recopie la co-intervention préparée la semaine précédente sur le même créneau.

## Ce qui part vers Albert, et ce qui reste ici

| Fonction | Envoyé | Jamais envoyé |
|---|---|---|
| Suggestion de compétences, rédaction de phase | titre, précisions, discipline, niveau, texte de la phase | élèves |
| Co-intervention | rubriques du volet CR, compétences, niveau de la classe, nombre d'élèves | prénoms (remplacés par « un élève »), nom de la classe, enseignant·e |
| Bilan de période | objectifs, niveaux de la période et de la précédente, observations et notes de la période | prénoms et noms de **tous** les élèves (l'élève devient « [PRÉNOM] », remis par le navigateur), profil, partenaires, plan, aide humaine |

Dans le carnet, *Ce qui sera envoyé* montre exactement les données transmises avant de cliquer.

## Données

Sans connexion Google, tout est enregistré dans le navigateur (localStorage). Avec Google connecté, le carnet est aussi synchronisé dans un dossier privé Drive et récupéré depuis les autres appareils utilisant le même compte. *Réglages → Exporter* produit toujours une sauvegarde `.json` indépendante ; *Importer* restaure un fichier existant. Une sauvegarde de la première version est convertie automatiquement (les événements de l'ancien planner deviennent des « Autres événements » hors 108 h). Pour changer d'adresse d'application, exporter depuis l'ancienne adresse puis importer dans la nouvelle : un domaine ne peut pas lire le stockage local d'un autre domaine.

Les dates de périodes (zone B 2026-2027 par défaut) se règlent dans *Réglages → Périodes de l'année*.

## Prochaines étapes possibles

- Carnet : rattacher un objectif du projet individuel à un objectif du programme (mêmes identifiants que le cahier journal).
- Programmations : proposition de répartition par Albert à partir des repères de période du programme (« au plus tard en période 2 »).
- Référentiel étendu : Questionner le monde, EMC, programmes du cycle 3 (BO n°16 du 17 avril 2025).
- Export du cahier journal en PDF/Word en plus de l'impression.
