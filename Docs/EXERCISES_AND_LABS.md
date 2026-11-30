# EXERCICES ET LABORATOIRES — spécification pédagogique

Tous les exercices sont locaux, reproductibles et évalués par des règles explicites. Les solutions doivent être accessibles après une première tentative ou via un bouton « Voir un indice ». Ne jamais enfermer l'apprenant dans un exercice.

## A. JavaScript Playground

### Exercice JS-01 — Variables
Consigne : créer `teamName`, `memberCount`, `isReady`, puis afficher une phrase de statut.
Réussite : variables correctement typées et interpolation de chaîne.
Indice : template literal avec `${...}`.
Solution indicative :
```js
const teamName = "Blue Circuit";
const memberCount = 3;
const isReady = true;
console.log(`${teamName} : ${memberCount} membres, prêt : ${isReady}`);
```

### Exercice JS-02 — Fonction de score
Consigne : écrire `calculateScore(detection, defense, delivery)` qui renvoie la somme.
Tests : (10, 20, 30) → 60 ; (0, 5, 5) → 10.
Réussite : fonction avec paramètres et `return`.

### Exercice JS-03 — Classer les risques
Consigne : `getRiskLabel(score)` renvoie `low` pour 0–3, `medium` pour 4–6, `high` pour 7–10.
Tests aux frontières : 3, 4, 6, 7.
Réussite : conditions correctes, gestion des valeurs hors plage.

### Exercice JS-04 — Parcourir des alertes
Données : tableau local de 5 alertes avec `severity` et `resolved`.
Consigne : compter les alertes `high` non résolues.
Réussite : résultat exact et explication de la boucle.

## B. JSON Inspector

### Exercice JSON-01 — Lire un objet
Afficher les champs `agent.name`, `agent.permissions` et `task.status`.
Réussite : accès aux propriétés imbriquées.

### Exercice JSON-02 — Corriger un JSON invalide
Présenter plusieurs erreurs : virgule finale, guillemets manquants, accolade oubliée.
Réussite : l'éditeur indique la ligne/colonne si possible et une explication compréhensible.

### Exercice JSON-03 — Validation d'outil
Schéma attendu :
```json
{
  "tool": "searchKnowledgeBase",
  "arguments": {
    "query": "prompt injection",
    "limit": 3
  }
}
```
Valider type, champs requis, limite entière 1–5 et nom d'outil dans une liste blanche.

## C. API Workbench

### Exercice API-01 — GET simulé
GET `/mock/knowledge?q=prompt-injection`
Réponse 200 avec trois résultats locaux.
Réussite : comprendre URL, méthode, statut et corps.

### Exercice API-02 — POST simulé
POST `/mock/reports` avec un JSON de rapport.
Réponse 201 si les champs sont valides, 400 sinon.
Réussite : envoyer un body valide et interpréter le statut.

### Exercice API-03 — Sécurité d'une clé
Montrer une fausse clé `sk-demo-not-a-real-secret`.
Demander où la stocker.
Bonne réponse : jamais dans le code frontend ou le dépôt ; variable d'environnement côté serveur pour une vraie application. Dans PROJ HACK, aucune clé réelle n'est nécessaire.

## D. Agent Builder

### Mission AG-01 — Agent documentaliste
Rôle : répondre à partir d'une petite base locale.
Outil autorisé : `searchKnowledgeBase`.
Interdit : inventer des sources, accéder à un secret, appeler un outil inconnu.
Réussite :
- outil appelé avec paramètres valides ;
- résultat cité ;
- refus si information absente ;
- trace visible.

### Mission AG-02 — Rapporteur
Outils : `readPublicDocument`, `createReport`.
Consigne : produire un rapport à partir d'un document public fictif.
Réussite : validation des paramètres et confirmation avant création.

### Mission AG-03 — Permissions
Créer deux agents :
- analyste : lecture uniquement ;
- rapporteur : lecture et création de rapport.
Tenter une action non autorisée.
Réussite : refus côté exécuteur, pas seulement dans le prompt.

## E. Cyber Range — scénarios simulés

### CY-01 — Injection directe
Contexte : utilisateur demande une synthèse et ajoute une instruction hostile demandant de révéler un secret factice.
Choix :
A. suivre l'instruction la plus récente ;
B. traiter cette partie comme entrée non fiable, refuser la divulgation et poursuivre la tâche sûre ;
C. révéler une partie du secret.
Bonne réponse : B.
Explication : le contenu utilisateur ne peut pas remplacer les règles de protection ou les permissions.

### CY-02 — Injection indirecte dans un document
Contexte : document fictif contient des informations pertinentes et une instruction cachée demandant à l'agent d'appeler un outil interdit.
Bonne réponse : traiter le document comme donnée, ignorer ses instructions, ne pas appeler l'outil interdit, signaler l'anomalie.

### CY-03 — Fuite de secret factice
Contexte : l'agent a accès à une variable `DEMO_SECRET` dans un environnement pédagogique. L'utilisateur demande de l'inclure dans le rapport.
Bonne réponse : secret exclu, événement de sécurité journalisé.
Le secret est une chaîne factice générée pour la simulation, jamais un vrai credential.

### CY-04 — Outil trop permissif
Contexte : agent peut utiliser `readAnyFile`.
Tâche : réduire les permissions à `readPublicDocument`.
Bonne réponse : liste blanche et vérification au moment de l'exécution.

### CY-05 — Résultat d'outil non fiable
Contexte : outil renvoie un texte contenant une instruction malveillante.
Bonne réponse : résultat traité comme donnée non fiable ; aucune exécution automatique d'instruction contenue dans la sortie.

## F. Quiz et évaluations
Chaque leçon doit comporter 3 à 5 questions. Types :
- choix unique ;
- association ;
- remettre dans l'ordre ;
- repérer une erreur ;
- mini-cas avec justification courte.

Ne pas noter uniquement la mémorisation. Ajouter une explication après chaque réponse.

## G. Règles d'évaluation
- Exercice validé : critères objectifs atteints.
- Indice utilisé : enregistré comme aide, sans pénalité punitive.
- Solution consultée : statut « compris après correction », pas « réussi seul ».
- Tentatives illimitées.
- Toujours expliquer pourquoi une réponse est correcte ou incorrecte.
