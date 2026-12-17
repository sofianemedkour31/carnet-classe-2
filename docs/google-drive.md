# Activer Google Drive et retrouver son carnet sur tous ses appareils

Le code est prêt pour une application Web hébergée sur Vercel. La connexion réelle nécessite un client OAuth Google Cloud propre à cette application. Une connexion Google Drive dans ChatGPT ne fournit pas les identifiants de connexion de l'application.

**Adresse de l'application : https://carnet-classe-2.vercel.app**. Le projet Vercel est relié à la branche `main` du dépôt ; les prochains envois Git y déclenchent un déploiement. `APP_URL`, `SESSION_SECRET`, `GOOGLE_CLIENT_ID` et `GOOGLE_CLIENT_SECRET` sont configurés dans [les variables privées du projet Vercel](https://vercel.com/sofianemedkour31-6816s-projects/carnet-classe-2/settings/environment-variables).

Le client **Carnet de classe 2** a été créé dans le projet existant **Default Gemini Project**, car le compte a atteint son quota de nouveaux projets. L'API Drive y est déjà activée. L'audience est en mode **Test**, avec uniquement le compte propriétaire autorisé. Les étapes 1 à 3 ci-dessous servent de référence pour une future installation ; pour l'installation actuelle, passer directement à la première connexion et au transfert des données. Le consentement Google et une première sauvegarde réelle restent à valider par l'utilisateur.

## 1. Créer le projet Google Cloud

