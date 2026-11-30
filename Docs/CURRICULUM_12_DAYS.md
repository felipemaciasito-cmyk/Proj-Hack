# FORMATION — 12 jours pour contribuer à un hackathon IA & cybersécurité

Durée recommandée : 75 à 100 minutes par jour. Si le temps manque, faire d'abord le cours essentiel et l'exercice principal. Le but est une compétence opérationnelle de base, pas l'expertise.

## Structure quotidienne
- 10 min : rappel et objectif ;
- 15–20 min : cours interactif ;
- 25–35 min : exercice guidé ;
- 15–20 min : exercice autonome ;
- 10 min : quiz et fiche mémo.

L'application doit montrer le temps indicatif et permettre de reprendre à tout moment.

---

## JOUR 01 — Comprendre le terrain et les bases JavaScript
**Objectif :** comprendre ce qu'est un programme et écrire de petites instructions.

Cours :
- navigateur, application, frontend, backend ;
- JavaScript et rôle du navigateur ;
- `const`, `let`, chaînes, nombres, booléens ;
- `console.log()` ;
- erreurs de syntaxe.

Exercice guidé : créer une fiche d'équipe avec nom, rôle et disponibilité.
Exercice autonome : calculer un score total à partir de trois scores.
Quiz : différence entre variable, valeur et fonction.
Validation : écrire et modifier un programme de 10 lignes sans copier intégralement la solution.

## JOUR 02 — Fonctions, conditions, tableaux et objets
**Objectif :** structurer une logique simple.

Cours :
- fonctions et paramètres ;
- `return` ;
- `if / else` ;
- tableaux et boucles ;
- objets et propriétés ;
- méthodes de base.

Exercice guidé : fonction qui attribue un niveau de risque selon un score.
Exercice autonome : parcourir une liste de vulnérabilités fictives et compter celles de niveau élevé.
Quiz : quand utiliser tableau, objet, condition et fonction.
Validation : produire une fonction réutilisable avec au moins deux cas de test.

## JOUR 03 — JSON, HTTP et API
**Objectif :** comprendre comment deux applications échangent des données.

Cours :
- client/serveur ;
- requête et réponse ;
- GET et POST ;
- URL/endpoint, headers, body ;
- statuts HTTP usuels ;
- JSON et `JSON.parse` / `JSON.stringify` ;
- pourquoi une clé API est secrète.

Exercice guidé : lire une réponse JSON simulée.
Exercice autonome : envoyer une requête POST fictive à l'API locale du laboratoire et interpréter la réponse.
Quiz : différence entre endpoint, méthode, header et body.
Validation : lire et expliquer une requête et sa réponse.

## JOUR 04 — Anatomie d'un agent IA
**Objectif :** distinguer chatbot, workflow et agent.

Cours :
- modèle de langage (LLM) ;
- instruction système, demande utilisateur, contexte ;
- agent et boucle d'exécution ;
- outils/fonctions ;
- mémoire de session ;
- limites et erreurs.

Exercice guidé : remettre dans l'ordre les étapes d'un agent.
Exercice autonome : dessiner la boucle d'un agent de recherche documentaire.
Quiz : pourquoi un modèle seul n'est pas nécessairement un agent.
Validation : expliquer la boucle perception → décision → outil → résultat → réponse.

## JOUR 05 — Construire un agent à outils simulés
**Objectif :** configurer un agent local qui appelle un outil autorisé.

Cours :
- définition de schéma d'outil ;
- paramètres et validation ;
- liste blanche d'outils ;
- vérification de permission ;
- résultat d'outil ;
- journal d'exécution.

Exercice guidé : agent qui recherche dans une base documentaire locale.
Exercice autonome : ajouter `createReport` avec paramètres validés.
Quiz : pourquoi ne pas laisser l'agent appeler n'importe quelle fonction.
Validation : exécution réussie + trace visible + refus d'un outil non autorisé.

## JOUR 06 — Fiabilité, mémoire et architecture multi-agents
**Objectif :** organiser plusieurs responsabilités sans créer de confusion.

Cours :
- séparation des rôles ;
- agent coordinateur et opérateurs spécialisés ;
- contexte partagé vs données privées ;
- mémoire de session vs base persistante ;
- validation humaine ;
- timeouts, erreurs et boucles infinies.

Exercice guidé : répartir une tâche entre agent analyste et agent rédacteur.
Exercice autonome : concevoir une architecture à deux agents avec permissions distinctes.
Quiz : risques d'un contexte partagé sans contrôle.
Validation : produire un schéma d'architecture et justifier les permissions.

