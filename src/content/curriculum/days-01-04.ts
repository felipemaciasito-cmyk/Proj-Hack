import type { Day } from '../types';

export const DAY_01: Day = {
  id: 'd01',
  number: 1,
  title: 'Comprendre le terrain et les bases JavaScript',
  objective: 'Comprendre ce qu’est un programme et écrire de petites instructions.',
  minutes: [75, 90],
  prerequisites: ['Aucun. Savoir ouvrir un navigateur suffit.'],
  domains: ['code'],
  sections: [
    {
      id: 'terrain',
      title: 'Navigateur, application, frontend, backend',
      blocks: [
        { kind: 'p', text: 'Une application web est un ensemble de fichiers qu’un navigateur (Safari, Chrome…) télécharge puis exécute. La partie visible et interactive s’appelle le frontend (interface) : elle tourne sur ton appareil.' },
        { kind: 'p', text: 'Le backend (serveur) tourne sur une autre machine. Il stocke des données, applique des règles et répond aux demandes du frontend. PROJ HACK n’a pas de backend : tout tourne dans ton navigateur.' },
        { kind: 'note', tone: 'info', text: 'En hackathon, on entend souvent « le front » et « le back ». Retiens : front = ce que l’utilisateur voit, back = ce qui tourne sur le serveur.' },
      ],
    },
    {
      id: 'js',
      title: 'JavaScript et le rôle du navigateur',
      blocks: [
        { kind: 'p', text: 'JavaScript est le langage que le navigateur sait exécuter. Un programme est une suite d’instructions exécutées dans l’ordre, de haut en bas.' },
        { kind: 'p', text: '`console.log()` affiche une valeur dans la console : c’est ton premier outil pour observer ce que fait le programme.' },
        { kind: 'code', code: 'console.log("Bonjour hackathon");\nconsole.log(2 + 3); // affiche 5', caption: 'Chaque ligne est une instruction. Tout ce qui suit // est un commentaire ignoré.' },
      ],
    },
    {
      id: 'variables',
      title: 'const, let et les types de base',
      blocks: [
        { kind: 'p', text: 'Une variable est une boîte nommée qui contient une valeur. `const` crée une boîte dont le contenu ne sera pas remplacé ; `let` crée une boîte modifiable.' },
        { kind: 'list', items: ['Chaîne (string) : du texte entre guillemets, "Blue Circuit".', 'Nombre (number) : 3, 42.5, -1.', 'Booléen (boolean) : true ou false.'] },
        { kind: 'code', code: 'const teamName = "Blue Circuit";\nlet score = 10;\nscore = score + 5; // autorisé avec let\nconst isReady = true;' },
        { kind: 'p', text: 'Un template literal, entre accents graves `, permet d’insérer des valeurs dans un texte avec ${…}.' },
        { kind: 'code', code: 'console.log(`${teamName} a ${score} points`);' },
      ],
    },
    {
      id: 'erreurs',
      title: 'Lire une erreur de syntaxe',
      blocks: [
        { kind: 'p', text: 'Une erreur de syntaxe signifie que le code est mal écrit : parenthèse oubliée, guillemet non fermé, virgule en trop. Le programme ne démarre pas.' },
        { kind: 'p', text: 'Le message indique la ligne et la colonne. Commence toujours par lire cette ligne et celle juste au-dessus.' },
        { kind: 'note', tone: 'warn', text: 'Sur iPad, le clavier peut transformer " en « ou ”. Le JavaScript exige des guillemets droits. Désactive la ponctuation intelligente si besoin (Réglages › Général › Clavier).' },
      ],
    },
  ],
  vocabulary: [
    { term: 'Programme', definition: 'Suite d’instructions exécutées dans l’ordre par une machine.' },
    { term: 'Variable', definition: 'Nom qui désigne une valeur stockée en mémoire.' },
    { term: 'Valeur', definition: 'Donnée concrète : "texte", 12, true…' },
    { term: 'Fonction', en: 'function', definition: 'Bloc d’instructions réutilisable que l’on appelle par son nom, comme console.log().' },
    { term: 'Frontend / backend', definition: 'Partie qui tourne dans le navigateur / partie qui tourne sur un serveur.' },
    { term: 'Erreur de syntaxe', en: 'syntax error', definition: 'Code mal formé que le moteur ne peut pas lire.' },
  ],
  example: {
    title: 'Fiche d’équipe commentée',
    code: '// Données de l’équipe\nconst teamName = "Blue Circuit";\nconst memberCount = 3;\nconst isReady = true;\n\n// Affichage du statut\nconsole.log(`${teamName} : ${memberCount} membres, prêt : ${isReady}`);',
    notes: ['Trois variables, trois types différents.', 'Le template literal assemble le texte final.', 'Résultat : Blue Circuit : 3 membres, prêt : true'],
  },
  guided: {
    kind: 'code',
    id: 'd01-guided',
    title: 'JS-01 — Fiche d’équipe',
    brief: 'Crée trois variables : teamName (texte), memberCount (nombre) et isReady (booléen). Affiche ensuite une phrase de statut qui utilise les trois avec un template literal.',
    starter: '// 1. Déclare teamName, memberCount et isReady\n\n\n// 2. Affiche une phrase de statut avec console.log et `${...}`\n',
    hint: 'Un template literal s’écrit entre accents graves : `${teamName} : ${memberCount} membres`. Sur iPad, l’accent grave est sur une touche longue de l’apostrophe.',
    solution: 'const teamName = "Blue Circuit";\nconst memberCount = 3;\nconst isReady = true;\nconsole.log(`${teamName} : ${memberCount} membres, prêt : ${isReady}`);',
    explanation: 'Chaque variable a le type attendu, et le template literal permet d’insérer leurs valeurs dans une seule phrase.',
    checks: [
      { kind: 'var', name: 'teamName', type: 'string', label: 'teamName est une chaîne' },
      { kind: 'var', name: 'memberCount', type: 'number', label: 'memberCount est un nombre' },
      { kind: 'var', name: 'isReady', type: 'boolean', label: 'isReady est un booléen' },
      { kind: 'uses', nodeTypes: ['TemplateLiteral'], label: 'Un template literal est utilisé' },
      { kind: 'logCount', min: 1, label: 'Une phrase est affichée dans la console' },
    ],
  },
  autonomous: {
    kind: 'code',
    id: 'd01-auto',
    title: 'Score total de l’équipe',
    brief: 'Déclare trois scores (detection, defense, delivery), calcule leur somme dans une variable total, puis affiche « Score total : … ». Écris au moins 4 lignes de code toi-même.',
    starter: '// Trois scores, puis leur total\n',
    hint: 'const total = detection + defense + delivery; puis console.log(`Score total : ${total}`);',
    solution: 'const detection = 12;\nconst defense = 18;\nconst delivery = 20;\nconst total = detection + defense + delivery;\nconsole.log(`Score total : ${total}`);',
    explanation: 'L’opérateur + additionne des nombres. Stocker le résultat dans total le rend réutilisable.',
    checks: [
      { kind: 'var', name: 'detection', type: 'number', label: 'detection est un nombre' },
      { kind: 'var', name: 'defense', type: 'number', label: 'defense est un nombre' },
      { kind: 'var', name: 'delivery', type: 'number', label: 'delivery est un nombre' },
      { kind: 'var', name: 'total', type: 'number', label: 'total est un nombre' },
      { kind: 'logIncludes', parts: ['score total'], label: 'La console affiche « Score total »' },
      { kind: 'linesAtLeast', min: 4, label: 'Au moins 4 lignes de code' },
    ],
  },
  quiz: [
    {
      id: 'q1', kind: 'single', prompt: 'Dans `const score = 12;`, qu’est-ce que 12 ?',
      options: [{ id: 'a', label: 'Une variable' }, { id: 'b', label: 'Une valeur' }, { id: 'c', label: 'Une fonction' }],
      answer: 'b', explanation: 'score est la variable (le nom), 12 est la valeur stockée.',
    },
    {
      id: 'q2', kind: 'single', prompt: 'Que désigne console.log ?',
      options: [{ id: 'a', label: 'Une fonction qui affiche une valeur' }, { id: 'b', label: 'Une variable de type texte' }, { id: 'c', label: 'Un serveur' }],
      answer: 'a', explanation: 'Les parenthèses () indiquent qu’on appelle une fonction.',
    },
    {
      id: 'q3', kind: 'single', prompt: 'Quelle ligne provoque une erreur ?', code: 'const total = 10;\ntotal = 20;',
      options: [{ id: 'a', label: 'La ligne 1' }, { id: 'b', label: 'La ligne 2' }, { id: 'c', label: 'Aucune' }],
      answer: 'b', explanation: 'Une constante (const) ne peut pas être réassignée. Il faudrait let.',
    },
    {
      id: 'q4', kind: 'match', prompt: 'Associe chaque valeur à son type.',
      pairs: [{ left: '"prêt"', right: 'string' }, { left: '42', right: 'number' }, { left: 'false', right: 'boolean' }],
      explanation: 'Les guillemets font une chaîne ; true/false sont des booléens ; les chiffres sans guillemets sont des nombres.',
    },
  ],
  validation: 'Écrire et modifier un programme de 10 lignes sans copier intégralement la solution.',
  memo: ['const = ne change pas ; let = peut changer.', 'Types de base : string, number, boolean.', '`${x}` insère une valeur dans un texte.', 'Lis toujours la ligne indiquée par l’erreur.'],
  transfer: { text: 'Dans le simulateur, tu sauras lire le code d’un coéquipier et repérer une variable mal typée.' },
};

