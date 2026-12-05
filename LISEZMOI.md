# ¡Hablemos! : apprendre l'espagnol en parlant

Une application pour téléphone (iPhone ou Android) qui permet de discuter à voix haute avec un personnage hispanophone : Lucía (Madrid), Mateo (Séville) ou Valentina (Mexico).

- **Mode appel mains libres** : on parle, le personnage répond à voix haute, puis l'application réécoute automatiquement. C'est comme un vrai coup de fil.
- **Bouton 🇫🇷 Aide** : on dit sa phrase en français, le personnage donne la tournure espagnole, puis on la répète et on reçoit un score de prononciation mot par mot.
- **Corrections douces** : le personnage reformule naturellement, et une fiche explique l'erreur en français (conjugaison, ser/estar, genre…).
- **Conseils** de prononciation, de conjugaison et de culture, en cours de conversation.
- **Mémoire** : le personnage se souvient de ce qu'on lui a raconté d'une fois sur l'autre.
- **Carnet automatique** : les mots nouveaux, les corrections et les phrases demandées s'y ajoutent tout seuls. On les révise à voix haute, à intervalles espacés.
- **Conjugaison** : tableaux de 7 temps (formes irrégulières en couleur, écoute audio) et défi chronométré. Fonctionne hors ligne.
- **12 mises en situation** : café, restaurant, médecin, entretien d'embauche, raconter ses vacances, débat…
- **Motivation** : objectif quotidien, série de jours, niveaux et points d'expérience.

## Coût : 0 €

- La voix (écoute et parole) utilise les fonctions intégrées au téléphone.
- Le « cerveau » du personnage passe par l'offre gratuite de Gemini (Google AI Studio). Pas besoin de carte bancaire.
- L'hébergement sur GitHub Pages est gratuit.
- Toutes les données (carnet, progression, clé) restent sur le téléphone.

À savoir : l'offre gratuite de Google a des quotas, largement suffisants pour une personne. Si un quota est atteint, l'application bascule toute seule sur un autre modèle gratuit. Avec cette offre, Google peut utiliser les échanges pour améliorer ses services : mieux vaut ne pas y confier d'informations sensibles.

---

## Mettre l'application en ligne (une fois, environ 10 minutes, depuis un ordinateur)

Le micro ne fonctionne que sur un site sécurisé (https). Le plus simple et gratuit : **GitHub Pages**.

1. Crée un compte gratuit sur https://github.com.
2. Clique sur **New repository** (en haut à droite, sur « + »). Nom : `hablemos`, coche **Public**, puis **Create repository**.
3. Sur la page du dépôt, clique sur **uploading an existing file**. Glisse **tout le contenu** du dossier `hablemos` (les fichiers `index.html`, `sw.js`, `manifest.webmanifest` et les dossiers `css`, `js`, `icons`), puis clique sur **Commit changes**.
4. Va dans **Settings › Pages**. Sous « Branch », choisis `main` et `/ (root)`, puis **Save**.
5. Après 1 ou 2 minutes, l'adresse s'affiche : `https://TON-PSEUDO.github.io/hablemos/`

Autre option tout aussi gratuite : https://app.netlify.com/drop (glisser-déposer le dossier, après création d'un compte).

## L'installer sur le téléphone de ta femme

- **iPhone** : ouvre l'adresse dans **Safari**, puis appuie sur le bouton Partager › **Sur l'écran d'accueil**.
- **Android** : ouvre l'adresse dans **Chrome**, puis menu ⋮ › **Installer l'application** (ou « Ajouter à l'écran d'accueil »).

Au premier lancement : son prénom, son niveau, le choix du personnage, puis la clé gratuite. L'application explique comment l'obtenir sur https://aistudio.google.com/apikey : on se connecte avec un compte Google, on appuie sur « Create API key », on copie et on colle. Il faut ensuite autoriser le micro quand le téléphone le demande.

## Conseils pour une voix plus naturelle

- **iPhone** : Réglages › Accessibilité › Contenu énoncé › Voix › Espagnol, puis télécharge une voix « Améliorée » ou « Premium » (par exemple Mónica). Choisis-la ensuite dans les réglages de l'app.
- **Android** : installe ou mets à jour « Services vocaux de Google » et télécharge la voix espagnole.

## Mettre à jour l'application

Remplace les fichiers sur GitHub (Add file › Upload files). Le téléphone récupère la nouvelle version à la prochaine ouverture. La progression n'est pas touchée.

## Sauvegarde

Réglages › **Sauvegarder** crée un fichier de sauvegarde, qu'on peut **Restaurer** sur un autre téléphone (le carnet, la progression et la mémoire du personnage sont conservés).

---

### Structure du code (pour la suite avec Claude Code)

| Fichier | Rôle |
|---|---|
| `js/app.js` | Écrans, conversation, carnet, révision, conjugaison, réglages |
| `js/ai.js` | Appel à Gemini, choix automatique du modèle, consignes du personnage |
| `js/speech.js` | Reconnaissance vocale et synthèse vocale du navigateur |
| `js/conjugation.js` | Moteur de conjugaison (réguliers, diphtongues, irréguliers, 7 temps) |
| `js/data.js` | Personnages, scénarios, niveaux, verbes, conseils de prononciation |
| `css/style.css` | Design |
| `sw.js`, `manifest.webmanifest` | Installation sur l'écran d'accueil et fonctionnement hors ligne |

Pas de dépendance ni d'étape de compilation : ce sont des fichiers statiques. Pour tester sur ordinateur : `python3 -m http.server`, puis ouvrir http://localhost:8000 dans Chrome.
