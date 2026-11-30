# PROJ HACK — instructions projet pour Claude Code

## Mission
Construire PROJ HACK, une application web de formation immersive en développement IA, agents et cybersécurité, avec un simulateur de hackathon. Le dossier `docs/` est la spécification produit de référence.

## Avant de coder
1. Lire intégralement `README.md` et tous les documents de `docs/`.
2. Auditer le dépôt et son environnement avant toute modification.
3. Résumer l'architecture proposée, les risques, les dépendances et les étapes.
4. Signaler les incompatibilités réelles avant de contourner les exigences.
5. Ne pas remplacer la spécification par une maquette statique.

## Principes non négociables
- Application réellement fonctionnelle, pas seulement visuelle.
- iPad Safari comme cible prioritaire ; desktop et mobile doivent rester utilisables.
- Three.js doit alimenter une vraie scène 3D interactive. La 3D doit améliorer l'orientation et la compréhension, pas ralentir l'apprentissage.
- Utiliser 21st.dev (21st, anciennement Magic MCP) pour rechercher/intégrer des composants utiles si l'accès est configuré. Ne pas inventer de package ou d'API 21st. En cas d'indisponibilité, construire des composants locaux cohérents sans bloquer le projet.
- Conserver une interface 2D très lisible, minimaliste, précise et accessible.
- Aucun abonnement, serveur, API payante ou clé secrète ne doit être nécessaire au fonctionnement principal.
- Sauvegarder progression, réponses, scores et paramètres localement.
- Tous les exercices et simulations doivent avoir un mode local déterministe.
- Pas d'attaque réelle : environnement cyber pédagogique simulé uniquement.
- Ne jamais exposer de secrets côté client.
- Prévoir les états chargement, erreur, vide, terminé et reprise.
- Préserver le respect des préférences visuelles du document DESIGN_SYSTEM.

## Architecture souhaitée
- React + TypeScript + Vite.
- Three.js pour le rendu 3D.
- React Three Fiber seulement si cela réduit réellement la complexité ; le moteur reste Three.js.
- Tailwind CSS pour les styles.
- 21st.dev pour certains composants UI, avec fallback local.
- Zustand ou Context + reducer pour l'état global (choisir une seule approche).
- IndexedDB via une petite couche de persistance (Dexie ou idb) ; localStorage uniquement pour préférences simples.
- Monaco Editor ou éditeur léger avec coloration, selon les contraintes de poids et de compatibilité iPad.
- Vitest pour tests unitaires et Playwright si l'environnement le permet.
- Éviter les dépendances redondantes.

## Méthode de travail
- Construire par tranches verticales fonctionnelles.
- Après chaque tranche : lancer typecheck, lint et build ; corriger les erreurs.
- Ne pas déclarer une fonctionnalité terminée si elle n'est pas testée.
- Garder les données pédagogiques séparées du rendu UI.
- Utiliser des types stricts et des composants réutilisables.
- Ne pas ajouter de backend sans nécessité démontrée.
- Documenter les commandes réellement disponibles dans le dépôt.
- Ne pas supprimer de fichiers existants sans expliquer pourquoi.

## Ordre de livraison
1. Socle applicatif, navigation, tokens et persistance.
2. Tour de contrôle / accueil et scène Three.js.
3. Academy : parcours, leçons, exercices, validation.
4. Laboratory : JSON, API mock, agent à outils simulé.
5. Cyber Range : attaques et défenses simulées.
6. Hackathon Simulator : scénarios, temps, événements, décisions et scoring.
7. Profil, progression, débriefing et réglages.
8. Optimisation iPad, accessibilité, tests et audit visuel.

## Règle de vérité
Si une fonctionnalité est partiellement simulée, l'indiquer clairement dans l'interface et dans la documentation. Ne jamais faire croire qu'un appel API réel, une attaque réelle ou une action externe a eu lieu quand ce n'est pas le cas.