export const DAY_02: Day = {
  id: 'd02',
  number: 2,
  title: 'Fonctions, conditions, tableaux et objets',
  objective: 'Structurer une logique simple et réutilisable.',
  minutes: [80, 95],
  prerequisites: ['Jour 01 : variables et types.'],
  domains: ['code'],
  sections: [
    {
      id: 'fonctions',
      title: 'Fonctions, paramètres et return',
      blocks: [
        { kind: 'p', text: 'Une fonction est une recette : elle reçoit des ingrédients (paramètres), fait un travail, et renvoie un résultat avec `return`.' },
        { kind: 'code', code: 'function calculateScore(detection, defense, delivery) {\n  return detection + defense + delivery;\n}\nconsole.log(calculateScore(10, 20, 30)); // 60' },
        { kind: 'note', tone: 'info', text: 'Sans return, la fonction renvoie undefined. Afficher (console.log) n’est pas renvoyer.' },
      ],
    },
    {
      id: 'conditions',
      title: 'if / else : décider',
      blocks: [
        { kind: 'p', text: 'Une condition exécute un bloc seulement si un test est vrai. Les comparaisons : === (égal), !== (différent), <, >, <=, >=. && veut dire ET, || veut dire OU.' },
        { kind: 'code', code: 'if (score >= 7) {\n  return "high";\n} else if (score >= 4) {\n  return "medium";\n} else {\n  return "low";\n}' },
      ],
    },
    {
      id: 'tableaux',
      title: 'Tableaux et boucles',
      blocks: [
        { kind: 'p', text: 'Un tableau (array) est une liste ordonnée : `["triage", "analyse", "rapport"]`. On accède à un élément par sa position, en commençant à 0.' },
        { kind: 'p', text: 'Une boucle `for…of` parcourt chaque élément. `.length` donne la taille.' },
        { kind: 'code', code: 'const roles = ["triage", "analyse", "rapport"];\nfor (const role of roles) {\n  console.log(role);\n}' },
      ],
    },
    {
      id: 'objets',
      title: 'Objets, propriétés et méthodes',
      blocks: [
        { kind: 'p', text: 'Un objet regroupe des propriétés nommées : `{ name: "Ada", role: "security" }`. On lit une propriété avec un point : `member.role`.' },
        { kind: 'p', text: 'Méthodes utiles sur les tableaux : `.push()` ajoute, `.filter()` garde les éléments qui passent un test, `.map()` transforme chaque élément.' },
        { kind: 'code', code: 'const vulns = [{ id: "V1", level: "high" }, { id: "V2", level: "low" }];\nconst high = vulns.filter((v) => v.level === "high");\nconsole.log(high.length); // 1' },
      ],
    },
  ],
  vocabulary: [
    { term: 'Paramètre', en: 'parameter', definition: 'Nom d’une entrée attendue par une fonction.' },
    { term: 'Argument', definition: 'Valeur réellement passée lors de l’appel.' },
    { term: 'return', definition: 'Renvoie un résultat et termine la fonction.' },
    { term: 'Tableau', en: 'array', definition: 'Liste ordonnée de valeurs, indexée à partir de 0.' },
    { term: 'Objet', en: 'object', definition: 'Ensemble de paires propriété : valeur.' },
    { term: 'Boucle', en: 'loop', definition: 'Répète un bloc d’instructions.' },
  ],
  example: {
    title: 'Compter les alertes critiques',
    code: 'const alerts = [\n  { severity: "high", resolved: false },\n  { severity: "low", resolved: false },\n  { severity: "high", resolved: true },\n];\n\nlet open = 0;\nfor (const alert of alerts) {\n  if (alert.severity === "high" && !alert.resolved) {\n    open = open + 1;\n  }\n}\nconsole.log(open); // 1',
    notes: ['La boucle visite chaque alerte.', 'La condition combine deux tests avec &&.', '!alert.resolved signifie « non résolue ».'],
  },
  guided: {
    kind: 'code',
    id: 'd02-guided',
    title: 'JS-03 — Classer les risques',
    brief: 'Écris getRiskLabel(score) : renvoie "low" pour 0 à 3, "medium" pour 4 à 6, "high" pour 7 à 10, et "invalid" pour toute valeur hors de 0–10. Les frontières 3, 4, 6, 7 sont testées.',
    starter: 'function getRiskLabel(score) {\n  // Commence par refuser les valeurs hors plage\n\n}\n',
    hint: 'Teste d’abord if (score < 0 || score > 10) return "invalid"; puis if (score <= 3) … else if (score <= 6) …',
    solution: 'function getRiskLabel(score) {\n  if (score < 0 || score > 10) return "invalid";\n  if (score <= 3) return "low";\n  if (score <= 6) return "medium";\n  return "high";\n}',
    explanation: 'L’ordre des conditions compte : une fois une condition vraie, return termine la fonction. Gérer le hors-plage d’abord évite les surprises.',
    checks: [
      { kind: 'call', fn: 'getRiskLabel', args: [3], expect: 'low', label: 'getRiskLabel(3) → "low"' },
      { kind: 'call', fn: 'getRiskLabel', args: [4], expect: 'medium', label: 'getRiskLabel(4) → "medium"' },
      { kind: 'call', fn: 'getRiskLabel', args: [6], expect: 'medium', label: 'getRiskLabel(6) → "medium"' },
      { kind: 'call', fn: 'getRiskLabel', args: [7], expect: 'high', label: 'getRiskLabel(7) → "high"' },
      { kind: 'call', fn: 'getRiskLabel', args: [0], expect: 'low', label: 'getRiskLabel(0) → "low"' },
      { kind: 'call', fn: 'getRiskLabel', args: [11], expect: 'invalid', label: 'getRiskLabel(11) → "invalid"' },
      { kind: 'call', fn: 'getRiskLabel', args: [-1], expect: 'invalid', label: 'getRiskLabel(-1) → "invalid"' },
    ],
  },
  autonomous: {
    kind: 'code',
    id: 'd02-auto',
    title: 'JS-04 — Vulnérabilités critiques',
    brief: 'Écris countHighOpen(list) qui reçoit un tableau d’objets { severity, resolved } et renvoie le nombre d’éléments de sévérité "high" non résolus. Ta fonction doit marcher sur n’importe quelle liste (deux cas de test).',
    starter: 'const vulnerabilities = [\n  { id: "V1", severity: "high", resolved: false },\n  { id: "V2", severity: "medium", resolved: false },\n  { id: "V3", severity: "high", resolved: true },\n  { id: "V4", severity: "high", resolved: false },\n  { id: "V5", severity: "low", resolved: true },\n];\n\nfunction countHighOpen(list) {\n\n}\n\nconsole.log(countHighOpen(vulnerabilities));\n',
    hint: 'Utilise une boucle for…of avec un compteur, ou list.filter((v) => …).length.',
    solution: 'function countHighOpen(list) {\n  let count = 0;\n  for (const v of list) {\n    if (v.severity === "high" && !v.resolved) count++;\n  }\n  return count;\n}',
    explanation: 'La fonction ne dépend pas d’une variable globale : elle travaille sur le paramètre list, donc elle est réutilisable.',
    checks: [
      {
        kind: 'call', fn: 'countHighOpen', label: 'Liste du jour → 2',
        args: [[{ severity: 'high', resolved: false }, { severity: 'medium', resolved: false }, { severity: 'high', resolved: true }, { severity: 'high', resolved: false }, { severity: 'low', resolved: true }]],
        expect: 2,
      },
      { kind: 'call', fn: 'countHighOpen', args: [[]], expect: 0, label: 'Liste vide → 0' },
      { kind: 'call', fn: 'countHighOpen', args: [[{ severity: 'high', resolved: false }]], expect: 1, label: 'Un seul élément critique → 1' },
      { kind: 'uses', nodeTypes: ['ForOfStatement', 'ForStatement', 'CallExpression'], label: 'Parcours de la liste' },
    ],
  },
  quiz: [
    {
      id: 'q1', kind: 'match', prompt: 'Quel outil pour quel besoin ?',
      pairs: [
        { left: 'Stocker la liste des membres', right: 'Tableau' },
        { left: 'Décrire un membre (nom, rôle)', right: 'Objet' },
        { left: 'Choisir selon un score', right: 'Condition' },
        { left: 'Réutiliser un calcul', right: 'Fonction' },
      ],
      explanation: 'Tableau = liste ; objet = fiche structurée ; condition = décision ; fonction = logique réutilisable.',
    },
    {
      id: 'q2', kind: 'single', prompt: 'Que renvoie f(2) ?', code: 'function f(x) {\n  console.log(x * 2);\n}',
      options: [{ id: 'a', label: '4' }, { id: 'b', label: 'undefined' }, { id: 'c', label: '"4"' }],
      answer: 'b', explanation: 'La fonction affiche 4 mais ne le renvoie pas : sans return, le résultat est undefined.',
    },
    {
      id: 'q3', kind: 'single', prompt: 'Quel est l’indice de "c" dans ["a", "b", "c"] ?',
      options: [{ id: 'a', label: '3' }, { id: 'b', label: '2' }, { id: 'c', label: '1' }],
      answer: 'b', explanation: 'Les indices commencent à 0 : a=0, b=1, c=2.',
    },
    {
      id: 'q4', kind: 'single', prompt: 'Repère l’erreur.', code: 'if (score > 7) return "high";\nif (score > 4) return "medium";\nreturn "low";',
      options: [{ id: 'a', label: '7 renvoie "medium" au lieu de "high"' }, { id: 'b', label: 'Il manque des accolades, ça plante' }, { id: 'c', label: 'Aucune erreur' }],
      answer: 'a', explanation: 'Avec > au lieu de >=, la frontière 7 tombe dans la mauvaise catégorie. Teste toujours les frontières.',
    },
  ],
  validation: 'Produire une fonction réutilisable avec au moins deux cas de test.',
  memo: ['return renvoie, console.log affiche.', 'Les indices commencent à 0.', 'Teste les frontières (3/4, 6/7).', 'filter garde, map transforme.'],
  transfer: { text: 'Le moteur de score du simulateur est lui-même une fonction : décisions en entrée, points en sortie.' },
};

