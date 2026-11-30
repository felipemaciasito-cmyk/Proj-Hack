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
