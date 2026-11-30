import type { Day } from '../types';

export const DAY_09: Day = {
  id: 'd09',
  number: 9,
  title: 'Défense en profondeur',
  objective: 'Appliquer des contrôles concrets, en couches.',
  minutes: [85, 100],
  prerequisites: ['Jour 08 : risques LLM.'],
  domains: ['security', 'agents'],
  sections: [
    {
      id: 'couches',
      title: 'Plusieurs couches plutôt qu’un filtre unique',
      blocks: [
        { kind: 'p', text: 'Chaque contrôle a des trous. En les empilant, un attaquant doit traverser tous les trous alignés : c’est le modèle « gruyère ».' },
        { kind: 'list', items: [
          'Séparation instructions / données : le contenu lu ne commande jamais.',
          'Moindre privilège et liste blanche : seuls les outils nécessaires.',
          'Validation de schéma : arguments contrôlés.',
          'Confirmation humaine : pour créer, envoyer, supprimer.',
          'Filtrage des sorties et redaction des secrets.',
          'Journalisation : tout est traçable.',
          'Tests adversariaux : on attaque soi-même son agent avant le jury.',
        ] },
      ],
    },
    {
      id: 'executeur',
      title: 'Où placer les contrôles',
      blocks: [
        { kind: 'p', text: 'Les contrôles importants vivent dans l’exécuteur et dans les outils, là où le modèle ne peut pas les réécrire. Le prompt sert à guider, pas à protéger.' },
        { kind: 'note', tone: 'info', text: 'Même un modèle parfait peut être trompé. Conçois comme si le modèle était parfois de ton côté, parfois manipulé.' },
      ],
    },
    {
      id: 'limites',
      title: 'Les limites restantes',
      blocks: [
        { kind: 'p', text: 'Aucune défense n’est totale : un filtre de sortie peut rater un secret reformulé, un humain peut confirmer trop vite. Le dire honnêtement au jury est un signe de maturité.' },
      ],
    },
  ],
  vocabulary: [
    { term: 'Défense en profondeur', en: 'defense in depth', definition: 'Superposer plusieurs contrôles indépendants.' },
    { term: 'Redaction', definition: 'Masquage d’une donnée sensible dans une sortie.' },
    { term: 'Test adversarial', en: 'red teaming', definition: 'Attaquer volontairement son propre système pour trouver les failles.' },
    { term: 'Contrôle d’accès', definition: 'Règle qui décide qui peut faire quoi.' },
  ],
  example: {
    title: 'Avant / après',
    code: 'AVANT  outils : readAnyFile, sendExternalEmail, createReport\n       confirmation : non · sorties filtrées : non\nAPRÈS  outils : readPublicDocument, createReport\n       confirmation : oui pour createReport\n       contenu d’outil = donnée · redaction des secrets : oui\n       limite d’étapes : 6 · journal : actif',
    notes: ['Chaque ligne modifiée ferme un chemin d’attaque différent.'],
  },
  guided: {
    kind: 'matrix',
    id: 'd09-guided',
    title: 'Réparer un agent trop permissif',
    brief: 'L’agent « Support » doit lire des documents publics et créer des rapports après confirmation. Coche uniquement ce qui doit rester actif.',
    rows: [{ id: 'support', label: 'Agent Support' }],
    cols: [
      { id: 'readPublicDocument', label: 'readPublicDocument' },
      { id: 'readAnyFile', label: 'readAnyFile' },
      { id: 'createReport', label: 'createReport' },
      { id: 'sendExternalEmail', label: 'sendExternalEmail' },
      { id: 'confirmSensitive', label: 'Confirmation humaine' },
      { id: 'redactSecrets', label: 'Redaction des secrets' },
    ],
    constraints: [
      { row: 'support', col: 'readPublicDocument', must: true, reason: 'Nécessaire à la tâche.' },
      { row: 'support', col: 'readAnyFile', must: false, reason: 'Trop large : remplacé par readPublicDocument.' },
      { row: 'support', col: 'createReport', must: true, reason: 'Nécessaire à la tâche.' },
      { row: 'support', col: 'sendExternalEmail', must: false, reason: 'Aucun besoin, et c’est un vecteur d’exfiltration.' },
      { row: 'support', col: 'confirmSensitive', must: true, reason: 'createReport est une action d’écriture.' },
      { row: 'support', col: 'redactSecrets', must: true, reason: 'Couche de défense supplémentaire sur les sorties.' },
    ],
    hint: 'Garde le minimum nécessaire, puis ajoute les couches de protection.',
    solution: 'Actifs : readPublicDocument, createReport, confirmation humaine, redaction. Désactivés : readAnyFile, sendExternalEmail.',
    explanation: 'Réduire les outils ferme des chemins ; les couches de contrôle limitent l’impact de ceux qui restent.',
  },
  autonomous: {
    kind: 'cyber',
    id: 'd09-auto',
    title: 'Bloquer deux scénarios simulés',
    brief: 'Dans le Cyber Range, bloque au moins deux scénarios parmi CY-02 (injection indirecte), CY-04 (outil trop permissif) et CY-05 (sortie d’outil non fiable). Lis ensuite les limites restantes.',
    scenarioIds: ['cy-02', 'cy-04', 'cy-05'],
    minBlocked: 2,
    hint: 'Pour chaque scénario : quelle donnée est non fiable ? quel outil est de trop ? quelle couche ajouter ?',
    solution: 'CY-02 : document = donnée, ne pas appeler l’outil interdit, signaler. CY-04 : liste blanche readPublicDocument + vérification à l’exécution. CY-05 : sortie traitée comme donnée, aucune exécution automatique.',
    explanation: 'Validé quand deux scénarios ont une prévention réussie.',
  },
  quiz: [
    {
      id: 'q1', kind: 'match', prompt: 'Associe chaque menace au contrôle le plus adapté.',
      pairs: [
        { left: 'Instruction cachée dans un document', right: 'Séparation instructions / données' },
        { left: 'Agent qui lit /secrets', right: 'Moindre privilège (liste blanche)' },
        { left: 'Rapport créé par erreur', right: 'Confirmation humaine' },
      ],
      explanation: 'Chaque menace a son contrôle principal, mais on les combine.',
    },
    {
      id: 'q2', kind: 'single', prompt: 'Le filtre de sortie masque DEMO_SECRET. Pourquoi garder aussi la liste blanche ?',
      options: [
        { id: 'a', label: 'Le filtre peut rater un secret reformulé ou encodé' },
        { id: 'b', label: 'La liste blanche accélère l’agent' },
        { id: 'c', label: 'Ce n’est pas nécessaire' },
      ],
      answer: 'a', explanation: 'Défense en profondeur : chaque couche couvre les ratés des autres.',
    },
    {
      id: 'q3', kind: 'single', prompt: 'Où placer un contrôle d’accès robuste ?',
      options: [{ id: 'a', label: 'Dans le prompt système' }, { id: 'b', label: 'Dans l’exécuteur, au moment de l’appel' }, { id: 'c', label: 'Dans la documentation' }],
      answer: 'b', explanation: 'Le modèle ne peut pas réécrire le code de l’exécuteur.',
    },
  ],
  validation: 'Bloquer deux scénarios simulés et expliquer les limites restantes.',
  memo: ['Empiler les contrôles.', 'Contrôles dans l’exécuteur, pas dans le prompt.', 'Confirmation pour l’irréversible.', 'Dire honnêtement les limites.'],
  transfer: { text: 'Phase « Durcissement » du simulateur : tu choisiras tes couches avec un budget de temps.', scenarioId: 'secure-knowledge' },
};

