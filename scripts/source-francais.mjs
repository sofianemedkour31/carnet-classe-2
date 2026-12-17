// Programme de français du cycle 2 — BO n°41 du 31 octobre 2024 (annexe 3), en vigueur depuis la rentrée 2025.
// Colonne « Objectifs d'apprentissage » reprise telle quelle ; le repère temporel du programme
// (« En fin de période 1 », « En fin d'année »…) est conservé dans le champ `repere`.
// Format d'un objectif : chaîne | [texte, indices] | [texte, indices, repere]

const LE = 'Lecture';
const EC = 'Écriture';
const OR = 'Oral';
const VO = 'Vocabulaire';
const GO = 'Grammaire et orthographe';

export default [
  // ───────────── CP ─────────────
  { niveau: 'CP', domaine: LE, code: 'IM', sousDomaine: 'Identifier les mots de manière de plus en plus aisée', items: [
    ['Décoder et encoder 12 à 15 correspondances graphophonémiques (CGP) régulières, fréquentes et aisément prononçables.', 'son graphème phonème étude du code lettres syllabes décodage', 'En fin de période 1'],
    ['Déchiffrer des syllabes, des mots puis des phrases en fonction de la progression de l\'apprentissage des CGP.', 'déchiffrage combinatoire syllabes lecture de mots', 'En fin de période 1'],
    ['Décoder et encoder de 25 à 30 CGP.', 'son graphème étude du code', 'En milieu d\'année'],
    ['Avoir pris conscience de la présence de lettres finales muettes et s\'appuyer sur le sens des mots pour les déchiffrer correctement.', 'lettres muettes', 'En milieu d\'année'],
    ['Mémoriser les mots fréquents et réguliers.', 'mots outils mots fréquents', 'En milieu d\'année'],
    ['Déchiffrer entre 15 et 30 mots par minute.', 'fluence', 'En milieu d\'année'],
    ['Décoder 30 mots par minute au minimum fin CP, sans préparation, 50 après préparation.', 'fluence vitesse de lecture', 'En fin d\'année'],
  ]},
  { niveau: 'CP', domaine: LE, code: 'LV', sousDomaine: 'Lire à voix haute', items: [
    ['Oraliser les syllabes déchiffrées et encodées, puis les mots.', 'lecture à voix haute', 'Dès le début de l\'année'],
    ['Oraliser régulièrement les mots et phrases déchiffrés et encodés.', '', 'En cours d\'année'],
    ['S\'entrainer à lire des textes déchiffrables de manière à automatiser sa lecture.', 'textes déchiffrables fluence', 'En cours d\'année'],
    ['Lire après préparation un texte adapté à son niveau de lecture avec une vitesse de 30 mots par minute au minimum sans préparation, 50 après préparation.', 'fluence', 'En fin d\'année'],
    ['Identifier les marques de ponctuation et les prendre en compte sur un texte préparé.', 'ponctuation lecture', 'En fin d\'année'],
    ['Amorcer une lecture expressive.', 'lecture expressive', 'En fin d\'année'],
  ]},
  { niveau: 'CP', domaine: LE, code: 'CT', sousDomaine: 'Comprendre un texte', items: [
    ['Dégager le sens global d\'un texte entendu ou lu de façon autonome.', 'compréhension de texte histoire lecture compréhension'],
    ['Identifier les mots inconnus dans un texte et chercher à leur donner un sens.', 'mots inconnus vocabulaire du texte'],
    ['Se repérer dans la chaine anaphorique (qui relie un nom à sa ou ses reprise(s) pronominale(s) ou à d\'autres noms de sens équivalent).', 'substituts reprises pronoms qui est-ce personnages'],
    ['Comprendre ce qui est implicite (inférences simples).', 'inférences implicite lire entre les lignes'],
    ['Justifier ses réponses par un retour au texte.', 'justifier retour au texte questionnaire'],
    ['Lire et comprendre en autonomie un texte narratif, informatif ou prescriptif d\'une dizaine de lignes.', 'texte documentaire recette consigne récit'],
  ]},
  { niveau: 'CP', domaine: LE, code: 'DL', sousDomaine: 'Devenir lecteur', items: [
    ['Lire 5 à 10 œuvres complètes et variées issues du patrimoine et de la littérature de jeunesse (albums, romans, contes, fables, poèmes, pièces de théâtre et documentaires).', 'littérature album conte lecture suivie œuvre'],
    ['Repérer et reconnaitre des types de personnages.', 'personnages loup sorcière'],
    'Aller vers les livres et être capable d\'en choisir à titre personnel.',
    ['Relier ses lectures à son expérience personnelle, être en mesure d\'établir des liens entre ses différentes lectures (mise en réseau).', 'réseau littéraire'],
    ['Fréquenter régulièrement des lieux de lecture et se familiariser avec eux, rencontrer des acteurs du livre.', 'bibliothèque BCD médiathèque'],
  ]},
  { niveau: 'CP', domaine: EC, code: 'CU', sousDomaine: 'Apprendre à écrire en écriture cursive', items: [
    ['Apprendre à écrire en écriture cursive tous les graphèmes étudiés selon la progression en décodage.', 'graphisme écriture lettres cursives geste'],
    'Apprendre à les enchainer, avec fluidité, avec d\'autres lettres dans des syllabes, mots, phrases.',
  ]},
  { niveau: 'CP', domaine: EC, code: 'DI', sousDomaine: 'Encoder puis écrire sous dictée', items: [
    ['Encoder des syllabes simples puis des mots selon la progression des CGP.', 'encodage dictée de syllabes', 'Dès le début de l\'année'],
    ['Écrire des mots dictés avec des lettres muettes apprises (mettre en relation des morphogrammes lexicaux et grammaticaux).', 'dictée lettres muettes', 'Dès la fin de la 2e période'],
    ['Écrire sous la dictée des mots et des phrases.', 'dictée', 'En fin d\'année'],
  ]},
  { niveau: 'CP', domaine: EC, code: 'CO', sousDomaine: 'Copier et acquérir des stratégies de copie', items: [
    ['Copier des syllabes simples puis des mots avec lettres muettes.', 'copie', 'Dès le début de l\'année'],
    ['Copier une phrase en lien avec les 12/15 correspondances graphophonémiques étudiées.', 'copie', 'Dès la fin de la période 1'],
    ['Commencer à verbaliser et à utiliser des stratégies de copie pour dépasser la copie lettre à lettre : prise d\'indices, mémorisation de mots ou groupes de mots.', 'stratégies de copie', 'Dès la fin de la période 1'],
    ['Commencer à savoir se relire après copie.', 'relecture', 'Dès la fin de la période 1'],
    ['Copier trois ou quatre phrases sans erreur et de façon lisible.', 'copie', 'En fin d\'année'],
  ]},
  { niveau: 'CP', domaine: EC, code: 'PE', sousDomaine: 'Produire des écrits', items: [
    ['Écrire des graphèmes, des syllabes, des mots puis quelques phrases avec l\'aide du professeur à partir des mots connus et déchiffrés. Les activités de dictées à l\'adulte sont poursuivies.', 'production d\'écrit dictée à l\'adulte', 'Dès le début de l\'année'],
    ['Produire des écrits courts porteurs de sens, d\'une à cinq lignes, en articulation avec l\'apprentissage de la lecture.', 'production d\'écrit rédaction phrases', 'Dès la 2e période'],
    ['S\'appuyer sur les textes de lecture pour les transformer sur quelques points seulement (écrire à la façon de, ajouter un épisode, etc.).', 'écrire à la manière de écrire la suite ajouter un épisode conte', 'Dès la 2e période'],
    ['Commencer à acquérir une méthodologie de production écrite : planification, mise en mots avec vigilance orthographique, relectures et révisions.', 'brouillon révision', 'En fin d\'année'],
    ['Repérer les dysfonctionnements de son texte par la relecture à voix haute du professeur ou grâce à des outils d\'aide construits à cet effet.', 'réécriture', 'En fin d\'année'],
  ]},
  { niveau: 'CP', domaine: OR, code: 'OE', sousDomaine: 'Écouter pour comprendre', items: [
    ['Comprendre un message entendu de quelques minutes et mémoriser quelques informations importantes.', 'écoute compréhension orale lecture offerte'],
  ]},
  { niveau: 'CP', domaine: OR, code: 'OD', sousDomaine: 'Dire pour être compris', items: [
    ['Mener une brève production orale pour rapporter, raconter, décrire ou expliquer, en utilisant quelques organisateurs du discours et en mobilisant le lexique appris.', 'raconter décrire expliquer oral'],
    'S\'écouter pour progresser et proposer des reformulations.',
    ['Oraliser un texte mémorisé ou préparé en tenant compte de son auditoire.', 'poésie récitation dire un poème'],
  ]},
  { niveau: 'CP', domaine: OR, code: 'OX', sousDomaine: 'Participer à des échanges', items: [
    ['Participer aux échanges en respectant les règles, en écoutant les autres et en donnant son avis.', 'débat échange quoi de neuf conseil'],
    'Prendre conscience des écarts de niveau de langue selon les situations de communication.',
  ]},
  { niveau: 'CP', domaine: VO, code: 'EN', sousDomaine: 'Enrichir son vocabulaire dans tous les enseignements', items: [
    ['Enrichir en contexte le vocabulaire appris au cycle 1.', 'vocabulaire lexique'],
    ['Être sensible, sans en apprendre les concepts, à la polysémie et à la différence entre sens propre et sens figuré.', 'polysémie sens figuré'],
    ['Commencer à mobiliser l\'ordre alphabétique pour utiliser un dictionnaire adapté (papier ou numérique).', 'ordre alphabétique dictionnaire'],
  ]},
  { niveau: 'CP', domaine: VO, code: 'RE', sousDomaine: 'Établir des relations entre les mots', items: [
    ['Constituer des répertoires de mots par thème, par classe grammaticale, par famille de mots, par analogies morphologiques.', 'champ lexical famille de mots'],
    'Savoir proposer et justifier une catégorisation du corpus de mots étudié.',
    ['Savoir trouver des synonymes et des antonymes.', 'synonymes contraires antonymes'],
  ]},
  { niveau: 'CP', domaine: VO, code: 'RM', sousDomaine: 'Réemployer le vocabulaire étudié', items: [
    'Réemployer et mémoriser le vocabulaire appris en maternelle.',
    ['Réemployer et mémoriser les expressions et les mots appris en fonction de contraintes de production orale ou écrite.', 'réemploi'],
    ['Percevoir la différence entre deux niveaux de langue et choisir le plus adapté à la situation.', 'niveaux de langue'],
  ]},
  { niveau: 'CP', domaine: VO, code: 'OL', sousDomaine: 'Mémoriser l\'orthographe lexicale', items: [
    ['Mémoriser l\'orthographe des mots réguliers fréquemment rencontrés et du lexique le plus couramment employé et pouvoir les écrire sous la dictée, en lien avec les correspondances graphophonémiques (CGP) étudiées.', 'mots à apprendre orthographe lexicale'],
    ['Identifier et nommer les accents.', 'accents'],
    ['Connaitre la valeur sonore de certaines lettres (s – c – g) et la composition de certains graphèmes selon la lettre qui suit (an/am, en/em, on/om, in/im), en fonction du contexte et dans des mots fréquemment rencontrés.', 'm devant m b p valeur de la lettre s c g'],
    ['Être capable de comprendre la présence d\'une lettre muette finale à l\'aide d\'un mot de la même famille : chat/chaton, gros/grossir, etc.', 'lettre muette finale'],
  ]},
  { niveau: 'CP', domaine: GO, code: 'PH', sousDomaine: 'Se repérer dans la phrase simple', items: [
    ['S\'approprier progressivement la notion de phrase simple et ses trois marqueurs essentiels : majuscule initiale, ponctuation finale forte et sens.', 'la phrase majuscule point'],
    ['Comprendre que certains éléments (sujet/verbe et déterminants/noms/adjectifs) fonctionnent ensemble et constituent un système.', ''],
    ['S\'appuyer sur la ponctuation pour reconnaitre les trois types de phrases (déclarative, interrogative et impérative).', 'types de phrases'],
    ['Reconnaitre les formes négative et exclamative.', 'phrase négative'],
    ['Constituer des corpus par classe de mots : noms, verbes, déterminants, adjectifs, pronoms personnels.', 'nature des mots classes grammaticales'],
  ]},
  { niveau: 'CP', domaine: GO, code: 'OG', sousDomaine: 'Découvrir, comprendre et mettre en œuvre l\'orthographe grammaticale', items: [
    ['Comprendre les notions de masculin et de féminin.', 'genre'],
    ['Comprendre les notions de singulier et de pluriel (plusieurs, plus qu\'un).', 'nombre pluriel'],
    ['Se familiariser avec la notion de « chaine d\'accords » (déterminant/nom/adjectif) en repérant et en identifiant les régularités des marques de genre et de nombre.', 'accords groupe nominal'],
    ['S\'initier à l\'identification de la relation sujet-verbe à partir du sens et de l\'observation des effets des transformations liées aux temps et aux personnes.', 'sujet verbe'],
    'Observer les différentes formes verbales fréquentes et régulières.',
    ['Apprendre à conjuguer être et avoir au présent de l\'indicatif et commencer à les mobiliser à l\'écrit.', 'conjugaison être avoir présent'],
  ]},

  // ───────────── CE1 ─────────────
  { niveau: 'CE1', domaine: LE, code: 'IM', sousDomaine: 'Identifier les mots de manière de plus en plus aisée', items: [
    ['Automatiser le décodage des correspondances graphophonémiques (CGP) apprises au CP.', 'décodage sons étude du code', 'Tout au long de l\'année'],
    ['Décoder toutes les CGP y compris les plus complexes.', 'sons complexes', 'En fin d\'année'],
    ['Avoir mémorisé l\'ensemble des CGP dans tous les types d\'écriture, en particulier celles des sons proches (en encodage et décodage).', 'sons proches confusions', 'En fin d\'année'],
    ['Identifier directement l\'ensemble des mots courants et déchiffrer avec exactitude les mots nouveaux dont le décodage n\'a pas encore été automatisé.', 'lecture de mots', 'En fin d\'année'],
  ]},
  { niveau: 'CE1', domaine: LE, code: 'LV', sousDomaine: 'Lire à voix haute', items: [
    ['Lire un texte adapté à son niveau de lecture avec une vitesse de 70 mots par minute.', 'fluence vitesse de lecture', 'En fin d\'année'],
    ['Lire des textes narratifs, documentaires et prescriptifs en respectant tous les signes de ponctuation et les groupes de souffle.', 'lecture à voix haute ponctuation groupes de souffle', 'En fin d\'année'],
    ['Lire de manière expressive.', 'lecture expressive', 'En fin d\'année'],
  ]},
  { niveau: 'CE1', domaine: LE, code: 'CT', sousDomaine: 'Comprendre un texte', items: [
    ['Dégager le sens global d\'un texte lu, de façon autonome, à la suite d\'une séance dédiée à la compréhension.', 'compréhension de texte lecture compréhension résumer donner un titre'],
    ['Développer des stratégies pour élucider le sens des mots et des expressions inconnus.', 'mots inconnus dictionnaire contexte'],
    ['Se repérer dans la chaine anaphorique (qui relie un nom à sa ou ses reprise(s) pronominale(s) ou à d\'autres noms de sens équivalent) et s\'appuyer sur le sens du texte pour résoudre des ambigüités.', 'substituts reprises pronoms'],
    ['Comprendre ce qui est implicite dans le texte (inférences) dans des cas simples.', 'inférences implicite'],
    ['Justifier ses réponses par un retour au texte.', 'justifier'],
    ['Lire et comprendre en autonomie un texte narratif, informatif ou prescriptif d\'une quinzaine de lignes.', 'texte documentaire recette consigne récit'],
  ]},
  { niveau: 'CE1', domaine: LE, code: 'DL', sousDomaine: 'Devenir lecteur', items: [
    ['Lire 5 à 10 œuvres complètes et variées issues du patrimoine et de la littérature de jeunesse (albums, romans, contes, fables, poèmes, pièces de théâtre et documentaires).', 'littérature lecture suivie œuvre album roman conte'],
    ['Se familiariser aux différents genres et types de textes.', 'genres conte fable poème'],
    'Faire preuve d\'initiative dans ses lectures personnelles en empruntant des livres en fonction de ses gouts.',
    ['Relier ses lectures à son expérience personnelle, être en mesure d\'établir des liens entre ses différentes lectures (mise en réseau).', 'réseau littéraire'],
  ]},
  { niveau: 'CE1', domaine: EC, code: 'CU', sousDomaine: 'Apprendre à écrire en écriture cursive', items: [
    ['Mémoriser le tracé normé et la transcription de toutes les lettres minuscules scriptes en lettres minuscules cursives.', 'écriture graphisme', 'Dès la période 1'],
    ['Reconnaitre les lettres dans les quatre écritures : minuscules (scripte et cursive), majuscules (scripte ou cursive).', '', 'À partir de la période 2'],
    ['Apprendre le tracé normé des lettres majuscules cursives par familles de gestes.', 'majuscules cursives écriture', 'À partir de la période 2'],
  ]},
  { niveau: 'CE1', domaine: EC, code: 'DI', sousDomaine: 'Encoder puis écrire sous dictée', items: [
    ['Orthographier correctement les mots fréquents, réguliers puis irréguliers.', 'dictée mots'],
    ['Réaliser des accords en genre et en nombre dans le groupe nominal (article, nom, adjectif) et dans le groupe verbal (marque de pluriel des verbes = nt).', 'dictée accords'],
  ]},
  { niveau: 'CE1', domaine: EC, code: 'CO', sousDomaine: 'Copier et acquérir des stratégies de copie', items: [
    ['Automatiser le geste d\'écriture cursive par la copie de textes en temps limité.', 'copie'],
    ['Acquérir des stratégies de copie et en mesurer l\'efficacité.', 'stratégies de copie'],
    ['Copier quatre à cinq phrases courtes.', 'copie', 'À l\'issue de la période 1'],
    ['Copier cinq ou six lignes sans erreur.', 'copie', 'À partir de la période 3'],
    ['Recopier sans effort une dizaine de lignes en respectant la ponctuation et la mise en page.', 'copie', 'À la fin de l\'année'],
  ]},
  { niveau: 'CE1', domaine: EC, code: 'PE', sousDomaine: 'Produire des écrits', items: [
    ['Rédiger une phrase simple à partir d\'une phrase prototypique, en changeant un puis plusieurs mots.', 'production d\'écrit gammes d\'écriture', 'Dès les premières semaines'],
    ['Écrire un texte court de une à trois phrases.', 'production d\'écrit rédaction', 'Dès la période 1'],
    ['Insérer des connecteurs pour rendre cohérent l\'enchainement de plusieurs phrases.', 'connecteurs d\'abord puis enfin', 'Au cours des périodes 1 à 5'],
    ['Retravailler un texte (issu de lecture et/ou d\'écriture) en fonction d\'une ou deux contraintes d\'écriture.', 'réécriture'],
    ['Continuer à acquérir une méthodologie de production écrite : planification, mise en mots avec vigilance orthographique, révision après retours immédiats du professeur.', 'brouillon révision'],
    ['Écrire un texte de six ou sept phrases maximum en assurant la cohérence syntaxique et logique du texte produit.', 'production d\'écrit récit écrire la suite d\'une histoire inventer une fin conte', 'En fin d\'année'],
  ]},
  { niveau: 'CE1', domaine: OR, code: 'OE', sousDomaine: 'Écouter pour comprendre', items: [
    ['Maintenir une attention active pendant quelques minutes pour repérer, mémoriser, classer ou ordonner les informations importantes entendues à l\'oral.', 'écoute compréhension orale'],
  ]},
  { niveau: 'CE1', domaine: OR, code: 'OD', sousDomaine: 'Dire pour être compris', items: [
    ['Utiliser à l\'oral l\'ensemble des temps verbaux pour raconter, décrire, expliquer, comparer ou exposer.', 'raconter exposé oral'],
    'Utiliser les critères définis pour évaluer sa prestation ou celle des autres et progresser dans la production de différents types de discours.',
  ]},
  { niveau: 'CE1', domaine: OR, code: 'OX', sousDomaine: 'Participer à des échanges', items: [
    ['Respecter le propos au cours des échanges au sein d\'un groupe.', 'débat échange'],
    ['Adapter le registre de langue utilisé (familier, courant, soutenu) à la situation de communication proposée : conversation entre pairs, dialogue avec un adulte connu, une personnalité inconnue, etc.', 'registre de langue jeux de rôle'],
  ]},
  { niveau: 'CE1', domaine: VO, code: 'EN', sousDomaine: 'Enrichir son vocabulaire dans toutes les disciplines', items: [
    ['Enrichir les répertoires constitués au CP en y ajoutant notamment des expressions ou locutions.', 'vocabulaire expressions'],
    'Automatiser l\'utilisation de différentes formulations, associées à un même réseau, en contexte.',
    ['S\'appuyer sur la morphologie des mots pour en trouver le sens.', 'préfixes suffixes'],
    ['Prendre l\'habitude de consulter des articles de dictionnaire adapté.', 'dictionnaire'],
  ]},
  { niveau: 'CE1', domaine: VO, code: 'RE', sousDomaine: 'Établir des relations entre les mots', items: [
    ['Percevoir de grandes catégories et hiérarchiser les termes génériques, de base et spécifiques.', 'mots génériques catégories'],
    ['Percevoir les niveaux de langue familier, courant et soutenu.', 'niveaux de langue'],
    ['Comprendre la différence entre sens propre/sens figuré.', 'sens propre sens figuré expressions'],
    ['Trier et apparier les mots et leurs dérivés en fonction des préfixes et suffixes identifiés.', 'préfixes suffixes famille de mots'],
  ]},
  { niveau: 'CE1', domaine: VO, code: 'RM', sousDomaine: 'Réemployer le vocabulaire étudié', items: [
    'Mobiliser les mots rencontrés en contexte en fonction des lectures et des activités conduites pour mieux parler, mieux comprendre et mieux écrire.',
    ['Utiliser les relations établies entre les mots depuis le cycle 1 (champ lexical, classe grammaticale, morphologie, niveau de langue) pour varier et adapter son expression.', 'synonymes éviter les répétitions'],
  ]},
  { niveau: 'CE1', domaine: VO, code: 'OL', sousDomaine: 'Mémoriser l\'orthographe des mots', items: [
    ['Mémoriser l\'orthographe des mots réguliers et irréguliers fréquemment rencontrés et du lexique le plus couramment employé.', 'mots invariables mots à apprendre'],
    ['Tenir compte des accents.', 'accents'],
    ['Classer par analogie et mémoriser les mots les plus fréquents comportant des graphèmes à prononciation variable : s prononcé –ss ou –z, c prononcé –ss ou –k, g prononcé –j ou –g.', 'valeur de la lettre s c g'],
    ['Être capable d\'anticiper une lettre muette finale à l\'aide d\'un mot de la même famille : blanc/blanche, sang/sanguin, etc.', 'lettre muette finale'],
  ]},
  { niveau: 'CE1', domaine: GO, code: 'PH', sousDomaine: 'Se repérer dans la phrase simple', items: [
    ['Identifier la phrase simple, en distinguer les principaux constituants et les nommer : groupe sujet (GS), verbe et compléments sans distinguer ces derniers entre eux.', 'sujet verbe compléments la phrase'],
    ['Reconnaitre et utiliser les trois types de phrases, en lien avec la ponctuation : déclarative, interrogative et impérative.', 'types de phrases'],
    ['Reconnaitre les formes négatives et exclamatives et savoir effectuer des transformations.', 'forme négative'],
    ['Différencier et nommer les principales classes de mots : le déterminant, le nom commun, le nom propre, l\'adjectif, le verbe, le pronom personnel sujet.', 'nature des mots classes grammaticales nom adjectif déterminant'],
  ]},
  { niveau: 'CE1', domaine: GO, code: 'OG', sousDomaine: 'Découvrir, comprendre et mettre en œuvre l\'orthographe grammaticale', items: [
    ['Reconnaitre le GN (déterminant/nom/adjectif) et, en écoutant des transformations de phrases à l\'oral puis en les observant à l\'écrit, comprendre le lien entre le déterminant, le nom et l\'adjectif dans la « chaine d\'accords ».', 'groupe nominal accords genre nombre'],
    ['Identifier la relation sujet-verbe à partir de l\'observation des effets des transformations liées au changement de temps et de personne dans des situations simples (groupe sujet + verbe).', 'accord sujet verbe'],
    ['Identifier le radical et la terminaison d\'un verbe du premier groupe conjugué et trouver son infinitif.', 'infinitif radical terminaison'],
    ['Apprendre à conjuguer au présent, à l\'imparfait, au futur puis au passé composé de l\'indicatif être et avoir et les verbes du premier groupe.', 'conjugaison présent imparfait futur passé composé'],
  ]},

  // ───────────── CE2 ─────────────
  { niveau: 'CE2', domaine: LE, code: 'IM', sousDomaine: 'Identifier les mots de manière de plus en plus aisée', items: [
    ['Avoir automatisé toutes les correspondances graphophonémiques (CGP).', 'décodage sons'],
    'Lire un texte nouveau en s\'appuyant sur un décodage rapide.',
    ['Automatiser la lecture des mots.', 'fluence lecture de mots'],
    ['Repérer les lettres muettes et décoder les mots inconnus en conservant une vitesse de lecture correspondant aux objectifs de fin d\'année.', 'lettres muettes'],
  ]},
  { niveau: 'CE2', domaine: LE, code: 'LV', sousDomaine: 'Lire à voix haute', items: [
    ['Lire un texte adapté à son niveau de lecture avec une vitesse de 90 mots par minute.', 'fluence vitesse de lecture'],
    ['Lire un texte en respectant l\'ensemble des marques de ponctuation et les liaisons.', 'lecture à voix haute ponctuation liaisons'],
    ['Manifester sa compréhension par une lecture expressive qui respecte la structure du texte, de la phrase et le sens.', 'lecture expressive théâtre'],
  ]},
  { niveau: 'CE2', domaine: LE, code: 'CT', sousDomaine: 'Comprendre un texte', items: [
    ['Lire et dégager le sens d\'un texte narratif, poétique, documentaire ou théâtral, lu en autonomie ou lu par un adulte en s\'appuyant sur les caractéristiques de ces textes.', 'compréhension de texte lecture compréhension résumer'],
    ['Adopter une posture active par rapport au vocabulaire inconnu.', 'mots inconnus'],
    ['Se repérer dans la chaine anaphorique (qui relie un nom à sa ou ses reprise(s) pronominale(s) ou à d\'autres noms de sens équivalent) et s\'appuyer sur le sens du texte pour résoudre des ambigüités.', 'substituts reprises pronoms'],
    ['Différencier le type narratif du type informatif et prescriptif.', 'types de textes documentaire récit'],
    ['Comprendre ce qui est implicite (inférences) en s\'appuyant sur des indices explicites et sur ses propres connaissances.', 'inférences implicite'],
    ['Revenir au texte pour identifier et comprendre les éléments complexes.', 'retour au texte'],
    ['Lire et comprendre en autonomie un texte narratif, informatif ou prescriptif d\'une vingtaine de lignes.', 'lecture autonome'],
  ]},
  { niveau: 'CE2', domaine: LE, code: 'DL', sousDomaine: 'Devenir lecteur', items: [
    ['Lire de manière autonome 5 à 10 œuvres complètes et variées issues du patrimoine et de la littérature de jeunesse (albums, romans, contes, fables, poèmes, pièces de théâtre et documentaires).', 'littérature lecture suivie œuvre album roman conte'],
    ['Relier ses lectures à son expérience personnelle, être en mesure d\'établir des liens entre ses différentes lectures (mise en réseau).', 'réseau littéraire carnet de lecteur'],
    ['Fréquenter des lieux de lecture régulièrement et rencontrer des acteurs du livre.', 'bibliothèque'],
  ]},
  { niveau: 'CE2', domaine: EC, code: 'CU', sousDomaine: 'Apprendre à écrire en écriture cursive', items: [
    ['Automatiser l\'écriture de toutes les lettres minuscules et majuscules en cursive.', 'écriture graphisme majuscules', 'Dès la période 1'],
  ]},
  { niveau: 'CE2', domaine: EC, code: 'DI', sousDomaine: 'Encoder puis écrire sous dictée', items: [
    ['Orthographier correctement les mots fréquents, réguliers et irréguliers et des phrases selon les accords étudiés dans le cadre de dictées.', 'dictée orthographe accords', 'À la fin de l\'année'],
  ]},
  { niveau: 'CE2', domaine: EC, code: 'CO', sousDomaine: 'Copier et acquérir des stratégies de copie', items: [
    ['Copier une dizaine de lignes sans erreur en conjuguant vitesse et exactitude et en respectant les mises en page complexes.', 'copie stratégies de copie', 'En fin d\'année'],
  ]},
  { niveau: 'CE2', domaine: EC, code: 'PE', sousDomaine: 'Produire des écrits', items: [
    ['Écrire pour transmettre un message, une émotion, une information, etc., à un destinataire.', 'production d\'écrit lettre message'],
    ['Rédiger quelques phrases qui permettent d\'entrainer les automatismes appris en grammaire et orthographe.', 'gammes d\'écriture'],
    ['Écrire un texte d\'une dizaine de lignes de différents types et relevant des différents enseignements : respecter la syntaxe, les règles orthographiques étudiées, réemployer un lexique précis et prendre en compte des contraintes d\'écriture.', 'production d\'écrit récit rédaction texte écrire la suite d\'une histoire inventer une fin conte dialogue poème'],
    ['Relire son texte méthodiquement.', 'relecture révision'],
  ]},
  { niveau: 'CE2', domaine: OR, code: 'OE', sousDomaine: 'Écouter pour comprendre', items: [
    ['Repérer, mémoriser et relier entre elles plusieurs informations importantes pour construire la cohérence d\'un message entendu de plus en plus long et complexe (5 minutes maximum), en évaluant son degré de compréhension.', 'écoute compréhension orale'],
  ]},
  { niveau: 'CE2', domaine: OR, code: 'OD', sousDomaine: 'Dire pour être compris', items: [
    ['Mener une production orale de plus en plus longue et structurée pour raconter, expliquer, argumenter, justifier.', 'exposé oral argumenter'],
    'Maintenir l\'intérêt de son auditoire lors des différentes prestations orales.',
  ]},
  { niveau: 'CE2', domaine: OR, code: 'OX', sousDomaine: 'Participer à des échanges', items: [
    ['Tenir compte de ce qui a déjà été dit lors des interventions au sein d\'un groupe.', 'débat échange'],
    ['Utiliser un registre de langue et adopter des postures adaptées aux situations proposées (jeux de rôles).', 'registre de langue'],
  ]},
  { niveau: 'CE2', domaine: VO, code: 'EN', sousDomaine: 'Enrichir son vocabulaire dans toutes les disciplines', items: [
    ['Enrichir les répertoires constitués au CP et au CE1 en y ajoutant notamment des expressions ou des locutions.', 'vocabulaire expressions'],
    'Automatiser l\'utilisation de différentes formulations, associées à un réseau, en contexte.',
    ['Comprendre le lien sémantique entre sens propre et sens figuré dans les cas les plus fréquents.', 'sens propre sens figuré'],
    ['S\'appuyer sur la morphologie des mots pour en trouver le sens.', 'préfixes suffixes'],
    ['Consulter avec aisance des articles de dictionnaire adapté pour y vérifier le sens supposé de mots rencontrés.', 'dictionnaire'],
  ]},
  { niveau: 'CE2', domaine: VO, code: 'RE', sousDomaine: 'Établir des relations entre les mots', items: [
    ['Enrichir les collections constituées au début du cycle avec des mots, des expressions et des associations fréquentes.', 'champ lexical'],
    ['Percevoir de grandes catégories et hiérarchiser les termes génériques de base et spécifiques.', 'mots génériques'],
    ['Savoir utiliser les niveaux de langue (familier, courant et soutenu) en fonction des situations et des interlocuteurs.', 'niveaux de langue'],
    'Se constituer un répertoire lexical personnel qui pourra forger l\'autonomie visée au cycle 3.',
    ['Trier et apparier des mots et leurs dérivés en fonction des préfixes et suffixes identifiés.', 'préfixes suffixes famille de mots dérivation'],
  ]},
  { niveau: 'CE2', domaine: VO, code: 'RM', sousDomaine: 'Réemployer le vocabulaire étudié', items: [
    ['Employer à bon escient et rigoureusement les mots étudiés, en référence à leur contexte d\'emploi et leur éventuelle polysémie.', 'polysémie'],
    ['Comprendre la différence entre sens propre/sens figuré.', 'sens propre sens figuré'],
    ['Changer de niveau de langue selon les situations.', 'niveaux de langue'],
    ['Automatiser la restitution des mots d\'un corpus étudié (fluence verbale).', 'fluence verbale'],
  ]},
  { niveau: 'CE2', domaine: VO, code: 'OL', sousDomaine: 'Mémoriser l\'orthographe des mots', items: [
    ['Écrire correctement sous la dictée les mots réguliers et irréguliers fréquemment rencontrés.', 'mots invariables mots à apprendre dictée'],
    ['Tenir compte des accents.', 'accents'],
    ['S\'appuyer sur des critères morphologiques (radical, préfixe et suffixe) et analogiques pour orthographier correctement les mots.', 'orthographe lexicale famille de mots'],
  ]},
  { niveau: 'CE2', domaine: GO, code: 'PH', sousDomaine: 'Se repérer dans la phrase simple', items: [
    ['Identifier la phrase simple et reconnaitre ses principaux constituants : le groupe sujet, le verbe et les compléments sans distinguer ces derniers entre eux.', 'sujet verbe compléments la phrase'],
    ['Reconnaitre et produire les trois types de phrases : déclarative, interrogative et impérative.', 'types de phrases'],
    ['Reconnaitre et produire les formes négative et exclamative.', 'forme négative'],
    ['Différencier et nommer les principales classes de mots : le déterminant, le nom commun, le nom propre, l\'adjectif, le verbe, le pronom personnel sujet et l\'adverbe.', 'nature des mots classes grammaticales adverbe'],
    ['Utiliser la ponctuation de fin de phrase (. ! ?) et reconnaitre les marques du discours rapporté (« … »).', 'ponctuation dialogue discours direct'],
  ]},
  { niveau: 'CE2', domaine: GO, code: 'OG', sousDomaine: 'Découvrir, comprendre et mettre en œuvre l\'orthographe grammaticale', items: [
    ['Repérer, comprendre et mettre en œuvre les marques d\'accord au sein du groupe nominal.', 'accords groupe nominal pluriel féminin'],
    ['Identifier, dans des situations simples, la relation sujet-verbe.', 'accord sujet verbe'],
    ['Apprendre à conjuguer au présent, à l\'imparfait, au futur et au passé composé de l\'indicatif être et avoir, les verbes du premier groupe et les verbes irréguliers du 3e groupe (faire, aller, dire, venir, pouvoir, voir, vouloir, prendre).', 'conjugaison présent imparfait futur passé composé'],
    ['Identifier le radical et la terminaison d\'un verbe conjugué au programme et trouver son infinitif.', 'infinitif radical terminaison'],
  ]},
];
