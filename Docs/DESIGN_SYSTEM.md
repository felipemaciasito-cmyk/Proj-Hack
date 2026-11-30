# DESIGN SYSTEM — PROJ HACK

## 1. Intention
Une expérience immersive, précise, architecturale et éditoriale. Référence : laboratoire de recherche avancé, centre de contrôle industriel, environnement spatial fonctionnel. Éviter le cliché « hacker neon », les interfaces de jeu bruyantes et les effets gratuits.

## 2. Direction visuelle
- Fond : noir graphite / charbon, pas noir absolu partout.
- Surfaces : couches de graphite, verre discret, lignes fines.
- Texte : blanc cassé et gris froid, hiérarchie nette.
- Accent principal : cyan minéral ou bleu glacier, utilisé avec parcimonie.
- Accent de statut : vert sobre pour validé, ambre pour attention, rouge réservé au danger.
- Typographie : sans-serif contemporaine, très lisible ; titres compacts et techniques.
- Grille : alignements stricts, grands espaces négatifs, détails fins.
- Icônes : cohérentes, simples, jamais décoratives sans fonction.

## 3. Composition
### Desktop
- barre latérale étroite et persistante ;
- zone centrale de travail ;
- panneau contextuel optionnel ;
- scène 3D dans l'accueil et les transitions, pas derrière chaque leçon.

### iPad
- navigation compacte en haut ou rail rétractable ;
- contenu en une ou deux colonnes selon orientation ;
- panneaux latéraux convertis en drawers ;
- zones tactiles confortables ;
- éviter les layouts desktop miniaturisés.

### Mobile
- navigation basse ou menu compact ;
- une colonne ;
- scènes 3D simplifiées ;
- actions principales accessibles au pouce.

## 4. Three.js
La scène d'accueil doit être une architecture abstraite de laboratoire :
- plateforme centrale ;
- quatre zones/volumes représentant Academy, Laboratory, Cyber Range, Simulator ;
- connexions lumineuses discrètes ;
- profondeur, parallaxe légère et éclairage doux ;
- navigation au tap/clic sur les zones ;
- animation idle très lente ;
- caméra contrôlable sans gestes complexes.

Les zones 3D doivent correspondre aux vraies destinations de navigation. Survol desktop et tap mobile doivent produire le même résultat fonctionnel.

Performance :
- limiter géométrie, ombres et post-processing ;
- utiliser instancing si pertinent ;
- suspendre animation quand la scène est hors écran ;
- gérer WebGL indisponible ;
- proposer bouton « Réduire les effets » ;
- respecter `prefers-reduced-motion` ;
- pas de scène 3D obligatoire pour les exercices ou les contenus.

## 5. 21st.dev
Utiliser 21st.dev pour trouver des composants pertinents (navigation, tabs, dialogs, command menu, progress, cards, tooltips) si la connexion et les quotas le permettent.
- Inspecter le code réellement récupéré.
- Harmoniser les composants avec les tokens PROJ HACK.
- Ne pas intégrer une animation ou un composant seulement parce qu'il est spectaculaire.
- Prévoir une alternative locale pour chaque composant essentiel.
- Ne pas dépendre du service 21st.dev au runtime : les composants intégrés doivent être dans le dépôt.

## 6. Motion
- transitions courtes et maîtrisées ;
- apparition en fondu / translation légère ;
- feedback d'action immédiat ;
- animation 3D lente, jamais distrayante ;
- aucune animation permanente agressive ;
- option réduire les animations.

## 7. Composants à créer
- AppShell
- PrimaryNavigation
- CommandHeader
- ProgressRing
- SkillMeter
- MissionCard
- LessonLayout
- ExercisePanel
- CodeEditorPanel
- JsonInspector
- ApiWorkbench
- AgentTrace
- ThreatCard
- DecisionPanel
- SimulatorTimeline
- CountdownTimer
- DebriefPanel
- EmptyState
- ErrorState
- ConfirmDialog
- Toast / InlineFeedback

## 8. États et feedback
Chaque interaction doit avoir un retour clair :
- prêt ;
- en cours ;
- réussi ;
- incorrect avec explication ;
- bloqué par permission ;
- sauvegardé ;
- erreur technique ;
- hors ligne / mode local.

## 9. Règles de qualité
- Contraste accessible.
- Corps de texte confortable.
- Pas de texte minuscule pour les informations essentielles.
- Pas de dépendance au hover.
- État focus clavier visible.
- Composants utilisables au tactile.
- Aucun faux bouton.
- Aucun écran vide sans explication.
- Pas de métriques inventées : les scores viennent d'actions réelles dans l'application.
