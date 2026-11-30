# TECHNICAL PLAN — architecture et livraison

## 1. Stack cible
- Vite + React + TypeScript.
- Three.js (via `three`; React Three Fiber est optionnel, seulement si justifié).
- Tailwind CSS.
- 21st.dev pour composants UI importés dans le code, sans dépendance runtime.
- Zustand ou reducer React, un seul mécanisme d'état global.
- IndexedDB via `idb` ou Dexie pour progression et sessions.
- Monaco uniquement si le poids et l'expérience tactile restent acceptables ; sinon CodeMirror ou éditeur pédagogique maison avec coloration.
- Vitest.
- Playwright si environnement disponible.

## 2. Architecture suggérée
```text
src/
  app/
    App.tsx
    routes.tsx
    providers/
  components/
    layout/
    ui/
    feedback/
  scenes/
    hub/
      HubScene.tsx
      sceneObjects.ts
      fallback/
  features/
    dashboard/
    academy/
    laboratory/
      javascript/
      json/
      api/
      agent-builder/
    cyber-range/
    simulator/
    progress/
    settings/
  content/
    curriculum/
    exercises/
    scenarios/
    quizzes/
  engine/
    agent/
    permissions/
    simulator/
    scoring/
    events/
  data/
    seed/
  lib/
    persistence/
    validation/
    time/
  styles/
  tests/
```

## 3. Modèles de données essentiels
- `UserProgress`
- `LessonProgress`
- `ExerciseAttempt`
- `SkillAssessment`
- `AgentConfig`
- `AgentTool`
- `AgentTraceEvent`
- `CyberScenario`
- `SimulatorSession`
- `SimulatorDecision`
- `SimulatorEvent`
- `SimulatorResult`

Les modèles doivent être typés et versionnés. Prévoir une migration simple du stockage local si le schéma change.

## 4. Persistance
- IndexedDB pour les données structurées.
- localStorage uniquement pour préférences simples et version du schéma.
- sauvegarde après chaque réponse importante et changement d'étape.
- export/import JSON.
- ne stocker aucune vraie clé API.
- bouton reset avec confirmation explicite.

## 5. Moteur de simulation
- état explicite : `intro`, `briefing`, `planning`, `build`, `incident`, `hardening`, `demo`, `debrief`, `completed`.
- moteur déterministe piloté par actions.
- événements déclenchés selon l'étape et les choix.
- horloge isolée avec nettoyage des intervalles.
- pause/reprise en mode entraînement.
- reprise après rechargement.
- score calculé à partir de décisions documentées.
- seed persistée pour rejouer une session.

## 6. Moteur d'agent local
Le moteur doit être déterministe, sans appel réseau :
- parse une demande ;
- sélectionne un outil parmi une liste blanche ;
- valide le schéma ;
- vérifie les permissions côté exécuteur ;
- exécute un handler local ;
- journalise chaque étape ;
- refuse tout outil inconnu ou argument invalide.

Ne pas utiliser `eval`, `new Function`, ni exécuter du code arbitraire saisi par l'utilisateur. Pour JavaScript Playground, utiliser un environnement d'exercices à réponses contrôlées, des tests de code non exécutés, ou un sandbox dédié strictement isolé si réellement nécessaire.

## 7. Sécurité
- données pédagogiques fictives ;
- aucun secret réel ;
- aucun endpoint externe nécessaire ;
- pas de collecte de données personnelles ;
- validation des entrées ;
- rendu texte non fiable échappé ;
- pas d'exécution de contenu de document ;
- aucun appel d'outil sensible sans confirmation dans les scénarios ;
- aucun code arbitraire exécuté par le simulateur.

## 8. Intégration 21st.dev
La documentation officielle indique un CLI et un MCP pour les agents de code ; le service a un quota gratuit de deux récupérations de composants par jour. Claude doit vérifier l'accès réellement disponible, demander l'approbation si une connexion ou une clé est requise, puis rechercher seulement les composants les plus structurants. Si l'intégration n'est pas accessible, poursuivre avec des composants locaux. Ne pas bloquer le build.

## 9. Phases de réalisation
### Phase 0 — Audit
Identifier état du dépôt, versions Node, gestionnaire de paquets, scripts, contraintes Codespaces/iPad.
### Phase 1 — Fondations
AppShell, tokens, routes, persistance, responsive.
### Phase 2 — Univers 3D
Hub Three.js interactif, fallback, réduction motion.
### Phase 3 — Formation
Importer les 12 jours, leçons, quiz, exercices et progression.
### Phase 4 — Laboratoire
JS/JSON/API mock et agent local à outils.
### Phase 5 — Cyber Range
5 scénarios simulés et explications.
### Phase 6 — Simulateur
4 scénarios, phases, événements, chronomètre, score, débrief.
### Phase 7 — Finition
accessibilité, iPad Safari, tests, audit visuel, build.

## 10. Vérifications
Commandes à définir dans package.json :
- `npm run dev`
- `npm run build`
- `npm run typecheck`
- `npm run test`
- `npm run lint` (si ESLint configuré)

Tests essentiels :
- progression persistante ;
- validation des exercices ;
- refus d'outil non autorisé ;
- protection des données factices ;
- transitions d'états du simulateur ;
- pause/reprise/fin de session ;
- calcul de score ;
- affichage sans WebGL ;
- affichage iPad portrait/paysage.

## 11. Optimisation du scope
Priorité absolue : formation et simulateur fonctionnels. Si le temps ou le budget de contexte est limité, simplifier les détails 3D et les effets visuels avant de sacrifier les exercices, la progression ou le simulateur.