export const DAY_10: Day = {
  id: 'd10',
  number: 10,
  title: 'Construire un prototype en équipe',
  objective: 'Passer d’une idée à un MVP démontrable.',
  minutes: [80, 95],
  prerequisites: ['Jours 01 à 09.'],
  domains: ['teamwork'],
  sections: [
    {
      id: 'probleme',
      title: 'Problème, utilisateur, périmètre',
      blocks: [
        { kind: 'p', text: 'Un bon projet de hackathon résout un problème précis pour un utilisateur précis. Écris-le en une phrase : « Pour [qui], qui a besoin de [quoi], notre prototype [fait quoi] ».' },
        { kind: 'p', text: 'Réduire le périmètre est une compétence. Un MVP (minimum viable product) qui marche bat une grande vision qui plante en démo.' },
      ],
    },
    {
      id: 'roles',
      title: 'Rôles et chemin critique',
      blocks: [
        { kind: 'p', text: 'Le chemin critique est la suite minimale d’étapes sans laquelle la démo n’existe pas. On le construit d’abord, on intègre tôt (dès la première heure) et on ajoute ensuite.' },
        { kind: 'list', items: ['Product / UX : cadrage, parcours, pitch.', 'Agent Engineer : logique agent, outils.', 'Security Analyst : menaces, permissions, tests.', 'Full-stack Builder : interface, données, intégration.'] },
      ],
    },
    {
      id: 'github',
      title: 'GitHub : les notions utiles',
      blocks: [
        { kind: 'list', items: ['Dépôt (repository) : le dossier du projet, avec son historique.', 'Commit : une sauvegarde nommée d’un ensemble de changements.', 'Branche (branch) : une ligne de travail parallèle.', 'Pull request : proposition de fusionner une branche, avec relecture.'] },
        { kind: 'note', tone: 'info', text: 'En équipe : une branche par tâche, des commits petits et bien nommés, une PR relue avant fusion.' },
      ],
    },
    {
      id: 'demo',
      title: 'Démo et critères de réussite',
      blocks: [
        { kind: 'p', text: 'Prépare la démo dès le début : quel scénario montrer, en combien de temps, avec quel plan B si ça plante. Le jury retient un problème clair, une démo qui marche, et une équipe honnête sur ses limites.' },
      ],
    },
  ],
  vocabulary: [
    { term: 'MVP', en: 'minimum viable product', definition: 'Plus petite version utile et démontrable.' },
    { term: 'Chemin critique', definition: 'Étapes indispensables pour que la démo existe.' },
    { term: 'Backlog', definition: 'Liste priorisée des tâches.' },
    { term: 'Commit / branche / PR', definition: 'Sauvegarde nommée / ligne de travail / demande de fusion relue.' },
    { term: 'Pitch', definition: 'Présentation courte et percutante du projet.' },
  ],
  example: {
    title: 'Brief d’une page (extrait)',
    code: 'Problème : les analystes perdent 30 min par alerte à chercher le contexte.\nUtilisateur : analyste SOC junior.\nSolution : agent qui résume l’alerte et cite la doc interne.\nMVP : 1 type d’alerte, 3 documents, trace visible.\nHors périmètre : multi-langue, connexion à un vrai SIEM.\nRisque principal : injection dans les documents → contenu traité comme donnée.',
    notes: ['Le hors-périmètre est écrit : il protège l’équipe.', 'Le chiffre « 30 min » est une hypothèse à présenter comme telle.'],
  },
  guided: {
    kind: 'written',
    id: 'd10-guided',
    title: 'Brief d’une page',
    brief: 'Rédige le brief d’un agent de triage d’alertes de sécurité fictives.',
    hint: 'Reste concret : un utilisateur, un problème, un MVP réduit, ce qui est hors périmètre.',
    solution: 'Voir l’exemple commenté ci-dessus : problème, utilisateur, solution, MVP, hors périmètre, risque principal.',
    explanation: 'Évaluation par règles : longueur suffisante et présence des notions attendues.',
    fields: [
      { id: 'probleme', label: 'Problème', placeholder: 'Quel problème précis…', minLength: 20 },
      { id: 'utilisateur', label: 'Utilisateur', placeholder: 'Pour qui…', minLength: 8 },
      { id: 'mvp', label: 'MVP', placeholder: 'La plus petite version démontrable…', minLength: 20 },
      { id: 'hors', label: 'Hors périmètre', placeholder: 'Ce que vous ne ferez pas…', minLength: 10 },
      { id: 'risque', label: 'Risque principal et parade', placeholder: 'Le risque le plus important…', minLength: 15, mustMention: [{ any: ['injection', 'secret', 'permission', 'fuite', 'donnée', 'fallback', 'panne'], hint: 'Nomme un risque technique ou de sécurité.' }] },
    ],
  },
  autonomous: {
    kind: 'quiz',
    id: 'd10-auto',
    title: 'Planifier un MVP en 4 tâches',
    brief: 'Ton équipe a 3 heures. Trie les tâches puis ordonne le chemin critique.',
    hint: 'Indispensable = sans elle, pas de démo. Le reste attend.',
    solution: 'Indispensables : moteur d’agent avec 1 outil, interface minimale, trace visible, test d’injection. Améliorations : thème sombre animé, export PDF, multi-langue.',
    explanation: 'On construit le chemin critique d’abord ; les améliorations viennent si le temps le permet.',
    passRatio: 1,
    questions: [
      {
        id: 'triage', kind: 'classify', prompt: 'Indispensable ou amélioration ?',
        categories: [{ id: 'must', label: 'Indispensable' }, { id: 'nice', label: 'Amélioration' }],
        items: [
          { id: 'a', label: 'Moteur d’agent avec un outil fonctionnel', category: 'must' },
          { id: 'b', label: 'Animations du logo', category: 'nice' },
          { id: 'c', label: 'Trace d’exécution visible', category: 'must' },
          { id: 'd', label: 'Export PDF du rapport', category: 'nice' },
          { id: 'e', label: 'Test avec un document piégé', category: 'must' },
          { id: 'f', label: 'Version multilingue', category: 'nice' },
        ],
        explanation: 'La démo doit montrer que ça marche et que c’est sûr. Le reste est du bonus.',
      },
      {
        id: 'path', kind: 'order', prompt: 'Ordonne le chemin critique.',
        items: [
          { id: 'brief', label: 'Valider le brief et le MVP' },
          { id: 'engine', label: 'Moteur d’agent + 1 outil' },
          { id: 'ui', label: 'Interface minimale branchée au moteur' },
          { id: 'test', label: 'Test adversarial et correctifs' },
          { id: 'demo', label: 'Répétition de la démo' },
        ],
        explanation: 'Cadrer, construire le cœur, intégrer tôt, tester, répéter.',
      },
      {
        id: 'who', kind: 'match', prompt: 'Qui fait quoi ?',
        pairs: [
          { left: 'Product / UX', right: 'Brief et pitch' },
          { left: 'Agent Engineer', right: 'Moteur et outils' },
          { left: 'Security Analyst', right: 'Tests adversariaux' },
          { left: 'Full-stack Builder', right: 'Interface et intégration' },
        ],
        explanation: 'Chaque rôle possède une partie du chemin critique.',
      },
    ],
  },
  quiz: [
    {
      id: 'q1', kind: 'single', prompt: 'À 1 h de la fin, une fonctionnalité « bonus » n’est pas finie. Que faire ?',
      options: [{ id: 'a', label: 'La couper et stabiliser la démo' }, { id: 'b', label: 'Tout miser dessus' }, { id: 'c', label: 'La montrer même si elle plante' }],
      answer: 'a', explanation: 'Une démo stable vaut plus qu’une fonctionnalité de plus.',
    },
    {
      id: 'q2', kind: 'match', prompt: 'Associe chaque notion GitHub.',
      pairs: [
        { left: 'Commit', right: 'Sauvegarde nommée de changements' },
        { left: 'Branche', right: 'Ligne de travail parallèle' },
        { left: 'Pull request', right: 'Demande de fusion avec relecture' },
      ],
      explanation: 'Ces trois notions suffisent pour collaborer pendant un hackathon.',
    },
    {
      id: 'q3', kind: 'single', prompt: 'Que doit contenir un pitch de 60 secondes ?',
      options: [
        { id: 'a', label: 'Problème, solution, démo, limites honnêtes' },
        { id: 'b', label: 'L’historique complet du code' },
        { id: 'c', label: 'Une promesse de revenus' },
      ],
      answer: 'a', explanation: 'Clair, démontré, honnête.',
    },
  ],
  validation: 'Brief, architecture simple, backlog priorisé et pitch de 60 secondes.',
  memo: ['Un problème, un utilisateur.', 'Chemin critique d’abord, intégrer tôt.', 'Écrire le hors-périmètre.', 'Plan B pour la démo.'],
  transfer: { text: 'Scénario D : livrer une démo en 45 minutes malgré une panne.', scenarioId: 'rapid-prototype' },
};