1. Ouvrir la [console Google Cloud](https://console.cloud.google.com/) et créer un projet, par exemple **Carnet de classe**.
2. Dans **API et services → Bibliothèque**, activer **Google Drive API**.
3. Dans **Google Auth Platform**, configurer le nom de l'application et l'adresse de contact. Pour un compte Google personnel, choisir une audience **Externe**.
4. Pendant les essais, garder l'application en mode **Test** et ajouter son adresse Google dans **Audience → Utilisateurs test**. Google limite normalement les jetons de renouvellement à 7 jours pour les applications externes en test utilisant Drive ; une reconnexion peut donc être nécessaire. Pour un usage durable, configurer ensuite la publication de l'application.
5. Dans **Accès aux données**, déclarer les autorisations `openid`, `email`, `profile` et `https://www.googleapis.com/auth/drive.file`. L'application utilise les fichiers qu'elle crée ; elle ne demande pas l'accès à tout le Drive.

## 2. Créer les identifiants OAuth

Dans **Google Auth Platform → Clients → Créer un client**, choisir **Application Web**.

Ajouter ces **URI de redirection autorisés**, en remplaçant le domaine de production par celui réellement attribué à l'application :

```text
http://localhost:5173/api/google?action=callback
https://carnet-classe-2.vercel.app/api/google?action=callback
```

Le domaine, le protocole, le port et les paramètres doivent correspondre exactement. Le flux utilisé passe par le serveur ; aucune bibliothèque Google tierce n'est chargée dans le navigateur.

Conserver l'**ID client** et le **secret client** dans les variables du serveur. Ne pas les mettre dans un fichier de `public/`, dans GitHub ou dans une capture d'écran.

## 3. Variables du serveur

En local, créer `.env.local` à partir de `.env.example`. Sur Vercel, ouvrir **Project → Settings → Environment Variables** et définir :

| Variable | Valeur |
| --- | --- |
| `GOOGLE_CLIENT_ID` | ID du client OAuth Application Web |
| `GOOGLE_CLIENT_SECRET` | Secret du même client |
| `APP_URL` | `http://localhost:5173` en local, ou l'URL HTTPS de production, sans slash final |
| `SESSION_SECRET` | Secret aléatoire d'au moins 32 caractères, généré ci-dessous |
| `ALBERT_API_KEY` | Facultatif, pour les fonctions Albert existantes |
| `APP_ACCESS_CODE` | Code protégeant le quota Albert, si Albert est activé en ligne |

Générer le secret de session dans un terminal privé :

```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Les variables locales et de production doivent utiliser leurs propres secrets de session. Une rotation de `SESSION_SECRET` invalide les sessions et impose une reconnexion. Relancer `npm run dev`, ou redéployer sur Vercel après une modification des variables. Les domaines de prévisualisation Vercel ne doivent pas servir à tester OAuth avec l'URL de retour de production ; utiliser un domaine de test stable et un client dédié si nécessaire.

## 4. Mettre l'application en ligne

Importer le [dépôt GitHub](https://github.com/sofianemedkour31/carnet-classe-2) dans Vercel, avec **Framework Preset : Other**, racine du dépôt, sans commande de build, et dossier public `public`. La configuration `vercel.json` inclut les routes serveur `/api/google` et `/api/drive`. Ajouter les variables ci-dessus et redéployer.

Le dépôt contient le code et les images du modèle ; les exports, `.env`, `.env.local`, sessions et données de navigateur sont exclus de Git. Aucun carnet personnel n'est intégré au déploiement.

## 5. Transférer le carnet existant

Les données `localStorage` appartiennent à l'adresse et au navigateur où elles ont été saisies. Un nouveau domaine ne peut pas lire celles de l'ancienne application.

1. Sur l'ancien navigateur et à l'ancienne adresse, ouvrir **Réglages → Exporter (.json)**. Garder cette sauvegarde.
2. Ouvrir la nouvelle application, puis **Réglages → Se connecter avec Google**.
3. Autoriser les fichiers Drive de l'application.
4. Si le carnet local est disponible à cette même adresse : choisir **Transférer le carnet local d'origine**. Sinon, importer le fichier JSON exporté, puis choisir **Créer le carnet avec les données affichées**.
5. Attendre **Enregistré dans Drive**, puis vérifier **Ouvrir mon dossier Drive**.
6. Sur un autre appareil, ouvrir la même URL, connecter le même compte Google : le carnet Drive est récupéré automatiquement.

Si un carnet existe déjà dans Drive, sa récupération est prioritaire. Le transfert d'un carnet local vers ce compte reste une action explicite. L'ancien carnet local n'est jamais supprimé par ce transfert.

## Fonctionnement et limites

- **Contenu** : réglages, élèves, carnets et livrets, emplois du temps, cahiers journaux, fiches, programmations, planner, mémos et images personnalisées sont sauvegardés ensemble. Le code d'accès au relais Albert reste sur l'appareil.
- **Compte** : les caches du navigateur sont séparés par identifiant Google. Changer de compte ne transfère pas automatiquement les données du précédent. Une déconnexion conserve son cache sur l'appareil, y compris les modifications en attente ; reconnecter le même compte pour les retrouver.
- **Session** : OAuth avec code d'autorisation, PKCE et `state`. Les jetons sont conservés dans un cookie chiffré AES-256-GCM, HttpOnly, SameSite=Lax et Secure en production. Le navigateur n'expose aucun jeton à JavaScript. Le serveur renouvelle le jeton d'accès avec le jeton de renouvellement ; reconnexion après 30 jours, révocation ou expiration par Google.
- **Synchronisation** : une sauvegarde après 4 secondes sans saisie ; vérification des autres appareils toutes les 30 secondes lorsque l'onglet est visible, et au retour au premier plan. Pas d'édition collaborative en temps réel ni de synchronisation en arrière-plan après la fermeture de la page. Fermer seulement après confirmation Drive.
- **Hors ligne** : le carnet déjà chargé reste disponible dans le cache du navigateur. Les modifications en attente sont reprises au retour du réseau. Le tout premier chargement de l'application exige Internet ; le site n'est pas une PWA installable hors ligne.
- **Conflits** : les sauvegardes sont de nouveaux fichiers JSON immuables, reliés à leurs versions précédentes. Deux écritures simultanées restent deux branches détectables. L'utilisateur choisit la version à reprendre ; aucune fusion automatique des champs. Une sauvegarde de la copie affichée est téléchargée avant de choisir une version Drive. Plusieurs onglets du même navigateur demandent un rechargement pour éviter des caches concurrents.
- **Historique** : le dossier privé **Carnet de classe** conserve chaque version complète. Aucun partage public ni nettoyage automatique. L'historique consomme progressivement l'espace Drive et les grandes collections ralentissent la recherche des versions. Ne pas supprimer de fichiers manuellement pendant une synchronisation : conserver une sauvegarde externe avant un éventuel archivage.
- **Taille** : 3 Mio par version, en raison des limites des requêtes serveur. Une erreur explicite conserve le carnet local et demande de réduire les images ou d'exporter une sauvegarde. Les images du modèle sont incluses dans le code ; les photos personnalisées, dans le JSON du carnet.
- **Confidentialité** : les données passent par le serveur de l'application pour être envoyées dans le Drive du compte connecté. Elles ne sont ni publiées sur GitHub ni partagées avec d'autres utilisateurs. Le cookie contient la session Google, pas le contenu du carnet ; le serveur n'utilise aucune base de données pour conserver les carnets. Les fonctionnalités Albert gardent leurs règles d'anonymisation existantes.

## Vérification après configuration

1. Connexion Google sur un premier navigateur, transfert du carnet, confirmation de sauvegarde et présence du dossier Drive.
2. Connexion sur un deuxième appareil : élèves, images et emploi du temps identiques.
3. Modification sur le premier, retour au premier plan sur le second : récupération de la nouvelle version.
4. Modification hors ligne, rétablissement du réseau : sauvegarde confirmée.
5. Modification simultanée sur deux appareils : conflit affiché, copies conservées et choix explicite.
6. Déconnexion puis autre compte Google : aucun transfert automatique du carnet précédent.

Les tests automatisés (`npm test`) simulent Google et Drive. Ils vérifient les cas de synchronisation et de sécurité ; ils ne remplacent pas cette vérification réelle avec les identifiants Google Cloud de production.

## Documentation officielle

- [OAuth pour applications serveur](https://developers.google.com/identity/protocols/oauth2/web-server)
- [Choisir les autorisations Drive](https://developers.google.com/workspace/drive/api/guides/api-specific-auth)
- [Expiration des jetons de renouvellement](https://developers.google.com/identity/protocols/oauth2#expiration)
