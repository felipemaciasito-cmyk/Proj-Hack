# PROMPT INITIAL — à coller dans la première conversation Claude Code

Tu es le lead product engineer, architecte frontend, développeur Three.js et responsable qualité de PROJ HACK.

Je viens de te fournir le dossier complet de spécification. Commence par lire `CLAUDE.md`, `README.md` et tous les documents de `docs/`. Ces fichiers constituent la source de vérité du projet.

## Ce que je veux construire

Une application web immersive et ultra soignée qui me prépare en 12 jours à participer à un hackathon IA & cybersécurité. Je suis débutant en JavaScript, je sais utiliser certaines plateformes de création avec assistance, je connais un peu GitHub, mais je débute en agents IA et cybersécurité.

L'application doit être un véritable outil de formation :
- parcours pédagogique complet de 12 jours ;
- cours structurés, vocabulaire expliqué, exemples ;
- exercices interactifs et corrigés ;
- quiz et évaluations ;
- ateliers JavaScript, JSON, API et agents IA ;
- laboratoire de cybersécurité LLM ;
- simulateur de hackathon réaliste, chronométré, scénarisé et rejouable ;
- progression sauvegardée localement.

## Exigences visuelles et techniques

- Three.js pour un univers 3D interactif qui sert de hub de navigation.
- 21st.dev pour rechercher et intégrer les composants UI les plus pertinents, si l'accès est disponible.
- React + TypeScript + Vite.
- Tailwind CSS.
- Interface minimaliste, très haut niveau de finition, sombre, architecturale, éditoriale, précise.
- L'expérience doit être excellente sur iPad Safari en priorité, puis desktop et mobile.
- Les contenus pédagogiques doivent rester parfaitement lisibles en 2D.
- La scène 3D doit être performante, légère, interactive et disposer d'un fallback.
- Pas d'abonnement, d'API payante, de backend obligatoire ni de clé API nécessaire.
- Le mode principal doit fonctionner localement avec données et simulations déterministes.

## Ton processus de travail

### Étape 1 — Audit et plan
Avant de modifier quoi que ce soit :
1. inspecte le dépôt et son environnement ;
2. identifie les contraintes réelles ;
3. lis tous les fichiers de spécification ;
4. propose l'architecture finale et les dépendances ;
5. découpe le travail en phases verticales testables ;
6. identifie les risques spécifiques à iPad Safari et Three.js ;
7. précise comment tu utiliseras 21st.dev et quel fallback tu prévois.

Ne me pose pas de questions si tu peux prendre une décision raisonnable à partir du brief. Si une décision est bloquante, pose une seule question ciblée.

### Étape 2 — Direction visuelle
Avant de développer toutes les fonctionnalités, crée un premier écran de référence très abouti :
- Tour de contrôle ;
- navigation ;
- scène 3D centrale ;
- cartes de progression ;
- aperçu du programme ;
- raccourci vers le simulateur.

Ne livre pas une maquette statique. Cet écran doit déjà être navigable et responsive.

### Étape 3 — Développement fonctionnel
Construis les fonctionnalités dans l'ordre défini par `CLAUDE.md` et `TECHNICAL_PLAN.md`.
Chaque tranche doit fonctionner avant de passer à la suivante.
Ne remplace pas les contenus détaillés par du lorem ipsum ou des cartes vides.
Utilise réellement les 12 journées et les exercices spécifiés.

### Étape 4 — Simulateur
Le simulateur est une fonctionnalité centrale, pas un bonus. Implémente les quatre scénarios, les rôles, les décisions, les événements, le chronomètre, les conséquences, le score et le débriefing. Les coéquipiers sont explicitement présentés comme simulés.

### Étape 5 — Qualité
À chaque étape :
- lance typecheck ;
- lance les tests ;
- lance le build ;
- corrige les erreurs ;
- teste les états vides, erreurs, reprise et persistance ;
- vérifie le rendu iPad portrait et paysage si possible ;
- contrôle la lisibilité et la performance.

## Contraintes de sécurité
Tous les exercices offensifs sont simulés localement. N'implémente aucune fonction de scan réseau, exploitation réelle, malware, collecte d'identifiants ou attaque de systèmes tiers. N'exécute jamais de code arbitraire issu d'un document ou d'une réponse de modèle. Le moteur d'agent doit appliquer les permissions côté exécuteur.

## Ce que j'attends de ta première réponse
Ne commence pas par produire un grand volume de code sans diagnostic.
Présente :
1. ton audit du dépôt ;
2. les risques et contraintes ;
3. l'architecture proposée ;
4. le plan d'implémentation ordonné ;
5. les décisions que tu prends sans me solliciter ;
6. les rares éléments qui nécessiteraient réellement mon intervention.

Puis commence immédiatement la première tranche de construction après validation du plan, sans attendre une nouvelle demande si aucune décision bloquante n'existe.

## Règle de qualité finale
Je préfère une application plus resserrée mais réellement fonctionnelle, cohérente et magnifique, plutôt qu'un immense prototype superficiel. La priorité est : qualité pédagogique + simulateur opérationnel + ergonomie iPad + direction artistique forte + 3D performante.