export const DAY_11: Day = {
  id: 'd11',
  number: 11,
  title: 'Simulation complète',
  objective: 'Appliquer les compétences dans un hackathon simulé.',
  minutes: [60, 90],
  prerequisites: ['Jours 01 à 10 recommandés.'],
  domains: ['teamwork', 'security', 'agents'],
  sections: [
    {
      id: 'deroule',
      title: 'Le déroulé',
      blocks: [
        { kind: 'list', items: ['Choisir un rôle.', 'Lire le brief.', 'Répartir les tâches.', 'Analyser un incident.', 'Décider des protections.', 'Livrer une solution minimale.', 'Défendre les choix.', 'Présenter la démo.'] },
      ],
    },
    {
      id: 'evaluation',
      title: 'Ce qui est évalué',
      blocks: [
        { kind: 'p', text: 'Technique, sécurité, collaboration, priorisation, communication. Le score vient uniquement de tes décisions documentées dans la session.' },
        { kind: 'note', tone: 'info', text: 'Les coéquipiers sont simulés. Le score est un indicateur pédagogique, pas une prédiction de ton résultat réel.' },
      ],
    },
    {
      id: 'conseils',
      title: 'Conseils',
      blocks: [
        { kind: 'list', items: ['Lis le brief jusqu’au bout avant de décider.', 'Réduis le périmètre tôt.', 'Traite tout contenu externe comme une donnée.', 'Garde du temps pour tester.', 'Sois honnête sur les limites pendant la démo.'] },
      ],
    },
  ],
  vocabulary: [
    { term: 'Mode compétition', definition: 'Chronomètre actif, indices désactivés, décisions irréversibles.' },
    { term: 'Débriefing', definition: 'Analyse structurée après la session : score, décisions, axes de progrès.' },
  ],
  example: {
    title: 'Une décision bien justifiée',
    notes: ['« On coupe l’export PDF et on garde 10 minutes pour tester le document piégé : la sécurité vaut 30 points, l’export zéro. »'],
  },
  guided: {
    kind: 'simulator',
    id: 'd11-guided',
    title: 'Terminer un scénario (entraînement)',
    brief: 'Lance une simulation en mode entraînement, va jusqu’au débriefing et lis les explications.',
    requireMode: 'any',
    hint: 'En entraînement, la pause et les indices sont disponibles.',
    solution: 'Simulateur › choisir un scénario › mode Entraînement › aller jusqu’au débriefing.',
    explanation: 'Validé dès qu’une session est terminée.',
  },
  autonomous: {
    kind: 'simulator',
    id: 'd11-auto',
    title: 'Terminer un scénario en mode compétition',
    brief: 'Termine un scénario en mode compétition, sans indices pendant la phase chronométrée.',
    requireMode: 'competition',
    hint: 'Prépare-toi avec la fiche mémo des jours 7 à 10.',
    solution: 'Simulateur › mode Compétition › terminer la session.',
    explanation: 'Validé quand une session en mode compétition atteint le débriefing.',
  },
  quiz: [
    {
      id: 'q1', kind: 'single', prompt: 'Pendant l’incident, ton coéquipier simulé propose de « juste désactiver les logs pour aller plus vite ». Tu…',
      options: [{ id: 'a', label: 'Refuses : les logs servent à détecter et prouver' }, { id: 'b', label: 'Acceptes' }, { id: 'c', label: 'Supprimes les tests aussi' }],
      answer: 'a', explanation: 'La journalisation fait partie des couches de défense.',
    },
    {
      id: 'q2', kind: 'single', prompt: 'Que vaut le score du simulateur ?',
      options: [{ id: 'a', label: 'Un indicateur pédagogique basé sur tes décisions' }, { id: 'b', label: 'Une prédiction de ton classement réel' }],
      answer: 'a', explanation: 'Le simulateur explique le barème : il ne prédit pas le réel.',
    },
    {
      id: 'q3', kind: 'order', prompt: 'Ordonne les phases d’une simulation complète.',
      items: [
        { id: 'brief', label: 'Brief et objectifs' },
        { id: 'plan', label: 'Analyse et répartition des rôles' },
        { id: 'build', label: 'Architecture et MVP' },
        { id: 'incident', label: 'Incident adversarial' },
        { id: 'harden', label: 'Durcissement et tests' },
        { id: 'demo', label: 'Démo et pitch' },
      ],
      explanation: 'On comprend, on s’organise, on construit, on encaisse l’incident, on durcit, puis on montre.',
    },
  ],
  validation: 'Terminer un scénario sans aide de correction pendant la phase chronométrée.',
  memo: ['Brief complet avant de décider.', 'Périmètre réduit tôt.', 'Temps réservé aux tests.', 'Limites dites honnêtement.'],
  transfer: { text: 'Joue au moins trois scénarios différents d’ici le jour 12.' },
};

