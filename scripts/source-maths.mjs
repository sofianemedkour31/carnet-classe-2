// Programme de mathématiques du cycle 2 — BO n°41 du 31 octobre 2024 (annexe 4), en vigueur depuis la rentrée 2025.
// Colonne « Objectifs d'apprentissage » reprise telle quelle.
// Un objectif = une chaîne, ou [texte, indices] : les indices (mots-clés, formulations d'élèves ou d'enseignants)
// servent uniquement au classement des candidats ; ils ne sont jamais affichés comme compétence.
// verif: true = section reprise depuis une synthèse du programme, à contrôler contre le PDF officiel.

const NCRP = 'Nombres, calcul et résolution de problèmes';
const GM = 'Grandeurs et mesures';
const EG = 'Espace et géométrie';
const OGD = 'Organisation et gestion de données';

const PT_IDX = "parties-tout partie tout on cherche ce qu'il reste chercher une partie chercher le tout il reste combien reste-t-il reste restant enlève enlever retire retirer perdu perd mangé donne donné distribue dépense achète ajoute ajouter gagne reçoit arrive montent descendent en tout au total ensemble combien y a-t-il recherche d'une partie recherche du tout transformation ajout retrait avait avaient maintenant avant au début état initial état final schéma en barre addition soustraction";
const CMP_IDX = "comparaison combien de plus combien de moins de plus que de moins que plus grand plus petit écart différence entre deux quantités comparer deux collections qui en a le plus deux barres";
const DEUX_IDX = "deux étapes plusieurs étapes problème complexe étape intermédiaire rendre la monnaie d'abord ensuite schéma pour chaque étape";
const MULT_IDX = "multiplicatif multiplication groupes paquets boîtes chaque fois rangées partage équitable partager distribuer équitablement combien de parts valeur d'une part combien chacun équipes de division additions itérées";
const MIXTE_IDX = "problème mixte addition et multiplication prix unitaire acheter plusieurs objets facture plusieurs étapes";