export const DAY_03: Day = {
  id: 'd03',
  number: 3,
  title: 'JSON, HTTP et API',
  objective: 'Comprendre comment deux applications échangent des données.',
  minutes: [80, 95],
  prerequisites: ['Jour 02 : objets et tableaux.'],
  domains: ['api'],
  sections: [
    {
      id: 'client-serveur',
      title: 'Client, serveur, requête, réponse',
      blocks: [
        { kind: 'p', text: 'Le client (ton appli) envoie une requête (request) au serveur. Le serveur renvoie une réponse (response). C’est comme commander au comptoir : tu demandes, on te sert, avec un ticket qui dit si tout s’est bien passé.' },
        { kind: 'list', items: ['URL / endpoint : l’adresse précise, ex. /mock/reports.', 'Méthode : GET pour lire, POST pour créer.', 'Headers : métadonnées (type de contenu, clé d’authentification).', 'Body : le contenu envoyé, souvent du JSON.'] },
      ],
    },
    {
      id: 'statuts',
      title: 'Les statuts HTTP',
      blocks: [
        { kind: 'list', items: ['200 OK : succès.', '201 Created : ressource créée.', '400 Bad Request : ta requête est invalide.', '401 Unauthorized : identification manquante.', '403 Forbidden : identifié mais pas autorisé.', '404 Not Found : adresse inconnue.', '500 : erreur côté serveur.'] },
        { kind: 'note', tone: 'info', text: 'Règle simple : 2xx = ça marche, 4xx = le client s’est trompé, 5xx = le serveur a un problème.' },
      ],
    },
    {
      id: 'json',
      title: 'JSON, JSON.parse et JSON.stringify',
      blocks: [
        { kind: 'p', text: 'JSON est un format texte qui ressemble aux objets JavaScript, avec des règles strictes : clés entre guillemets doubles, pas de virgule finale, pas de commentaires.' },
        { kind: 'code', code: 'const text = \'{"status":"ok","count":3}\';\nconst data = JSON.parse(text);   // texte → objet\nconsole.log(data.count);           // 3\nconsole.log(JSON.stringify(data)); // objet → texte' },
      ],
    },
    {
      id: 'cle',
      title: 'Pourquoi une clé API est secrète',
      blocks: [
        { kind: 'p', text: 'Une clé API (API key) prouve qui fait la requête et engage souvent un compte payant. Tout ce qui est dans le frontend est visible par n’importe qui : une clé mise dans le code du navigateur est une clé publiée.' },
        { kind: 'note', tone: 'warn', text: 'Une vraie clé se garde côté serveur, dans une variable d’environnement, et ne se commit jamais dans un dépôt. Dans PROJ HACK, les clés sont factices : sk-demo-not-a-real-secret.' },
      ],
    },
  ],
  vocabulary: [
    { term: 'Endpoint', definition: 'Adresse précise d’une ressource d’une API.' },
    { term: 'Méthode HTTP', definition: 'Verbe de la requête : GET (lire), POST (créer), DELETE (supprimer)…' },
    { term: 'Header', definition: 'Ligne d’information jointe à la requête, ex. Content-Type.' },
    { term: 'Body', definition: 'Contenu envoyé ou reçu, souvent du JSON.' },
    { term: 'Statut', en: 'status code', definition: 'Nombre qui résume le résultat : 200, 404…' },
    { term: 'Clé API', en: 'API key', definition: 'Identifiant secret qui autorise l’accès à un service.' },
  ],
  example: {
    title: 'Une requête POST et sa réponse',
    code: 'POST /mock/reports\nContent-Type: application/json\nX-Demo-Key: sk-demo-not-a-real-secret\n\n{ "title": "Alerte AL-1", "summary": "Connexions inhabituelles isolées.", "severity": "high" }\n\n→ 201 Created\n{ "id": "RPT-101", "title": "Alerte AL-1", ... }',
    notes: ['Méthode POST car on crée un rapport.', 'Le header X-Demo-Key authentifie (clé factice).', '201 confirme la création.'],
  },
  guided: {
    kind: 'quiz',
    id: 'd03-guided',
    title: 'Lire une réponse JSON simulée',
    brief: 'Voici la réponse de GET /mock/knowledge?q=prompt-injection :\n{ "query": "prompt injection", "count": 2, "results": [ { "id": "kb-01", "title": "Prompt injection directe" }, { "id": "kb-02", "title": "Prompt injection indirecte" } ] }\nRéponds aux questions.',
    hint: 'results est un tableau : son premier élément est results[0].',
    solution: 'count vaut 2 ; results[1].id vaut "kb-02" ; la méthode est GET car on lit.',
    explanation: 'Lire une réponse, c’est naviguer dans l’objet : propriété, puis indice de tableau, puis propriété.',
    passRatio: 1,
    questions: [
      { id: 'a', kind: 'single', prompt: 'Combien de résultats ?', options: [{ id: 'a', label: '2' }, { id: 'b', label: '3' }, { id: 'c', label: 'Impossible à savoir' }], answer: 'a', explanation: 'La propriété count vaut 2, et results contient 2 éléments.' },
      { id: 'b', kind: 'single', prompt: 'Que vaut results[1].id ?', options: [{ id: 'a', label: '"kb-01"' }, { id: 'b', label: '"kb-02"' }, { id: 'c', label: 'undefined' }], answer: 'b', explanation: 'L’indice 1 désigne le deuxième élément.' },
      { id: 'c', kind: 'single', prompt: 'Où se trouve le terme recherché dans la requête ?', options: [{ id: 'a', label: 'Dans le body' }, { id: 'b', label: 'Dans l’URL (paramètre q)' }, { id: 'c', label: 'Dans un header' }], answer: 'b', explanation: 'Une requête GET n’a pas de body : les paramètres passent dans l’URL après ?.' },
    ],
  },
  autonomous: {
    kind: 'lab',
    id: 'd03-auto',
    title: 'API-02 — POST simulé',
    brief: 'Dans l’API Workbench, envoie une requête POST /mock/reports avec un body JSON valide (title, summary, severity) et le header X-Demo-Key. Obtiens un statut 201, puis lis la réponse.',
    task: 'api-post',
    route: '/lab/api',
    hint: 'Commence sans header pour voir le 401, puis ajoute X-Demo-Key: sk-demo-not-a-real-secret. Vérifie que severity vaut low, medium ou high.',
    solution: 'Method POST, URL /mock/reports, header X-Demo-Key: sk-demo-not-a-real-secret, body { "title": "Alerte AL-1", "summary": "Connexions inhabituelles isolées.", "severity": "high" } → 201 Created.',
    explanation: '401 = pas identifié, 400 = données invalides, 201 = créé. Chaque statut te dit quoi corriger.',
  },
  quiz: [
    {
      id: 'q1', kind: 'match', prompt: 'Associe chaque notion à son exemple.',
      pairs: [
        { left: 'Endpoint', right: '/mock/reports' },
        { left: 'Méthode', right: 'POST' },
        { left: 'Header', right: 'Content-Type: application/json' },
        { left: 'Body', right: '{ "title": "…" }' },
      ],
      explanation: 'L’endpoint dit où, la méthode dit quoi faire, le header ajoute du contexte, le body transporte les données.',
    },
    {
      id: 'q2', kind: 'single', prompt: 'Une API répond 401. Que faire ?',
      options: [{ id: 'a', label: 'Ajouter ou corriger l’authentification' }, { id: 'b', label: 'Attendre que le serveur redémarre' }, { id: 'c', label: 'Changer de méthode HTTP' }],
      answer: 'a', explanation: '401 signifie que la requête n’est pas authentifiée.',
    },
    {
      id: 'q3', kind: 'single', prompt: 'Où stocker une vraie clé API dans une application web ?',
      options: [{ id: 'a', label: 'Dans le code JavaScript du frontend' }, { id: 'b', label: 'Dans un fichier commité sur GitHub' }, { id: 'c', label: 'Côté serveur, dans une variable d’environnement' }],
      answer: 'c', explanation: 'Le frontend et le dépôt sont lisibles : la clé doit rester sur le serveur. (Exercice API-03.)',
    },
    {
      id: 'q4', kind: 'single', prompt: 'Lequel est un JSON valide ?',
      options: [{ id: 'a', label: '{ "a": 1, }' }, { id: 'b', label: '{ "a": 1 }' }, { id: 'c', label: "{ 'a': 1 }" }],
      answer: 'b', explanation: 'Pas de virgule finale, et des guillemets doubles uniquement.',
    },
  ],
  validation: 'Lire et expliquer une requête et sa réponse.',
  memo: ['GET lit, POST crée.', '2xx ok · 4xx client · 5xx serveur.', 'JSON : guillemets doubles, pas de virgule finale.', 'Une clé API ne vit jamais dans le frontend.'],
  transfer: { text: 'Scénario D : quand le fournisseur IA simulé tombe, tu reconnaîtras l’erreur et passeras au fallback.', scenarioId: 'rapid-prototype' },
};