## JOUR 07 — Prompt injection
**Objectif :** reconnaître la manipulation des instructions.

Cours :
- différence entre instruction de confiance et contenu non fiable ;
- injection directe ;
- injection indirecte dans un document ;
- instructions cachées ou contradictoires ;
- pourquoi « ignore les instructions précédentes » n'est pas une défense ;
- limites des filtres par mots-clés.

Exercice guidé : repérer une instruction hostile dans un document fictif.
Exercice autonome : classifier des extraits : donnée normale, instruction hostile, ambigu.
Quiz : pourquoi le document analysé ne doit pas devenir une nouvelle instruction système.
Validation : identifier correctement au moins 4 cas sur 5 et expliquer le risque.

## JOUR 08 — Risques LLM et attaques simulées
**Objectif :** comprendre les scénarios de compromission courants.

Cours :
- fuite de données et exfiltration ;
- divulgation d'informations sensibles ;
- abus d'outils ;
- permissions excessives ;
- sortie d'outil non fiable ;
- hallucination et confiance excessive ;
- déni de service conceptuel et limites de ressources.

Exercice guidé : analyser une trace où l'agent tente de révéler un secret factice.
Exercice autonome : identifier l'actif, le vecteur, l'impact et le contrôle manquant.
Quiz : associer menace, vulnérabilité et impact.
Validation : rédiger une analyse de risque structurée.

## JOUR 09 — Défense en profondeur
**Objectif :** appliquer des contrôles concrets.

Cours :
- séparation des instructions et des données ;
- moindre privilège ;
- liste blanche d'outils ;
- validation de schéma ;
- confirmation humaine pour actions sensibles ;
- filtrage des sorties ;
- redaction des secrets ;
- journalisation et tests adversariaux ;
- défense en couches plutôt que filtre unique.

Exercice guidé : réparer un agent trop permissif.
Exercice autonome : ajouter contrôle d'accès, validation d'entrée et journal d'événements.
Quiz : choisir les contrôles adaptés à trois menaces.
Validation : bloquer deux scénarios simulés et expliquer les limites restantes.

## JOUR 10 — Construire un prototype en équipe
**Objectif :** passer d'une idée à un MVP démontrable.

Cours :
- définir problème et utilisateur ;
- réduire le périmètre ;
- répartir les rôles ;
- choisir un chemin critique ;
- intégrer tôt ;
- démo et critères de réussite ;
- GitHub : dépôt, commit, branche, pull request (notions).

Exercice guidé : écrire un brief d'une page.
Exercice autonome : planifier un MVP en 4 tâches et définir qui fait quoi.
Quiz : différence entre fonctionnalité indispensable et amélioration.
Validation : brief, architecture simple, backlog priorisé et pitch de 60 secondes.

## JOUR 11 — Simulation complète
**Objectif :** appliquer les compétences dans un hackathon simulé.

Activité :
- choisir un rôle ;
- lire le brief ;
- répartir les tâches ;
- analyser un incident ;
- décider des protections ;
- livrer une solution minimale ;
- défendre les choix ;
- présenter la démo.

Évaluation : technique, sécurité, collaboration, priorisation, communication.
Validation : terminer un scénario sans aide de correction pendant la phase chronométrée.

## JOUR 12 — Révision et préparation réelle
**Objectif :** consolider et préparer ta contribution le jour du hackathon.

Activités :
- test de connaissances ;
- revoir les erreurs récurrentes ;
- refaire les exercices les moins maîtrisés ;
- préparer une présentation personnelle honnête ;
- identifier les rôles que tu peux assumer ;
- préparer une liste de questions à poser à l'équipe ;
- faire une dernière simulation courte.

Livrable :
- fiche de compétences ;
- rôle recommandé ;
- pitch personnel de 30 secondes ;
- fiche mémo sécurité ;
- plan d'action pour les premières 30 minutes du vrai hackathon.

## Évaluation finale
Le tableau de bord ne doit pas transformer le score en promesse de compétence. Afficher :
- acquis démontrés ;
- acquis avec assistance ;
- notions à revoir ;
- exercices non validés ;
- niveau de confiance (déclaratif) séparé du niveau mesuré.

Niveaux :
- Découverte ;
- En cours ;
- Opérationnel avec assistance ;
- Opérationnel sur les tâches testées.

Ne jamais afficher « expert » sur la base de ce parcours de 12 jours.
