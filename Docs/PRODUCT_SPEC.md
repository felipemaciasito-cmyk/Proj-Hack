# PRODUCT SPEC — PROJ HACK

## 1. Résumé
PROJ HACK est un environnement personnel de préparation intensive à un hackathon IA & cybersécurité. Il doit transformer un débutant accompagné en participant capable de contribuer utilement à une équipe : comprendre les bases du code, connecter une API simulée, concevoir un agent à outils, reconnaître les risques LLM et défendre un système dans un scénario contrôlé.

Le produit est un outil de formation et de simulation, pas une plateforme de cyberattaque réelle.

## 2. Utilisateur et contraintes
- Débutant en JavaScript.
- A déjà utilisé des outils no-code/low-code, GitHub et des environnements cloud avec assistance.
- Débutant en agents IA et cybersécurité LLM.
- Utilisation prioritaire sur iPad Safari.
- Budget logiciel visé : 0 €.
- Peu ou pas d'accès à un ordinateur personnel.
- Besoin d'un accompagnement très explicite, sans jargon non expliqué.
- Le contenu doit être en français, avec les termes techniques anglais affichés entre parenthèses lorsqu'ils sont utiles.

## 3. Objectif pédagogique mesurable
Au terme du parcours, l'utilisateur doit pouvoir :
1. lire et modifier un petit programme JavaScript ;
2. manipuler objets, tableaux et JSON ;
3. expliquer requête, réponse, endpoint, méthode HTTP et API key ;
4. comprendre le cycle d'un agent : perception, décision, outil, résultat, contrôle ;
5. concevoir un agent local qui utilise un outil autorisé ;
6. reconnaître prompt injection directe et indirecte ;
7. expliquer les risques de fuite de données, excès de permissions et sortie non fiable ;
8. appliquer une défense en profondeur élémentaire ;
9. collaborer avec GitHub avec assistance minimale ;
10. contribuer à une équipe sur la conception, l'intégration, les tests ou la présentation.

Ne pas promettre un niveau d'expert en 12 jours. Afficher honnêtement le niveau et les limites.

## 4. Architecture de l'expérience

### Navigation principale
- **Tour de contrôle** : vue d'ensemble, prochain objectif, temps restant, progression, accès rapide.
- **Academy** : programme 12 jours, cours, quiz, exercices, validation.
- **Laboratory** : atelier JavaScript/JSON/API/agents avec éditeur et résultats.
- **Cyber Range** : laboratoire de sécurité LLM, attaques simulées, protections et journal d'événements.
- **Hackathon Simulator** : compétition scénarisée, chronomètre, rôles d'équipe, incidents, décisions, score et débriefing.
- **Progression** : compétences, badges fonctionnels (non décoratifs), historique, lacunes.
- **Paramètres** : préférences d'affichage, réduction des animations, réinitialisation/export des données.

### Tour de contrôle
Montrer :
- Jour actuel sur 12 ;
- progression totale et par domaine ;
- prochaine leçon ;
- objectifs du jour ;
- derniers résultats ;
- raccourci « Reprendre » ;
- accès « Lancer une simulation » ;
- un aperçu 3D du laboratoire comme point d'orientation.

## 5. Academy — modèle d'une journée
Chaque journée contient :
1. objectifs précis ;
2. durée indicative ;
3. prérequis ;
4. cours en petites sections ;
5. vocabulaire expliqué ;
6. exemple commenté ;
7. exercice guidé ;
8. exercice autonome ;
9. quiz de compréhension ;
10. correction expliquée ;
11. critère de validation ;
12. fiche mémo ;
13. transfert vers une mission du simulateur.

Progression : une journée est marquée « maîtrisée » après réussite des critères essentiels, pas simplement après ouverture de la page. L'utilisateur peut refaire les exercices.

## 6. Laboratory
Ateliers :
- JavaScript Playground : variables, types, fonctions, conditions, boucles, tableaux, objets.
- JSON Inspector : éditeur, validation, erreurs compréhensibles.
- API Workbench : requêtes mock GET/POST, headers fictifs, statut, corps JSON, latence simulée.
- Agent Builder : choisir rôle, instructions, outils autorisés, limites, mémoire de session.
- Trace Viewer : visualiser les étapes d'exécution de l'agent.

Tous les outils de démonstration sont locaux et simulés. Les clés API sont des valeurs fictives dans les exercices.

### Agent Builder — boucle pédagogique
1. recevoir une demande ;
2. analyser la demande ;
3. choisir un outil dans une liste blanche ;
4. vérifier la permission ;
5. exécuter l'outil simulé ;
6. observer le résultat ;
7. produire une réponse ;
8. enregistrer une trace.

Outils simulés autorisés : `searchKnowledgeBase`, `readPublicDocument`, `summarizeText`, `createReport`. Les outils doivent renvoyer des données locales déterministes.

## 7. Cyber Range
Mode local avec cartes de scénario :
- instruction hostile dans le prompt utilisateur ;
- prompt injection indirecte dans un document ;
- tentative d'exfiltration d'un secret factice ;
- outil trop permissif ;
- sortie d'outil non fiable ;
- contournement de séparation des rôles.

Pour chaque scénario :
- objectif de l'attaquant ;
- actifs fictifs à protéger ;
- contexte et logs ;
- action à choisir ;
- conséquence simulée ;
- défense possible ;
- explication ;
- score détection / prévention / impact.

Aucun accès réseau, scan, exploit, malware ou cible externe.

## 8. Simulateur de hackathon
Voir `HACKATHON_SIMULATOR.md`. Doit être un vrai parcours interactif, pas une vidéo ni un écran de score statique.

## 9. Progression et persistance
Stocker localement :
- journée active ;
- leçons terminées ;
- réponses aux exercices ;
- résultats des quiz ;
- compétences ;
- scénarios terminés ;
- meilleurs scores ;
- préférences ;
- historique des sessions.

Prévoir export/import JSON des données utilisateur et bouton de remise à zéro avec confirmation. Aucune donnée personnelle inutile.

## 10. Accessibilité et ergonomie
- Fonctionnement sur iPad Safari en portrait et paysage.
- Cibles tactiles confortables (minimum visé 44 px).
- Texte lisible, contraste suffisant.
- Clavier virtuel pris en compte.
- Ne pas dépendre du hover.
- Contrôles 3D alternatifs en 2D.
- Respect `prefers-reduced-motion`.
- Mode faible performance : scène 3D simplifiée ou image de remplacement.
- Aucun texte important intégré uniquement dans une texture 3D.

## 11. Hors périmètre
- Authentification obligatoire.
- Classement public ou compétition en ligne.
- Appels réels à des modèles IA obligatoires.
- Backend payant.
- Attaques réelles ou outils offensifs contre des systèmes tiers.
- Certification professionnelle.
- Promesse de gagner le hackathon.

## 12. Critères d'acceptation
- Navigation complète sans liens morts.
- Chaque journée contient cours, exercice, quiz et correction.
- Les exercices peuvent être soumis et évalués.
- Les résultats persistent après rechargement.
- Au moins 3 scénarios complets du simulateur.
- Le simulateur comprend chronomètre, décisions, événements, score et débriefing.
- Agent local à outils fonctionne et journalise ses étapes.
- Scène Three.js interactive, avec fallback et option réduire les animations.
- Les composants UI restent cohérents et accessibles.
- `npm run build` et `npm run typecheck` passent.
- Pas de clé API requise.