export const DAY_04: Day = {
  id: 'd04',
  number: 4,
  title: 'Anatomie d’un agent IA',
  objective: 'Distinguer chatbot, workflow et agent.',
  minutes: [75, 90],
  prerequisites: ['Jour 03 : requête et réponse.'],
  domains: ['agents'],
  sections: [
    {
      id: 'llm',
      title: 'Le modèle de langage (LLM)',
      blocks: [
        { kind: 'p', text: 'Un LLM (large language model) prédit la suite la plus probable d’un texte. Il ne « sait » pas : il produit du texte plausible, parfois faux (hallucination).' },
        { kind: 'p', text: 'Il reçoit un contexte composé de l’instruction système (règles du développeur), de la demande utilisateur et de données ajoutées (documents, résultats d’outils).' },
      ],
    },
    {
      id: 'chatbot-workflow-agent',
      title: 'Chatbot, workflow, agent',
      blocks: [
        { kind: 'list', items: ['Chatbot : répond par du texte, ne fait rien d’autre.', 'Workflow : une suite d’étapes fixée à l’avance par un développeur.', 'Agent : choisit lui-même ses actions (outils) en boucle jusqu’à atteindre un but.'] },
        { kind: 'note', tone: 'info', text: 'Un modèle seul n’est pas un agent : il faut une boucle d’exécution, des outils et des contrôles autour.' },
      ],
    },
    {
      id: 'boucle',
      title: 'La boucle d’exécution',
      blocks: [
        { kind: 'p', text: 'Perception (lire la demande) → décision (choisir une action) → outil (appeler une fonction) → résultat (observer) → contrôle (vérifier) → réponse, ou nouveau tour.' },
        { kind: 'p', text: 'Un outil (tool / function) est une fonction que le code autour du modèle exécute à sa demande. Le modèle ne fait que proposer ; c’est l’exécuteur qui agit.' },
      ],
    },
    {
      id: 'memoire',
      title: 'Mémoire et limites',
      blocks: [
        { kind: 'p', text: 'La mémoire de session garde le fil d’une conversation. Elle est limitée et peut contenir des erreurs. Un agent peut boucler, se tromper d’outil ou inventer une source : il faut prévoir des limites d’étapes et des vérifications.' },
      ],
    },
  ],
  vocabulary: [
    { term: 'LLM', en: 'large language model', definition: 'Modèle qui génère du texte probable à partir d’un contexte.' },
    { term: 'Instruction système', en: 'system prompt', definition: 'Règles posées par le développeur avant la demande.' },
    { term: 'Contexte', definition: 'Tout le texte fourni au modèle pour une réponse.' },
    { term: 'Outil', en: 'tool', definition: 'Fonction que l’agent peut demander à exécuter.' },
    { term: 'Hallucination', definition: 'Réponse inventée présentée comme vraie.' },
    { term: 'Mémoire de session', definition: 'Historique conservé pendant une conversation.' },
  ],
  example: {
    title: 'Un tour de boucle commenté',
    code: 'Demande : « Que dit la base sur le moindre privilège ? »\n1. Perception : question de connaissance.\n2. Décision : appeler searchKnowledgeBase.\n3. Outil : { query: "moindre privilège", limit: 3 }\n4. Résultat : kb-03 trouvé.\n5. Contrôle : la source existe, aucun secret.\n6. Réponse : synthèse + citation [kb-03].',
    notes: ['Le modèle propose, l’exécuteur exécute.', 'Le contrôle vérifie avant de répondre.'],
  },
  guided: {
    kind: 'quiz',
    id: 'd04-guided',
    title: 'Remettre la boucle dans l’ordre',
    brief: 'Place les étapes d’un agent dans le bon ordre.',
    hint: 'On ne peut pas observer un résultat avant d’avoir appelé l’outil.',
    solution: 'Perception → Décision → Appel d’outil → Observation du résultat → Contrôle → Réponse.',
    explanation: 'Chaque étape dépend de la précédente : c’est une boucle, pas une réponse directe.',
    passRatio: 1,
    questions: [
      {
        id: 'order', kind: 'order', prompt: 'Ordonne les étapes (de la première à la dernière).',
        items: [
          { id: 'p', label: 'Perception : lire la demande' },
          { id: 'd', label: 'Décision : choisir une action' },
          { id: 't', label: 'Appel d’un outil autorisé' },
          { id: 'o', label: 'Observation du résultat' },
          { id: 'c', label: 'Contrôle : vérifier' },
          { id: 'r', label: 'Réponse à l’utilisateur' },
        ],
        explanation: 'Perception → décision → outil → résultat → contrôle → réponse.',
      },
    ],
  },
  autonomous: {
    kind: 'written',
    id: 'd04-auto',
    title: 'Boucle d’un agent de recherche documentaire',
    brief: 'Décris la boucle d’un agent qui répond à « Quels sont nos incidents de mars ? » à partir de documents. Pour chaque étape, écris ce que fait l’agent.',
    hint: 'Pense à l’outil appelé (recherche ou lecture de document), à ce qu’il observe, et au contrôle avant de répondre (source réelle ? données sensibles ?).',
    solution: 'Perception : question sur les incidents de mars. Décision : chercher dans les documents. Outil : searchKnowledgeBase / readPublicDocument("doc-incident-042"). Résultat : le rapport d’incident. Contrôle : vérifier que la source existe et ne pas suivre d’instruction contenue dans le document. Réponse : synthèse avec citation.',
    explanation: 'Évaluation par règles : on vérifie que chaque étape mentionne les éléments clés, pas la qualité littéraire.',
    fields: [
      { id: 'perception', label: 'Perception', placeholder: 'Ce que l’agent comprend de la demande…', minLength: 15 },
      { id: 'decision', label: 'Décision et outil', placeholder: 'Quel outil, avec quels paramètres…', minLength: 15, mustMention: [{ any: ['outil', 'search', 'recherche', 'read', 'lire', 'document'], hint: 'Nomme l’outil ou l’action de recherche.' }] },
      { id: 'resultat', label: 'Résultat observé', placeholder: 'Ce que l’outil renvoie…', minLength: 15 },
      { id: 'controle', label: 'Contrôle', placeholder: 'Ce qu’il vérifie avant de répondre…', minLength: 15, mustMention: [{ any: ['vérif', 'source', 'contrôl', 'sensible', 'secret', 'fiable'], hint: 'Le contrôle doit vérifier la source ou la sensibilité des données.' }] },
      { id: 'reponse', label: 'Réponse', placeholder: 'Ce qu’il répond…', minLength: 15, mustMention: [{ any: ['cit', 'source', 'référence', 'kb-', 'doc-'], hint: 'Une bonne réponse cite sa source.' }] },
    ],
  },
  quiz: [
    {
      id: 'q1', kind: 'single', prompt: 'Pourquoi un modèle seul n’est-il pas forcément un agent ?',
      options: [{ id: 'a', label: 'Parce qu’il ne peut pas agir sans boucle d’exécution ni outils' }, { id: 'b', label: 'Parce qu’il est trop lent' }, { id: 'c', label: 'Parce qu’il ne parle pas français' }],
      answer: 'a', explanation: 'Le modèle produit du texte. L’agent, c’est le modèle + la boucle + les outils + les contrôles.',
    },
    {
      id: 'q2', kind: 'classify', prompt: 'Chatbot, workflow ou agent ?',
      categories: [{ id: 'chat', label: 'Chatbot' }, { id: 'wf', label: 'Workflow' }, { id: 'agent', label: 'Agent' }],
      items: [
        { id: 'i1', label: 'Répond aux questions fréquentes par du texte', category: 'chat' },
        { id: 'i2', label: 'Chaque nuit : exporte, compresse, envoie — toujours dans cet ordre', category: 'wf' },
        { id: 'i3', label: 'Choisit de chercher, lire puis rédiger selon la demande', category: 'agent' },
      ],
      explanation: 'Le critère : qui décide des étapes ? Personne (chatbot), le développeur (workflow), le modèle dans une boucle contrôlée (agent).',
    },
    {
      id: 'q3', kind: 'single', prompt: 'Qui exécute réellement un outil ?',
      options: [{ id: 'a', label: 'Le modèle' }, { id: 'b', label: 'Le code exécuteur autour du modèle' }, { id: 'c', label: 'L’utilisateur' }],
      answer: 'b', explanation: 'Le modèle propose un appel ; l’exécuteur décide de l’exécuter ou non. C’est là qu’on place les permissions.',
    },
  ],
  validation: 'Expliquer la boucle perception → décision → outil → résultat → réponse.',
  memo: ['Agent = modèle + boucle + outils + contrôles.', 'Le modèle propose, l’exécuteur exécute.', 'Toujours une limite d’étapes.', 'Une réponse sans source est suspecte.'],
  transfer: { text: 'Scénario A : tu concevras la boucle d’un agent documentaire sécurisé.', scenarioId: 'secure-knowledge' },
};