export default [
  // ───────────── CP ─────────────
  { niveau: 'CP', domaine: NCRP, code: 'NE', sousDomaine: 'Les nombres entiers', items: [
    ['Comparer et dénombrer des collections en les organisant.', 'dénombrer compter collection dizaines unités groupes de dix'],
    'Construire des collections de cardinal donné.',
    ["Connaitre la suite écrite et la suite orale des nombres jusqu'à cent.", 'comptine numérique compter de un en un de dix en dix à rebours dictée de nombres'],
    ["Connaitre et utiliser diverses représentations d'un nombre et passer de l'une à l'autre.", 'écriture en chiffres en lettres décomposition unités de numération matériel'],
    ['Connaitre la valeur des chiffres en fonction de leur position (unités, dizaines).', 'numération position chiffre des dizaines chiffre des unités'],
    ['Comparer, encadrer, intercaler des nombres entiers en utilisant les symboles =, < et >.', 'comparer nombres plus grand plus petit encadrer'],
    ["Ordonner des nombres dans l'ordre croissant ou décroissant.", 'ranger ordre croissant décroissant'],
    ['Savoir placer des nombres sur une demi-droite graduée de un en un.', 'droite graduée bande numérique file numérique'],
    ['Connaitre les nombres ordinaux jusqu\'à « vingtième ».', 'premier deuxième troisième ordinal rang'],
    'Comprendre et utiliser les nombres ordinaux.',
    ["Repérer un rang ou une position dans une file orientée ou dans une liste d'objets ou de personnes.", 'rang position file'],
    ["Faire le lien entre le rang d'un objet dans une liste et le nombre d'éléments qui le précèdent.", 'combien devant moi'],
    ["Utiliser les nombres ordinaux dans le cadre de l'étude de suites de symboles, de formes, de lettres ou de nombres.", 'suite répétitive motif algorithme'],
  ]},
  { niveau: 'CP', domaine: NCRP, code: 'OP', sousDomaine: 'Les quatre opérations', items: [
    ["Comprendre le sens de l'addition et de la soustraction.", 'addition soustraction sens opération inverse'],
    'Comprendre et utiliser les symboles « + », « - » et « = ».',
    ['Poser et effectuer des additions en colonnes.', 'addition posée en colonnes retenue technique opératoire'],
    ['Comprendre le sens de la multiplication.', 'fois additions itérées multiplication'],
  ]},
  { niveau: 'CP', domaine: NCRP, code: 'CMF', sousDomaine: 'Calcul mental — Mémoriser des faits numériques', items: [
    ["Connaitre dans les deux sens les tables d'addition.", "tables d'addition égalités à trou compléments à 10 fluence calcul mental"],
    ['Connaitre les doubles et les moitiés de nombres usuels.', 'doubles moitiés calcul mental'],
  ]},
  { niveau: 'CP', domaine: NCRP, code: 'CMN', sousDomaine: 'Calcul mental — Utiliser ses connaissances en numération', items: [
    ['Ajouter ou soustraire 1 ou 2 à un nombre.', 'calcul mental +1 +2 -1 -2'],
    ['Ajouter ou soustraire 10 à un nombre.', 'calcul mental +10 -10 dizaine'],
    ['Ajouter ou soustraire 20, 30, 40, 50, 60, 70, 80 ou 90 à un nombre.', 'calcul mental dizaines entières'],
  ]},
  { niveau: 'CP', domaine: NCRP, code: 'CMP', sousDomaine: 'Calcul mental — Apprendre des procédures', items: [
    ["Trouver le complément d'un nombre à la dizaine supérieure.", 'complément dizaine supérieure compléments à 10 calcul mental'],
    ['Ajouter un nombre inférieur à 9 à un nombre.', 'calcul mental passage de la dizaine'],
    ['Ajouter 9 à un nombre.', 'calcul mental +9 ajouter 10 enlever 1'],
    ['Ajouter deux nombres inférieurs à 100.', 'calcul mental somme décomposition'],
    ["Déterminer la moitié d'un nombre pair.", 'moitié calcul mental'],
    ['Soustraire un nombre inférieur à 10 à un nombre entier de dizaines.', 'calcul mental casser une dizaine'],
  ]},
  { niveau: 'CP', domaine: NCRP, code: 'RP', sousDomaine: 'La résolution de problèmes', items: [
    ['Résoudre des problèmes additifs en une étape du type parties-tout.', PT_IDX],
    ['Résoudre des problèmes additifs en deux étapes (champ numérique inférieur ou égal à 30).', DEUX_IDX],
    ['Résoudre des problèmes multiplicatifs en une étape (champ numérique inférieur ou égal à 30).', MULT_IDX],
  ]},
  { niveau: 'CP', domaine: GM, code: 'LO', sousDomaine: 'Les longueurs', items: [
    ['Utiliser le lexique spécifique associé aux longueurs.', 'long court près loin'],
    ['Comparer des objets selon leur longueur.', 'comparer longueurs plus long plus court'],
    'Comparer des segments selon leur longueur.',
    ["Savoir mesurer la longueur d'un segment en utilisant une règle graduée.", 'mesurer règle graduée segment'],
    ['Connaitre et utiliser les unités mètre et centimètre et les symboles associés (m et cm).', 'mètre centimètre unité'],
    'Connaitre quelques longueurs de référence.',
    "Savoir qu'un mètre est égal à cent centimètres.",
  ]},
  { niveau: 'CP', domaine: GM, code: 'MA', sousDomaine: 'Les masses', items: [
    ['Utiliser le lexique associé aux masses.', 'lourd léger'],
    ['Comparer des objets selon leur masse.', 'soupeser balance Roberval plus lourd'],
  ]},
  { niveau: 'CP', domaine: GM, code: 'MO', sousDomaine: 'La monnaie', items: [
    ['Utiliser le lexique spécifique lié à la monnaie.', 'euros pièces billets prix plus cher moins cher'],
    'Comparer les valeurs de deux ensembles constitués de pièces de monnaie ou de deux ensembles constitués de pièces et de billets.',
    ["Déterminer la valeur en euro d'un ensemble constitué de pièces et de billets.", 'monnaie compter somme argent'],
    ["Constituer une somme d'argent donnée avec des pièces et des billets.", 'faire une somme monnaie'],
    ['Simuler des achats en manipulant des pièces et des billets fictifs. Rendre la monnaie.', 'marchande achats rendre la monnaie'],
  ]},
  { niveau: 'CP', domaine: GM, code: 'TE', sousDomaine: 'Le repérage dans le temps', items: [
    ['Lire sur une horloge à aiguilles une heure donnée en heures entières.', 'lire l\'heure horloge'],
    "Positionner les aiguilles d'une horloge correspondant à une heure donnée (uniquement des heures entières inférieures ou égales à douze).",
    ['Associer une heure à un moment de la journée.', 'moments de la journée matin midi soir'],
  ]},
  { niveau: 'CP', domaine: EG, code: 'SO', sousDomaine: 'Les solides', verif: true, items: [
    ['Reconnaitre les solides usuels suivants : cube, boule, cône, cylindre, pavé.', 'solides cube boule cône cylindre pavé'],
    'Nommer un cube, un pavé et une boule.',
    ["Décrire un cube ou un pavé en utilisant le terme « face ». Connaitre le nombre et la nature des faces d'un cube et d'un pavé.", 'faces'],
    'Construire des cubes et des pavés.',
  ]},
  { niveau: 'CP', domaine: EG, code: 'GP', sousDomaine: 'La géométrie plane', verif: true, items: [
    ['Reconnaitre des formes planes (disque, carré, rectangle et triangle) dans un assemblage et dans son environnement proche.', 'formes géométriques figures carré rectangle triangle disque'],
    'Nommer le disque, le carré, le rectangle et le triangle.',
    ['Donner une première description du carré, du rectangle, du triangle en utilisant les termes « sommet » et « côté ».', 'sommet côté'],
    ['Repérer visuellement des alignements.', 'alignement points alignés'],
    'Utiliser la règle pour repérer ou vérifier des alignements.',
    ['Utiliser la règle comme instrument de tracé.', 'tracer à la règle'],
    ['Construire un carré, un rectangle, un triangle ou un assemblage de ces figures sur du papier quadrillé ou pointé.', 'reproduction de figures quadrillage'],
  ]},
  { niveau: 'CP', domaine: EG, code: 'RE', sousDomaine: "Le repérage dans l'espace", verif: true, items: [
    ['Connaitre et utiliser le vocabulaire lié aux positions relatives.', 'devant derrière à gauche à droite au-dessus au-dessous'],
    "Situer des personnes ou des objets les uns par rapport aux autres ou par rapport à d'autres repères dans la classe.",
    ['Construire et utiliser des représentations de la classe pour localiser, mémoriser et communiquer un emplacement.', 'plan de la classe'],
    "Construire et reproduire des assemblages de solides à partir d'un modèle en trois dimensions ou de représentations planes.",
    ['Se déplacer et décrire des déplacements dans la classe en s\'orientant et en utilisant des repères.', 'déplacement orientation'],
    'Construire et utiliser un plan de la classe pour communiquer un déplacement.',
    ["Utiliser et produire une suite d'instructions qui codent un déplacement en utilisant un vocabulaire spatial précis.", 'codage programmation robot flèches quadrillage'],
  ]},
  { niveau: 'CP', domaine: OGD, code: 'DO', sousDomaine: 'Organisation et gestion de données', verif: true, items: [
    ["Collecter des données et présenter ces données sous forme d'un tableau ou d'un diagramme en barres.", 'enquête données tableau diagramme'],
    'Construire et compléter un tableau à double entrée.',
  ]},

  // ───────────── CE1 ─────────────
  { niveau: 'CE1', domaine: NCRP, code: 'NE', sousDomaine: 'Les nombres entiers', items: [
    ['Dénombrer des collections en les organisant.', 'dénombrer centaines dizaines unités'],
    'Construire des collections de cardinal donné.',
    ['Connaitre et utiliser la relation entre unités et dizaines, entre dizaines et centaines, entre unités et centaines.', 'échanges groupements dix unités = une dizaine numération'],
    ["Connaitre la suite écrite et la suite orale des nombres jusqu'à mille.", 'nombres jusqu\'à 1000 dictée de nombres écrire en lettres'],
    ["Connaitre et utiliser diverses représentations d'un nombre et passer de l'une à l'autre.", 'décomposition écriture en chiffres en lettres'],
    ["Connaitre la valeur des chiffres en fonction de leur position dans un nombre.", 'chiffre des centaines position numération'],
    ['Comparer, encadrer, intercaler des nombres entiers en utilisant les symboles (=, <, >).', 'comparer nombres encadrer'],
    ["Ordonner des nombres dans l'ordre croissant ou décroissant.", 'ranger ordre croissant'],
    'Comprendre et savoir utiliser les expressions « égal à », « supérieur à », « inférieur à », « compris entre … et … ».',
    ['Savoir placer des nombres sur une demi-droite graduée.', 'droite graduée'],
    "Connaitre les nombres ordinaux jusqu'à cent.",
    'Comprendre et utiliser les nombres ordinaux.',
    "Repérer un rang ou une position dans une file orientée ou dans une liste d'objets ou de personnes.",
    "Faire le lien entre le rang d'un objet dans une liste et le nombre d'éléments qui le précèdent.",
    ['Utiliser les nombres ordinaux dans le cadre de suite de symboles, de lettres ou de nombres.', 'suite répétitive suite évolutive'],
  ]},
  { niveau: 'CE1', domaine: NCRP, code: 'FR', sousDomaine: 'Les fractions', items: [
    ['Savoir interpréter, représenter, écrire et lire les fractions 1/2, 1/3, 1/4, 1/5, 1/6, 1/8 et 1/10.', 'fractions unitaires moitié demi quart tiers partage parts égales'],
    ['Savoir interpréter, représenter, écrire et lire des fractions inférieures ou égales à 1.', 'fractions trois huitièmes'],
    'Connaitre et utiliser les mots « dénominateur » et « numérateur ».',
    ['Comparer des fractions ayant le même dénominateur.', 'comparer fractions'],
    'Comparer des fractions dont le numérateur est 1.',
    ['Additionner et soustraire des fractions de même dénominateur.', 'addition de fractions complément au tout'],
  ]},
  { niveau: 'CE1', domaine: NCRP, code: 'OP', sousDomaine: 'Les quatre opérations', items: [
    ['Poser et effectuer des additions et des soustractions en colonnes.', 'addition posée soustraction posée technique opératoire retenue cassage compensation'],
    ['Comprendre et utiliser le symbole « × ».', 'multiplication fois'],
    ['Comprendre et savoir que la multiplication est commutative.', 'commutativité'],
    ["Connaitre la notion de parité d'un nombre.", 'pair impair'],
  ]},
  { niveau: 'CE1', domaine: NCRP, code: 'CMF', sousDomaine: 'Calcul mental — Mémoriser des faits numériques', items: [
    ["Connaitre dans les deux sens les tables d'addition.", "tables d'addition fluence calcul mental"],
    ['Connaitre dans les deux sens les tables de multiplication.', 'tables de multiplication fluence calcul mental'],
    ['Connaitre des faits multiplicatifs usuels.', 'doubles moitiés multiples de 25 calcul mental'],
  ]},
  { niveau: 'CE1', domaine: NCRP, code: 'CMN', sousDomaine: 'Calcul mental — Utiliser ses connaissances en numération', items: [
    ['Ajouter ou soustraire un nombre entier de dizaines à un nombre. Ajouter ou soustraire un nombre entier de centaines à un nombre.', 'calcul mental dizaines centaines'],
    ['Multiplier par 10 un nombre inférieur à 100.', 'multiplier par 10 glisse-nombres calcul mental'],
  ]},
  { niveau: 'CE1', domaine: NCRP, code: 'CMP', sousDomaine: 'Calcul mental — Apprendre des procédures', items: [
    ['Ajouter 9, 19 ou 29 à un nombre.', 'calcul mental +9 +19 +29'],
    ['Soustraire 9 à un nombre.', 'calcul mental -9'],
    ['Soustraire un nombre inférieur à 9 à un nombre.', 'calcul mental passage de la dizaine inférieure'],
    ["Déterminer la moitié d'un nombre pair.", 'moitié calcul mental'],
    ["Calculer le produit d'un nombre compris entre 11 et 19 par un nombre inférieur à 10 en décomposant le plus grand des deux facteurs en la somme de deux nombres (propriété de distributivité de la multiplication par rapport à l'addition).", 'distributivité calcul mental multiplication'],
  ]},
  { niveau: 'CE1', domaine: NCRP, code: 'RP', sousDomaine: 'La résolution de problèmes', items: [
    ['Résoudre des problèmes additifs en une étape de type parties-tout.', PT_IDX],
    ['Résoudre des problèmes additifs de comparaison en une étape.', CMP_IDX],
    ['Résoudre des problèmes additifs en deux étapes.', DEUX_IDX],
    ['Résoudre des problèmes multiplicatifs en une étape.', MULT_IDX],
    ['Résoudre des problèmes mixtes en deux étapes (une étape additive et une étape multiplicative).', MIXTE_IDX],
  ]},
  { niveau: 'CE1', domaine: GM, code: 'LO', sousDomaine: 'Les longueurs', items: [
    ['Connaitre et utiliser les unités mètre, centimètre, kilomètre et les symboles associés (m, cm et km).', 'unités de longueur'],
    'Choisir l\'unité la mieux adaptée pour exprimer une longueur.',
    ['Connaitre les relations entre les unités de longueur usuelles.', 'conversions 1 m = 100 cm'],
    ["Savoir mesurer la longueur d'un segment en utilisant une règle graduée.", 'mesurer règle'],
    'Comparer des longueurs.',
    'Connaitre quelques longueurs de référence.',
    ["Estimer la longueur d'un objet du quotidien.", 'estimer'],
  ]},
  { niveau: 'CE1', domaine: GM, code: 'MA', sousDomaine: 'Les masses', items: [
    "Savoir identifier l'objet le plus léger (ou le plus lourd) parmi deux ou trois objets de volumes proches en les soupesant ou en utilisant une balance pour les peser.",
    ['Connaitre et utiliser les unités gramme et kilogramme et les symboles associés (g, kg).', 'peser grammes kilogrammes'],
    'Savoir que 1 kg est égal à 1 000 g.',
    'Comparer des masses.',
    "Disposer de quelques masses de référence. Estimer la masse d'objets du quotidien en gramme ou en kilogramme.",
  ]},
  { niveau: 'CE1', domaine: GM, code: 'MO', sousDomaine: 'La monnaie', items: [
    ['Connaitre le lien entre les euros et les centimes.', 'centimes euros 100 centimes'],
    'Comparer les valeurs en euro de deux ensembles constitués de pièces et de billets.',
    "Déterminer la valeur en euro et centime d'euro d'un ensemble constitué de pièces et de billets.",
    "Constituer avec des euros et des centimes d'euro une somme d'argent d'une valeur donnée.",
    ['Simuler des achats en manipulant des pièces et des billets fictifs. Rendre la monnaie.', 'marchande achats rendre la monnaie'],
    ["Connaitre le sens de l'écriture à virgule d'une somme d'argent.", 'écriture à virgule prix'],
  ]},
  { niveau: 'CE1', domaine: GM, code: 'TE', sousDomaine: 'Le repérage dans le temps et les durées', items: [
    ["Lire l'heure sur une horloge à aiguilles (lorsque l'heure est donnée en heures entières, en heures et demi-heure ou en heures et quarts d'heure).", "lire l'heure horloge demi-heure quart d'heure"],
    "Positionner les aiguilles d'une horloge correspondant à une heure donnée en heures entières, en heures et demi-heure ou en heures et quart d'heure.",
    "Connaitre, utiliser et distinguer les heures du matin et celles de l'après-midi.",
    ['Connaitre les unités de mesure de durée, heure et minute, et les symboles associés (h et min).', 'durées heures minutes'],
    ["Comparer et mesurer des durées écoulées entre deux instants affichés sur une horloge (pour des intervalles de temps situés dans une même journée, avec des heures données en heures entières, en heures et demi-heure ou en heures et quarts d'heure).", 'durée écoulée calculer une durée'],
  ]},
  { niveau: 'CE1', domaine: EG, code: 'SO', sousDomaine: 'Les solides', verif: true, items: [
    ['Reconnaitre les solides usuels suivants : cube, boule, cône, pyramide, cylindre, pavé.', 'solides'],
    'Nommer un cube, une boule, un pavé, un cône ou une pyramide.',
    ['Décrire un cube, un pavé ou une pyramide en utilisant les termes « face », « sommet » et « arête ».', 'faces sommets arêtes'],
    "Connaitre le nombre et la nature des faces d'un cube ou d'un pavé.",
    'Construire un cube, un pavé droit ou une pyramide.',
  ]},
  { niveau: 'CE1', domaine: EG, code: 'GP', sousDomaine: 'La géométrie plane', verif: true, items: [
    'Utiliser le vocabulaire géométrique approprié.',
    ['Reconnaitre, nommer et décrire un cercle, un carré, un rectangle, un triangle, un triangle rectangle en utilisant le vocabulaire approprié.', 'figures planes'],
    ['Connaitre les propriétés des angles et des égalités de longueur pour les carrés et les rectangles.', 'propriétés du carré du rectangle angle droit'],
    ['Reproduire ou construire un carré, un rectangle, un triangle, un triangle rectangle et un cercle ou un assemblage de ces figures.', 'reproduction de figures construction'],
    ["Utiliser la règle pour vérifier des alignements et l'équerre pour vérifier qu'un angle est droit.", 'équerre angle droit'],
    ['Utiliser la règle graduée, l\'équerre et le compas comme instruments de tracé.', 'compas tracer'],
    'Connaitre et utiliser le code pour les angles droits.',
  ]},
  { niveau: 'CE1', domaine: EG, code: 'RE', sousDomaine: "Le repérage dans l'espace", verif: true, items: [
    'Connaitre et utiliser le vocabulaire lié aux positions relatives.',
    "Situer des personnes ou des objets les uns par rapport aux autres ou par rapport à d'autres repères dans un espace familier.",
    ["Construire et utiliser des représentations d'un espace familier pour localiser, mémoriser ou communiquer un emplacement.", 'plan maquette'],
    'Construire des assemblages de cubes et de pavés.',
    ["Comprendre, utiliser et produire une suite d'instructions qui codent un déplacement en utilisant un vocabulaire spatial précis.", 'codage programmation déplacement'],
  ]},
  { niveau: 'CE1', domaine: OGD, code: 'DO', sousDomaine: 'Organisation et gestion de données', verif: true, items: [
    ['Produire un tableau ou un diagramme en barres pour présenter des données recueillies.', 'diagramme en barres tableau enquête'],
    ["Lire et interpréter les données d'un diagramme en barres. Lire et interpréter les données d'un tableau à double entrée.", 'lire un tableau lire un graphique'],
  ]},

  // ───────────── CE2 ─────────────
  { niveau: 'CE2', domaine: NCRP, code: 'NE', sousDomaine: 'Les nombres entiers', items: [
    ['Dénombrer des collections.', 'dénombrer milliers'],
    'Construire des collections de cardinal donné.',
    ['Connaitre et utiliser les relations entre les unités de numération.', 'milliers centaines dizaines unités échanges'],
    ["Connaitre la suite écrite et la suite orale des nombres jusqu'à dix-mille.", 'grands nombres 10 000 dictée de nombres écrire en lettres'],
    ["Connaitre et utiliser diverses représentations d'un nombre et passer de l'une à l'autre.", 'décomposition'],
    ["Connaitre la valeur des chiffres en fonction de leur position dans un nombre.", 'chiffre des milliers numération'],
    ['Comparer, encadrer, intercaler des nombres entiers en utilisant les symboles (=, <, >).', 'comparer encadrer'],
    ["Ordonner des nombres dans l'ordre croissant ou décroissant.", 'ranger'],
    'Comprendre et savoir utiliser les expressions « égal à », « supérieur à », « inférieur à », « compris entre … et … ».',
    ['Savoir placer des nombres sur une demi-droite graduée.', 'droite graduée'],
  ]},
  { niveau: 'CE2', domaine: NCRP, code: 'FR', sousDomaine: 'Les fractions', items: [
    ['Savoir établir des égalités de fractions inférieures ou égales à 1.', 'fractions égales équivalentes'],
    ["Partager une unité de longueur en fractions d'unité et mesurer des longueurs non entières par rapport à cette unité.", 'bande-unité règle graduée en fractions mesurer avec des fractions'],
    ['Comparer des fractions inférieures à 1.', 'comparer fractions'],
    ['Additionner et soustraire des fractions.', 'addition soustraction de fractions'],
  ]},
  { niveau: 'CE2', domaine: NCRP, code: 'OP', sousDomaine: 'Les quatre opérations', items: [
    'Comprendre et utiliser les mots « terme », « somme » et « différence ».',
    ['Poser et effectuer des additions et des soustractions en colonnes.', 'addition posée soustraction posée technique opératoire'],
    'Comprendre et utiliser les mots « facteur », « produit » et « multiple ».',
    ['Comprendre le sens de la division et utiliser le symbole « ÷ ».', 'division partage'],
    ["Poser et effectuer des multiplications d'un nombre à deux ou trois chiffres par un nombre à un ou deux chiffres.", 'multiplication posée technique opératoire'],
  ]},
  { niveau: 'CE2', domaine: NCRP, code: 'CMF', sousDomaine: 'Calcul mental — Mémoriser des faits numériques', items: [
    ["Connaitre dans les deux sens les tables d'addition.", "tables d'addition fluence calcul mental"],
    ['Connaitre dans les deux sens les tables de multiplication.', 'tables de multiplication fluence calcul mental'],
    ['Connaitre des faits multiplicatifs usuels.', 'doubles moitiés décompositions de 60 calcul mental'],
  ]},
  { niveau: 'CE2', domaine: NCRP, code: 'CMN', sousDomaine: 'Calcul mental — Utiliser ses connaissances en numération', items: [
    ['Multiplier un nombre entier par 10 ou 100.', 'multiplier par 10 par 100 glisse-nombres calcul mental'],
  ]},
  { niveau: 'CE2', domaine: NCRP, code: 'CMP', sousDomaine: 'Calcul mental — Apprendre des procédures', items: [
    ['Ajouter 8, 9, 18, 19, 28, 29, 38 ou 39 à un nombre.', 'calcul mental ajouter 9 19 29'],
    ['Soustraire 9, 19, 29 ou 39 à un nombre.', 'calcul mental soustraire 9'],
    ['Multiplier un nombre entier par 4 ou par 8.', 'calcul mental doubler'],
    ['Multiplier un nombre inférieur à 10 par un nombre entier de dizaines.', 'calcul mental multiplication'],
    ["Calculer le produit d'un nombre compris entre 11 et 99 par un nombre inférieur à 10 en décomposant le plus grand des deux facteurs en la somme de deux nombres (propriété de distributivité de la multiplication par rapport à l'addition).", 'distributivité calcul mental'],
  ]},
  { niveau: 'CE2', domaine: NCRP, code: 'RP', sousDomaine: 'La résolution de problèmes', items: [
    ['Résoudre des problèmes additifs en une étape de types parties-tout et comparaison.', PT_IDX + ' ' + CMP_IDX],
    ['Résoudre des problèmes additifs en deux étapes.', DEUX_IDX],
    ['Résoudre des problèmes multiplicatifs en une étape.', MULT_IDX],
    ['Résoudre des problèmes mixtes en deux ou trois étapes.', MIXTE_IDX],
    ['Résoudre des problèmes de comparaison multiplicative en une étape.', 'fois plus fois moins comparaison multiplicative'],
    ['Résoudre des problèmes mettant en jeu des produits cartésiens.', 'combinaisons de combien de façons arbre tableau possibilités'],
  ]},
  { niveau: 'CE2', domaine: GM, code: 'LO', sousDomaine: 'Les longueurs', items: [
    ['Connaitre et utiliser les unités mètre, décimètre, centimètre, millimètre, kilomètre et les symboles associés (m, dm, cm, mm, km).', 'unités de longueur'],
    ['Connaitre les relations entre les unités de longueur.', 'conversions'],
    "Choisir l'unité la mieux adaptée pour exprimer une longueur.",
    'Comparer des longueurs.',
    ['Tracer un segment de longueur donnée.', 'tracer mesurer règle'],
    'Disposer de quelques longueurs de référence.',
    "Estimer la longueur d'un objet ou une distance.",
    ["Savoir ce qu'est le périmètre d'une figure plane.", 'périmètre contour'],
    'Comparer le périmètre de plusieurs polygones sans règle graduée, en utilisant un compas.',
    ["Déterminer le périmètre d'un polygone en utilisant une règle graduée.", 'calculer un périmètre'],
  ]},
  { niveau: 'CE2', domaine: GM, code: 'MA', sousDomaine: 'Les masses', items: [
    ['Connaitre et utiliser les unités gramme, kilogramme et tonne et les symboles associés (g, kg, t).', 'masses peser'],
    "Choisir l'unité la mieux adaptée pour exprimer une masse.",
    ['Connaitre les relations entre les unités de masse usuelles.', 'conversions'],
    'Comparer des masses.',
    'Disposer de quelques masses de référence.',
    "Estimer la masse d'un objet.",
  ]},
  { niveau: 'CE2', domaine: GM, code: 'CO', sousDomaine: 'Les contenances', verif: true, items: [
    ['Comparer les contenances de différents objets.', 'contenance transvasement'],
    ['Connaitre et utiliser les unités litre, décilitre et centilitre et les symboles associés (L, dL et cL).', 'litre'],
    'Savoir que 1 L est égal à 10 dL et également à 100 cL.',
  ]},
  { niveau: 'CE2', domaine: GM, code: 'MO', sousDomaine: 'La monnaie', verif: true, items: [
    ['Simuler des achats en manipulant des pièces et des billets fictifs. Rendre la monnaie.', 'marchande rendre la monnaie'],
    ['Poser et effectuer des additions de montants en euro.', 'nombres à virgule prix additions'],
    'Poser et effectuer des soustractions de montants en euro.',
  ]},
  { niveau: 'CE2', domaine: GM, code: 'TE', sousDomaine: 'Le repérage dans le temps et les durées', verif: true, items: [
    ["Lire l'heure sur une horloge à aiguilles.", "lire l'heure"],
    "Positionner les aiguilles d'une horloge correspondant à une heure donnée en heures entières ou en heures et minutes.",
    'Comparer et mesurer des durées écoulées entre deux instants affichés sur une horloge (pour des intervalles de temps situés dans une même journée).',
    ['Résoudre des problèmes à une ou deux étapes impliquant des durées.', 'problèmes de durées horaires'],
  ]},
  { niveau: 'CE2', domaine: EG, code: 'SO', sousDomaine: 'Les solides', verif: true, items: [
    'Nommer un cube, une boule, un pavé, un cône, une pyramide ou un cylindre.',
    ['Décrire un cube, un pavé ou une pyramide en utilisant les termes « face », « sommet » et « arête ».', 'faces sommets arêtes'],
    "Connaitre le nombre et la nature des faces d'un cube ou d'un pavé.",
    "Connaitre la nature des faces d'une pyramide.",
    'Construire un cube, un pavé ou une pyramide.',
    ["Construire un cube à partir d'un patron.", 'patron'],
  ]},
  { niveau: 'CE2', domaine: EG, code: 'GP', sousDomaine: 'La géométrie plane', verif: true, items: [
    'Utiliser le vocabulaire géométrique approprié.',
    ['Reconnaitre, nommer et décrire le carré, le rectangle, le triangle, le triangle rectangle et le losange.', 'figures losange'],
    'Connaitre les propriétés des angles et les égalités de longueur pour les carrés, les rectangles et les losanges.',
    ['Reproduire ou construire un carré, un rectangle, un triangle, un triangle rectangle et un cercle ou des assemblages de ces figures sur tout support (papier quadrillé ou pointé ou papier uni), avec une règle graduée, une équerre ou un compas.', 'reproduction construction compas équerre'],
    "Connaitre et utiliser le codage d'un angle droit et celui qui indique que des segments ont la même longueur.",
    ['Reconnaitre si une figure possède un ou plusieurs axes de symétrie en utilisant des pliages ou du papier calque.', 'symétrie axe'],
    ['Compléter, sur une feuille quadrillée ou pointée, une figure simple pour la rendre symétrique par rapport à un axe donné.', 'symétrie compléter une figure'],
  ]},
  { niveau: 'CE2', domaine: OGD, code: 'DO', sousDomaine: 'Organisation et gestion de données', verif: true, items: [
    'Produire un tableau ou un diagramme en barres pour présenter des données recueillies.',
    "Lire et interpréter les données d'un tableau à double entrée ou d'un diagramme en barres.",
    ["Résoudre des problèmes en utilisant les données d'un tableau à double entrée ou d'un diagramme en barres.", 'problème tableau diagramme'],
  ]},
];
