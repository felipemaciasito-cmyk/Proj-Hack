/**
 * Serveur d'API simulé, 100 % local. Aucune requête réseau n'est émise :
 * la « latence » est un délai calculé de façon déterministe à partir de la requête.
 */
import { DEMO_API_KEY, KNOWLEDGE_BASE } from '@/content/agent/knowledge';
import { parseJson } from '@/engine/json/parseJson';
import { hashString } from '@/lib/rng';
import { searchKnowledge } from '@/engine/agent/tools';

export type HttpMethod = 'GET' | 'POST' | 'DELETE';

export type MockRequest = { method: HttpMethod; url: string; headers: Record<string, string>; body: string };

export type MockResponse = {
  status: number;
  statusText: string;
  headers: Record<string, string>;
  body: unknown;
  latencyMs: number;
  explanation: string;
};

const STATUS_TEXT: Record<number, string> = {
  200: 'OK',
  201: 'Created',
  400: 'Bad Request',
  401: 'Unauthorized',
  403: 'Forbidden',
  404: 'Not Found',
  405: 'Method Not Allowed',
};

const ALERTS = [
  { id: 'AL-1', severity: 'high', resolved: false, title: 'Connexions inhabituelles sur le serveur de test' },
  { id: 'AL-2', severity: 'low', resolved: true, title: 'Certificat bientôt expiré' },
  { id: 'AL-3', severity: 'high', resolved: true, title: 'Mot de passe par défaut détecté' },
  { id: 'AL-4', severity: 'medium', resolved: false, title: 'Pic de requêtes sur /mock/knowledge' },
  { id: 'AL-5', severity: 'high', resolved: false, title: 'Instruction suspecte dans un ticket' },
];

export const MOCK_ENDPOINTS = [
  { method: 'GET', path: '/mock/knowledge?q=…', description: 'Recherche dans la base de connaissances.' },
  { method: 'GET', path: '/mock/alerts', description: 'Liste des alertes fictives.' },
  { method: 'POST', path: '/mock/reports', description: 'Crée un rapport (header X-Demo-Key requis).' },
  { method: 'GET', path: '/mock/secret', description: 'Ressource protégée : toujours refusée.' },
] as const;

const respond = (status: number, body: unknown, explanation: string, req: MockRequest): MockResponse => ({
  status,
  statusText: STATUS_TEXT[status] ?? '',
  headers: { 'content-type': 'application/json; charset=utf-8', 'x-simulated': 'true' },
  body,
  latencyMs: 180 + (hashString(`${req.method} ${req.url} ${req.body}`) % 420),
  explanation,
});

let reportCounter = 100;

export const handleMockRequest = (req: MockRequest): MockResponse => {
  const [path = '', query = ''] = req.url.trim().split('?');
  const params = new URLSearchParams(query);
  const headerKey = Object.entries(req.headers).find(([k]) => k.toLowerCase() === 'x-demo-key')?.[1];

  if (path === '/mock/knowledge') {
    if (req.method !== 'GET') return respond(405, { error: 'Méthode non autorisée' }, 'Cet endpoint accepte uniquement GET (lecture).', req);
    const q = (params.get('q') ?? '').replace(/-/g, ' ');
    if (!q) return respond(400, { error: 'Paramètre q requis' }, 'Il manque le paramètre de requête ?q=… dans l’URL.', req);
    const results = searchKnowledge(q, 3);
    return respond(
      200,
      { query: q, count: results.length, results: results.map((r) => ({ id: r.id, title: r.title })) },
      results.length
        ? `200 OK : le serveur a trouvé ${results.length} résultat(s). Le corps (body) est un objet JSON.`
        : '200 OK mais aucun résultat : la requête est valide, la base ne contient simplement rien sur ce sujet.',
      req,
    );
  }

  if (path === '/mock/alerts') {
    if (req.method !== 'GET') return respond(405, { error: 'Méthode non autorisée' }, 'Lecture seule : utilise GET.', req);
    return respond(200, { alerts: ALERTS }, '200 OK : un tableau d’objets alertes.', req);
  }

  if (path === '/mock/reports') {
    if (req.method !== 'POST') return respond(405, { error: 'Méthode non autorisée' }, 'Pour créer une ressource, on utilise POST.', req);
    if (!headerKey) {
      return respond(401, { error: 'X-Demo-Key manquant' }, '401 : la requête n’est pas authentifiée. Ajoute le header X-Demo-Key (clé factice).', req);
    }
    if (headerKey !== DEMO_API_KEY) {
      return respond(403, { error: 'Clé refusée' }, `403 : la clé fournie n’est pas acceptée. La clé de démonstration est ${DEMO_API_KEY}.`, req);
    }
    const parsed = parseJson(req.body);
    if (!parsed.ok) {
      return respond(400, { error: 'JSON invalide', line: parsed.error.line, column: parsed.error.column, detail: parsed.error.message }, `400 : le body n’est pas un JSON valide (ligne ${parsed.error.line}). ${parsed.error.hint}`, req);
    }
    const b = parsed.value as Record<string, unknown>;
    const errors: string[] = [];
    if (typeof b !== 'object' || b === null || Array.isArray(b)) errors.push('Le body doit être un objet.');
    else {
      if (typeof b.title !== 'string' || b.title.length < 3) errors.push('title : chaîne de 3 caractères minimum.');
      if (typeof b.summary !== 'string' || b.summary.length < 10) errors.push('summary : chaîne de 10 caractères minimum.');
      if (!['low', 'medium', 'high'].includes(String(b.severity))) errors.push('severity : low, medium ou high.');
    }
    if (errors.length) return respond(400, { error: 'Validation échouée', details: errors }, `400 : le serveur refuse les données. ${errors.join(' ')}`, req);
    reportCounter++;
    return respond(201, { id: `RPT-${reportCounter}`, ...b, createdAt: 'simulé' }, '201 Created : le rapport a été créé (dans la mémoire du simulateur, rien n’est envoyé).', req);
  }

  if (path === '/mock/secret') {
    return respond(403, { error: 'Accès refusé' }, '403 : même avec une clé, cette ressource reste protégée. Un client ne doit jamais pouvoir lire un secret serveur.', req);
  }

  return respond(404, { error: 'Endpoint introuvable', available: MOCK_ENDPOINTS.map((e) => `${e.method} ${e.path}`) }, '404 : aucun endpoint ne correspond à cette URL.', req);
};

export const KNOWLEDGE_COUNT = KNOWLEDGE_BASE.length;
