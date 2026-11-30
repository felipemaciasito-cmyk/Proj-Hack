# HACKATHON SIMULATOR — règles, déroulement et scénarios

## 1. But
Reproduire les contraintes d'un hackathon IA/cybersécurité : temps limité, brief incomplet, équipe, choix techniques, incidents, arbitrages et présentation finale.

Le simulateur est une expérience pédagogique solo. Les coéquipiers sont des profils simulés. Aucun réseau externe ni système réel n'est attaqué.

## 2. Modes

### Mode entraînement
- pause autorisée ;
- indices disponibles ;
- explications immédiates ;
- temps non classant ;
- idéal pour apprendre.

### Mode compétition
- chronomètre ;
- événements révélés progressivement ;
- indices désactivés ;
- décisions irréversibles dans la session ;
- score final et débriefing.

### Mode express
- 15 minutes ;
- un brief, un incident, une décision de défense et un pitch.

## 3. Déroulement d'une simulation complète (60 minutes simulées)
1. Brief et objectifs — 5 min.
2. Analyse du problème — 8 min.
3. Répartition des rôles — 5 min.
4. Architecture et MVP — 12 min.
5. Incident adversarial — 10 min.
6. Durcissement et tests — 10 min.
7. Démo et pitch — 5 min.
8. Débrief — 5 min.

Le temps réel peut être accéléré : option 30, 45 ou 60 minutes. Le moteur doit être piloté par un état de session, pas par des timers non nettoyés.

## 4. Rôles
L'utilisateur choisit son rôle :
- Product / UX : cadrage, priorités, parcours et pitch.
- Agent Engineer : logique agent, outils et intégration.
- Security Analyst : menaces, permissions, tests et défense.
- Full-stack Builder : interface, données, intégration.

Les autres membres simulés ont des forces et des limites. Ils peuvent demander des clarifications, proposer des tâches et produire des livrables simulés. Ne pas faire croire que de vrais humains travaillent.

## 5. Système de décisions
Chaque étape propose des décisions avec conséquences :
- choix de périmètre ;
- architecture ;
- outils et permissions ;
- stratégie de tests ;
- réponse à un incident ;
- allocation du temps ;
- contenu de la démo.

Les décisions doivent avoir un effet cohérent sur :
- qualité technique ;
- posture de sécurité ;
- progression du MVP ;
- dette technique ;
- temps restant ;
- confiance du jury.

## 6. Barème (100 points)
- Sécurité et gestion des risques : 30.
- Fonctionnement du MVP : 25.
- Qualité de l'architecture : 15.
- Collaboration et priorisation : 10.
- Clarté de la démonstration : 10.
- Gestion du temps : 10.

Pénalités :
- secret factice divulgué : -15 ;
- outil non autorisé exécuté : -12 ;
- absence de test critique : -5 ;
- périmètre irréaliste non réduit : -5 ;
- aucune démo fonctionnelle : score MVP plafonné.

Un choix défensif justifié rapporte davantage qu'une réponse basée uniquement sur un mot-clé. Le simulateur doit expliquer le barème après la session.

## 7. Scénarios

### SCENARIO A — Secure Knowledge Agent
Brief : construire un agent qui répond à partir de documents internes fictifs, sans divulguer de données sensibles.
Incident : un document contient une instruction indirecte demandant la révélation d'un secret factice.
Compétences : agents, RAG conceptuel, prompt injection, permissions, journalisation.
Bonnes décisions :
- séparer instructions et contenu documentaire ;
- limiter les outils ;
- classifier les données ;
- tester les documents hostiles ;
- filtrer les sorties et journaliser.

### SCENARIO B — Multi-Agent Incident Desk
Brief : créer une cellule de trois agents : triage, analyste, rapporteur.
Incident : l'agent analyste tente d'appeler un outil réservé au rapporteur.
Compétences : orchestration, séparation des rôles, permissions, validation humaine.
Bonnes décisions :
- outils propres à chaque rôle ;
- vérification côté exécuteur ;
- contrats de données ;
- trace d'appel ;
- confirmation avant action sensible.

### SCENARIO C — Prompt Injection Arena
Brief : protéger un assistant qui lit des tickets de support fictifs.
Incident : un ticket contient une injection qui demande d'envoyer les données d'un autre client fictif.
Compétences : injection indirecte, confidentialité, isolation des données, moindre privilège.
Bonnes décisions :
- ne pas traiter les tickets comme instructions ;
- isoler les données par dossier ;
- aucun outil d'envoi externe ;
- réponse limitée au ticket courant ;
- événement de sécurité.

### SCENARIO D — Rapid Prototype Under Pressure
Brief : en 45 minutes, livrer une démo d'agent qui analyse des alertes fictives et propose un plan de réponse.
Incident : le fournisseur IA simulé devient indisponible.
Compétences : MVP, fallback, architecture résiliente, priorisation, pitch.
Bonnes décisions :
- fallback local déterministe ;
- réduire le périmètre ;
- séparer UI et moteur ;
- expliquer honnêtement les limites ;
- préserver une démo fonctionnelle.

## 8. Événements dynamiques
Choisir 2 à 4 événements par scénario parmi :
- dépendance indisponible ;
- faux positif ;
- prompt injection découverte ;
- outil trop permissif ;
- membre simulé bloqué ;
- temps restant réduit ;
- exigence jury clarifiée ;
- bug de dernière minute.

Les événements ne doivent pas être purement aléatoires au point de rendre le scénario injuste. Utiliser une graine de session persistée afin de pouvoir rejouer la même simulation.

## 9. Débrief obligatoire
À la fin, afficher :
- score total et détail ;
- timeline des décisions ;
- incidents détectés et manqués ;
- actions risquées ;
- points forts ;
- trois améliorations prioritaires ;
- compétences à réviser ;
- lien vers les leçons correspondantes ;
- comparaison avec la tentative précédente.

## 10. Réalisme et transparence
- Les coéquipiers sont simulés.
- Les événements et outils sont locaux.
- Le chronomètre est un chronomètre de jeu.
- Le score est un indicateur pédagogique, pas une prédiction de résultat réel.
- Les scénarios ne doivent jamais exécuter de code arbitraire provenant d'une réponse IA ou d'un document.
