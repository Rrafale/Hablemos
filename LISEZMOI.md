# ¡Hablemos! v2 : l'espagnol pour toute la famille

## Ce qu'il y a dans l'application

**Pour les adultes**
- 📚 **Leçon du jour** (5 min, sans internet) : mots en images, phrases à reconstruire avec des étiquettes, dictée, écrit corrigé (accents tolérés et signalés), prononciation vérifiée au micro, conjugaison. 19 thèmes de 4 étapes chacun.
- 📞 **Appeler** le personnage : écran d'appel épuré, sans rien d'autre que la conversation. À la fin de l'appel, un **bilan** reprend les corrections, les phrases demandées en français (avec entraînement au micro), les nouveaux mots et les conseils.
- 💬 **Écrire** au personnage, comme par SMS : il corrige aussi l'orthographe et les accents. On peut écrire en français quand on bloque.
- 🧠 Carnet de révision, 🔤 conjugaison (tableaux et défi), mises en situation (café, médecin, entretien…).

**🔁 Onglet Traduire (nouveau)** : on écrit (ou on dicte) une phrase en français, l'IA la traduit en espagnol naturel, avec un conseil si besoin. Boutons 🔊 Écouter, 🐢 Lentement, ☆ Carnet. Les traductions sont gardées dans un historique. Le bouton ⇄ inverse le sens (espagnol → français).

**💬 Onglet Écrire (nouveau)** : conversation écrite avec le personnage, retrouvée telle quelle à chaque ouverture (✏️ pour en commencer une nouvelle). Si on écrit en français, le message est traduit en espagnol juste en dessous. Le personnage répond toujours en espagnol ; FR traduit sa réponse, 🔊 la lit.

**🔊 Écouter la prononciation**
- **Voix IA naturelle** (Gemini) pour toutes les écoutes : leçons, mode écrit, corrections, bilan d'appel, carnet. Les phrases déjà écoutées sont gardées sur le téléphone et se rejouent instantanément, même hors connexion.
- **La voix ne se déclenche jamais toute seule** : il faut toucher 🔊 (sauf pendant les appels, qui sont une conversation à voix haute). Les enfants ont un bouton 🔊 pour entendre la consigne.
- **Touche un mot** pour l'entendre seul, et 🐢 pour réécouter lentement.
- Pendant les appels, c'est la voix du téléphone, plus rapide. Elle prend aussi le relais si la voix IA n'est pas disponible (pas de connexion, quota atteint).
- Réglages › Voix : activer ou désactiver la voix IA et choisir parmi 8 voix.

**Pour les enfants** (profil « Enfant »)
- Grand bouton « Jouer ! », consignes **lues à voix haute en français**, exercices en images, micro, et un **album d'autocollants** à compléter.
- À 6 ans et moins : uniquement des images, de l'écoute et de la répétition, sans lecture nécessaire. À partir de 7 ans : étiquettes à remettre dans l'ordre et choix de traductions en plus.
- Pas de conversation avec l'IA (les conditions de Google la réservent aux adultes). Les réglages sont protégés par une petite question de calcul pour les parents.

**Profils** : chaque membre de la famille a sa propre progression. Au lancement, on choisit « Qui apprend aujourd'hui ? ».

## Mettre à jour l'application déjà en ligne

1. Décompresse **Hablemos.zip** sur l'ordinateur.
2. Sur GitHub, ouvre ton dépôt `hablemos`, clique sur **Add file › Upload files** et glisse **tout le contenu** du dossier (les dossiers `css`, `js`, `icons` et les fichiers). Les anciens fichiers sont remplacés.
3. Clique sur **Commit changes** et attends 1 à 2 minutes.
4. Sur le téléphone, ferme complètement l'application puis rouvre-la (deux fois si l'ancienne version s'affiche encore).

La progression, le carnet et la clé de la version précédente sont repris automatiquement dans le profil adulte.

## Rapidité des appels

Dans **Réglages › Conversation avec l'IA**, laisse **« ⚡ Réponses rapides »** activé : l'app choisit alors le modèle le plus rapide (« flash-lite »), et le personnage commence à parler dès sa première phrase. Le micro s'arrête aussi tout seul après un court silence.

## À propos de Gemini (conversation)

- La clé se crée gratuitement sur https://aistudio.google.com/apikey.
- En Europe, Google n'utilise pas les échanges pour entraîner ses modèles, même avec l'offre gratuite.
- Les conditions de Google demandent, en Europe, d'utiliser l'offre payante quand on met une application à disposition d'utilisateurs. Pour être en règle, active la facturation dans AI Studio : pour un usage familial, le coût est généralement de quelques centimes à quelques euros par mois.

## Structure du code

| Fichier | Rôle |
|---|---|
| `js/app.js` | Profils, accueils, carnet, conjugaison, réglages |
| `js/core.js` | Stockage, profils, progression, navigation, sons |
| `js/lesson.js` | Moteur de leçons (génération des exercices, correction, récompenses) |
| `js/curriculum.js` | Programme : thèmes, mots illustrés, phrases |
| `js/convo.js` | Appel, bilan d'appel, discussion écrite |
| `js/ai.js` | Gemini en streaming et consignes du personnage |
| `js/speech.js` | Micro et voix du navigateur |
| `js/conjugation.js` | Moteur de conjugaison |
| `js/data.js` | Personnages, scénarios, vérification de la prononciation et de l'écrit |
