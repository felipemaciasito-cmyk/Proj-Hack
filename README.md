# PROJ HACK — dossier de conception

Ce dossier est le brief de référence à fournir à Claude Code pour construire une application web de préparation intensive à un hackathon IA & cybersécurité.

## Objectif

Créer en 12 jours une application immersive, très soignée et utilisable sur iPad, qui combine :
- une formation complète et progressive ;
- des ateliers de programmation guidés ;
- un laboratoire d'agents IA ;
- un cyber range pédagogique et strictement simulé ;
- un simulateur de hackathon avec scénarios, chronomètre, incidents, décisions d'équipe et débriefing ;
- un suivi de progression persistant.

Le produit doit être réellement fonctionnel. Une interface spectaculaire mais vide est un échec.

## Fichiers du dossier

| Fichier | Rôle |
|---|---|
| `CLAUDE.md` | Instructions persistantes que Claude Code doit lire pendant le projet |
| `docs/PRODUCT_SPEC.md` | Vision produit, fonctionnalités, architecture et critères d'acceptation |
| `docs/CURRICULUM_12_DAYS.md` | Formation complète jour par jour |
| `docs/EXERCISES_AND_LABS.md` | Exercices, consignes, critères de réussite et corrigés progressifs |
| `docs/HACKATHON_SIMULATOR.md` | Règles et scénarios du simulateur |
| `docs/DESIGN_SYSTEM.md` | Direction artistique, 3D, interactions et règles UI |
| `docs/TECHNICAL_PLAN.md` | Stack, architecture, données, tests et stratégie de livraison |
| `FIRST_PROMPT_FOR_CLAUDE.md` | Prompt à coller dans la première conversation Claude Code |

## Comment l'utiliser

1. Téléverser ou copier tout le dossier dans la racine du dépôt GitHub destiné à l'application.
2. Ouvrir Claude Code à la racine de ce dépôt.
3. Vérifier que `CLAUDE.md` est présent à la racine.
4. Joindre les fichiers du dossier à la première conversation si l'interface le demande, puis coller `FIRST_PROMPT_FOR_CLAUDE.md`.
5. Demander à Claude de commencer par l'audit et le plan de construction, puis d'implémenter par tranches vérifiables.

## Contraintes importantes

- Cible principale : iPad Safari, avec adaptation desktop et mobile.
- Le propriétaire du projet travaille principalement depuis iPad/iPhone, sans ordinateur personnel garanti.
- Privilégier une application front-end autonome, sans serveur payant obligatoire.
- Ne jamais exiger de clé API pour suivre la formation ou utiliser le simulateur.
- Les exercices IA et cybersécurité doivent fonctionner avec des scénarios déterministes locaux.
- Toute connexion à un vrai fournisseur IA est facultative, désactivée par défaut et protégée par un écran de configuration.
- Les exercices offensifs restent dans des simulations locales inoffensives. Aucun scan de réseau, exploit réel, vol d'identifiants, malware ou attaque contre des tiers.
- Ne pas modifier d'autres dépôts ou bibliothèques de design de l'utilisateur. Ce projet doit rester autonome.

## Définition de « terminé »

Le produit est considéré comme prêt quand un nouvel utilisateur peut :
1. ouvrir l'application sur iPad ;
2. comprendre immédiatement son objectif ;
3. suivre les 12 journées dans l'ordre ou reprendre une session ;
4. exécuter les exercices intégrés ;
5. obtenir une correction et une explication ;
6. construire et tester un agent simulé avec outils autorisés ;
7. jouer au moins trois scénarios du simulateur ;
8. terminer une simulation chronométrée et obtenir un débriefing ;
9. retrouver sa progression après actualisation ;
10. utiliser l'application sans compte, clé API ni service payant.

---

## Application — état et commandes

L'application est dans `src/`. Elle fonctionne entièrement dans le navigateur : aucun compte, serveur, clé API ni service payant.

### Commandes disponibles

| Commande | Rôle |
|---|---|
| `npm install` | Installer les dépendances |
| `npm run dev` | Serveur de développement (accessible sur le réseau local avec `--host`) |
| `npm run build` | Typecheck puis build de production dans `dist/` |
| `npm run preview` | Servir le build de production |
| `npm run typecheck` | Vérification TypeScript stricte |
| `npm run lint` | ESLint (interdit `eval` et `new Function`) |
| `npm test` | Tests Vitest (moteurs, contenus, persistance, repli 2D) |

### Utiliser l'application sur iPad

Le workflow `.github/workflows/deploy.yml` publie l'application sur GitHub Pages à chaque push sur `main`. Il faut l'activer une fois : **Settings → Pages → Source : GitHub Actions**. (À vérifier : GitHub Pages sur un dépôt privé peut nécessiter un plan payant.) L'URL publiée s'ouvre ensuite dans Safari et peut être ajoutée à l'écran d'accueil.

### Architecture

```text
src/
  app/            App, routes (HashRouter), ErrorBoundary
  components/     layout (AppShell, palette de commandes), ui (primitives, éditeur, trace), feedback
  scenes/hub/     scène Three.js (sans React Three Fiber) + plan 2D de repli
  features/       dashboard, academy, laboratory, cyber-range, simulator, progress, settings
  content/        données pédagogiques : 12 journées, labos, scénarios Cyber Range et simulateur
  engine/
    sandbox/      interpréteur JavaScript isolé (acorn, sans eval) + vérificateur d'exercices
    json/         parseur JSON à erreurs pédagogiques (ligne, colonne, explication)
    api/          API mock locale (latence simulée déterministe)
    agent/        registre d'outils, validation de schéma, exécuteur à permissions
    simulator/    machine à états déterministe, barème, débriefing
  store/          Zustand : progression (IndexedDB via idb) et préférences (localStorage)
  lib/            persistance, export/import, RNG à graine, utilitaires
```

### Ce qui est simulé (règle de vérité)

- **Modèle d'IA** : remplacé par un planificateur à règles déterministe. Aucun appel à un vrai modèle.
- **Outils d'agent, documents, secrets, emails, clients** : fictifs et locaux. `DEMO_SECRET` et `sk-demo-not-a-real-secret` ne sont pas de vrais secrets ; aucun « envoi » ne quitte l'appareil.
- **API** : serveur mock dans le navigateur ; aucune requête réseau.
- **Coéquipiers du simulateur** : profils simulés, présentés comme tels.
- **Score du simulateur** : indicateur pédagogique calculé à partir des décisions, pas une prédiction.
- **Exercices rédigés** : vérifiés par règles (longueur, notions clés), pas par une évaluation de qualité.
- **JavaScript** : exécuté par un interpréteur pédagogique couvrant un sous-ensemble du langage (pas de classes, regex, async, DOM).

### 21st.dev

L'accès MCP 21st.dev était disponible (offre gratuite : 2 récupérations de code par jour). Un composant a été récupéré et adapté : la palette de commandes (`src/components/layout/CommandPalette.tsx`, origine indiquée en tête de fichier). Les autres composants sont locaux et suivent `Docs/DESIGN_SYSTEM.md`. Aucune dépendance runtime à 21st.dev.

### Note sur le dossier de spécification

Les documents sont dans `Docs/` (avec une majuscule), alors que `CLAUDE.md` et ce README mentionnent `docs/`. Le dossier n'a pas été renommé pour ne pas modifier l'organisation choisie.