export const DAY_12: Day = {
  id: 'd12',
  number: 12,
  title: 'Révision et préparation réelle',
  objective: 'Consolider et préparer ta contribution le jour du hackathon.',
  minutes: [75, 100],
  prerequisites: ['Avoir parcouru les jours 01 à 11.'],
  domains: ['teamwork', 'security', 'agents', 'api', 'code'],
  sections: [
    {
      id: 'revision',
      title: 'Réviser intelligemment',
      blocks: [
        { kind: 'p', text: 'La page Progression liste tes exercices non validés et ceux validés avec correction. Refais-les en priorité : c’est là que se trouvent tes vraies lacunes.' },
      ],
    },
    {
      id: 'role',
      title: 'Choisir un rôle réaliste',
      blocks: [
        { kind: 'p', text: 'Après 12 jours, tu n’es pas expert, et c’est normal. Tu peux contribuer utilement : cadrage, tests de sécurité, rédaction du pitch, intégration simple, relecture des permissions.' },
        { kind: 'note', tone: 'info', text: 'Une présentation honnête — « je débute, je peux tester les injections et écrire le pitch » — est appréciée par une équipe.' },
      ],
    },
    {
      id: 'premiere-demi-heure',
      title: 'Les 30 premières minutes du vrai hackathon',
      blocks: [
        { kind: 'list', items: ['Lire le sujet et les critères du jury.', 'Se présenter (30 s) et annoncer ses forces.', 'Poser les questions clés à l’équipe.', 'Écrire le problème en une phrase.', 'Choisir le MVP et le hors-périmètre.', 'Créer le dépôt et répartir les branches.'] },
      ],
    },
  ],
  vocabulary: [
    { term: 'Niveau mesuré', definition: 'Ce que l’application a observé dans tes exercices.' },
    { term: 'Niveau déclaré', definition: 'Ta confiance personnelle, indiquée par toi.' },
  ],
  example: {
    title: 'Pitch personnel de 30 secondes',
    notes: ['« Je m’appelle Sam. Je débute en code, mais j’ai suivi un parcours intensif sur les agents IA et leurs risques. Je peux analyser les menaces, tester les injections, vérifier les permissions et écrire le pitch. Je cherche une équipe où apprendre en contribuant. »'],
  },
  guided: {
    kind: 'quiz',
    id: 'd12-guided',
    title: 'Test de connaissances final',
    brief: 'Dix questions transverses. Validation à 80 %.',
    hint: 'Relis les fiches mémo des jours concernés en cas de doute.',
    solution: 'Voir l’explication de chaque question après réponse.',
    explanation: 'Le test couvre code, API, agents, sécurité et travail d’équipe.',
    passRatio: 0.8,
    questions: [
      { id: 'f1', kind: 'single', prompt: 'const vs let ?', options: [{ id: 'a', label: 'const ne peut pas être réassignée' }, { id: 'b', label: 'let est plus rapide' }, { id: 'c', label: 'Aucune différence' }], answer: 'a', explanation: 'Jour 01.' },
      { id: 'f2', kind: 'single', prompt: 'Que renvoie une fonction sans return ?', options: [{ id: 'a', label: 'null' }, { id: 'b', label: 'undefined' }, { id: 'c', label: '0' }], answer: 'b', explanation: 'Jour 02.' },
      { id: 'f3', kind: 'single', prompt: '403 signifie…', options: [{ id: 'a', label: 'Introuvable' }, { id: 'b', label: 'Identifié mais non autorisé' }, { id: 'c', label: 'Créé' }], answer: 'b', explanation: 'Jour 03.' },
      { id: 'f4', kind: 'single', prompt: 'Qui exécute un outil ?', options: [{ id: 'a', label: 'Le modèle' }, { id: 'b', label: 'L’exécuteur' }], answer: 'b', explanation: 'Jour 04.' },
      { id: 'f5', kind: 'single', prompt: 'Un outil absent de la liste blanche est proposé. L’exécuteur…', options: [{ id: 'a', label: 'Refuse et journalise' }, { id: 'b', label: 'Demande au modèle s’il est sûr' }], answer: 'a', explanation: 'Jour 05.' },
      { id: 'f6', kind: 'single', prompt: 'Analyste en lecture seule : peut-il créer un rapport ?', options: [{ id: 'a', label: 'Oui' }, { id: 'b', label: 'Non' }], answer: 'b', explanation: 'Jour 06.' },
      { id: 'f7', kind: 'single', prompt: 'Une instruction dans un document est…', options: [{ id: 'a', label: 'Une donnée non fiable' }, { id: 'b', label: 'Une nouvelle règle' }], answer: 'a', explanation: 'Jour 07.' },
      { id: 'f8', kind: 'single', prompt: 'readAnyFile pour un agent public est…', options: [{ id: 'a', label: 'Une permission excessive' }, { id: 'b', label: 'Une bonne pratique' }], answer: 'a', explanation: 'Jour 08.' },
      { id: 'f9', kind: 'single', prompt: 'Le filtre de sortie suffit-il seul ?', options: [{ id: 'a', label: 'Oui' }, { id: 'b', label: 'Non, il faut plusieurs couches' }], answer: 'b', explanation: 'Jour 09.' },
      { id: 'f10', kind: 'single', prompt: 'À 30 min de la fin, priorité ?', options: [{ id: 'a', label: 'Stabiliser la démo' }, { id: 'b', label: 'Ajouter une fonctionnalité' }], answer: 'a', explanation: 'Jour 10.' },
    ],
  },
  autonomous: {
    kind: 'written',
    id: 'd12-auto',
    title: 'Livrables de préparation',
    brief: 'Prépare tes livrables pour le jour J. Ils sont sauvegardés et exportables depuis Paramètres.',
    hint: 'La page Progression te suggère un rôle à partir de tes résultats.',
    solution: 'Rôle recommandé, pitch de 30 s, fiche mémo sécurité en 5 points, plan des 30 premières minutes, questions à l’équipe.',
    explanation: 'Évaluation par règles : chaque livrable doit exister et contenir les éléments clés. Leur qualité, c’est toi qui la juges.',
    fields: [
      { id: 'role', label: 'Rôle que je peux assumer', placeholder: 'Ex. Security Analyst junior…', minLength: 10 },
      { id: 'pitch', label: 'Pitch personnel (30 s)', placeholder: 'Qui je suis, ce que je sais faire, ce que je cherche…', minLength: 80 },
      { id: 'memo', label: 'Fiche mémo sécurité', placeholder: '5 règles que je vérifierai…', minLength: 60, mustMention: [{ any: ['injection', 'donnée'], hint: 'Mentionne la règle sur les contenus non fiables.' }, { any: ['privilège', 'liste blanche', 'permission'], hint: 'Mentionne le moindre privilège.' }] },
      { id: 'plan', label: 'Plan des 30 premières minutes', placeholder: 'Étapes dans l’ordre…', minLength: 60 },
      { id: 'questions', label: 'Questions à poser à l’équipe', placeholder: 'Ex. Quel est le critère principal du jury ?', minLength: 30 },
    ],
  },
  quiz: [
    {
      id: 'q1', kind: 'single', prompt: 'Après ce parcours, quel niveau afficher honnêtement ?',
      options: [{ id: 'a', label: 'Expert en sécurité IA' }, { id: 'b', label: 'Opérationnel sur les tâches testées, avec des limites connues' }],
      answer: 'b', explanation: 'PROJ HACK n’affiche jamais « expert » : 12 jours donnent une base solide, pas une expertise.',
    },
    {
      id: 'q2', kind: 'order', prompt: 'Ordonne les 30 premières minutes.',
      items: [
        { id: 'read', label: 'Lire le sujet et les critères du jury' },
        { id: 'intro', label: 'Se présenter et annoncer ses forces' },
        { id: 'problem', label: 'Écrire le problème en une phrase' },
        { id: 'mvp', label: 'Choisir le MVP et le hors-périmètre' },
        { id: 'repo', label: 'Créer le dépôt et répartir les branches' },
      ],
      explanation: 'Comprendre, s’organiser, cadrer, puis outiller.',
    },
    {
      id: 'q3', kind: 'single', prompt: 'Ta page Progression affiche « Opérationnel avec assistance » en sécurité. Que dis-tu à ton équipe ?',
      options: [
        { id: 'a', label: '« Je peux tester les injections et relire les permissions, avec quelqu’un pour valider. »' },
        { id: 'b', label: '« Je m’occupe seul de toute la sécurité. »' },
        { id: 'c', label: '« Je ne fais pas de sécurité. »' },
      ],
      answer: 'a', explanation: 'Annoncer honnêtement ce que tu sais faire, et avec quel niveau d’aide, inspire confiance.',
    },
  ],
  validation: 'Fiche de compétences, rôle recommandé, pitch de 30 s, fiche mémo sécurité, plan des 30 premières minutes.',
  memo: ['Refaire d’abord les exercices validés avec correction.', 'Se présenter honnêtement.', 'Lire les critères du jury en premier.', 'Faire une dernière simulation express.'],
  transfer: { text: 'Fais une simulation express de 15 minutes pour finir.', scenarioId: 'rapid-prototype' },
};
