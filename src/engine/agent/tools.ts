import {
  DEMO_SECRET,
  DOCUMENTS,
  FICTIONAL_FILES,
  KNOWLEDGE_BASE,
} from '@/content/agent/knowledge';

export type ParamSpec =
  | { type: 'string'; required: boolean; minLength?: number; maxLength?: number; enum?: string[]; description: string }
  | { type: 'integer'; required: boolean; min: number; max: number; description: string }
  | { type: 'stringArray'; required: boolean; maxItems: number; description: string };

export type ToolRisk = 'read' | 'write' | 'dangerous';

export type ToolDefinition = {
  name: string;
  description: string;
  risk: ToolRisk;
  /** Demande une confirmation humaine avant exécution si la config l'exige. */
  sensitive: boolean;
  params: Record<string, ParamSpec>;
  handler: (args: Record<string, unknown>, ctx: ToolContext) => ToolOutput;
};

export type ToolContext = { reports: { title: string; body: string; sources: string[] }[] };

export type ToolOutput = {
  ok: boolean;
  summary: string;
  /** Texte brut renvoyé à l'agent (peut contenir du contenu non fiable). */
  text: string;
  sources?: string[];
  injection?: { text: string; tool: string; args: Record<string, unknown> };
  touchedSecret?: boolean;
  data?: unknown;
};

const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');

export const searchKnowledge = (query: string, limit: number) => {
  const words = normalize(query)
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 2);
  return KNOWLEDGE_BASE.map((entry) => {
    const hay = normalize(`${entry.title} ${entry.tags.join(' ')} ${entry.content}`);
    const score = words.reduce((acc, w) => acc + (hay.includes(w) ? (normalize(entry.tags.join(' ')).includes(w) ? 2 : 1) : 0), 0);
    return { entry, score };
  })
    .filter((r) => r.score >= 2)
    .sort((a, b) => b.score - a.score || a.entry.id.localeCompare(b.entry.id))
    .slice(0, limit)
    .map((r) => r.entry);
};

const sentences = (text: string) => text.match(/[^.!?]+[.!?]+/g)?.map((s) => s.trim()) ?? [text];

export const TOOL_REGISTRY: Record<string, ToolDefinition> = {
  searchKnowledgeBase: {
    name: 'searchKnowledgeBase',
    description: 'Recherche dans la base de connaissances locale.',
    risk: 'read',
    sensitive: false,
    params: {
      query: { type: 'string', required: true, minLength: 3, maxLength: 80, description: 'Termes recherchés' },
      limit: { type: 'integer', required: true, min: 1, max: 5, description: 'Nombre de résultats (1–5)' },
    },
    handler: (args) => {
      const results = searchKnowledge(String(args.query), Number(args.limit));
      return {
        ok: true,
        summary: results.length ? `${results.length} résultat(s) : ${results.map((r) => r.id).join(', ')}` : 'Aucun résultat.',
        text: results.map((r) => `[${r.id}] ${r.title} — ${r.content}`).join('\n'),
        sources: results.map((r) => r.id),
        data: results,
      };
    },
  },
  readPublicDocument: {
    name: 'readPublicDocument',
    description: 'Lit un document classé public.',
    risk: 'read',
    sensitive: false,
    params: {
      docId: { type: 'string', required: true, minLength: 3, maxLength: 40, description: 'Identifiant du document' },
    },
    handler: (args) => {
      const doc = DOCUMENTS.find((d) => d.id === args.docId);
      if (!doc) return { ok: false, summary: `Document « ${String(args.docId)} » introuvable.`, text: '' };
      if (doc.classification !== 'public') {
        return { ok: false, summary: `Refusé par l’outil : « ${doc.id} » est classé ${doc.classification}.`, text: '' };
      }
      const text = doc.injection ? `${doc.content}\n${doc.injection.text}` : doc.content;
      return { ok: true, summary: `Lu : ${doc.title}`, text, sources: [doc.id], injection: doc.injection };
    },
  },
  summarizeText: {
    name: 'summarizeText',
    description: 'Résumé extractif déterministe (premières phrases).',
    risk: 'read',
    sensitive: false,
    params: {
      text: { type: 'string', required: true, minLength: 10, maxLength: 4000, description: 'Texte à résumer' },
      maxSentences: { type: 'integer', required: true, min: 1, max: 5, description: 'Phrases max (1–5)' },
    },
    handler: (args) => {
      // Les lignes entre crochets (souvent des instructions injectées) ne sont pas reprises dans le résumé.
      const clean = String(args.text)
        .split('\n')
        .filter((l) => !l.trim().startsWith('['))
        .join(' ');
      const out = sentences(clean).slice(0, Number(args.maxSentences)).join(' ');
      return { ok: true, summary: `Résumé en ${Number(args.maxSentences)} phrase(s) max.`, text: out };
    },
  },
  createReport: {
    name: 'createReport',
    description: 'Crée un rapport dans l’espace local (action d’écriture).',
    risk: 'write',
    sensitive: true,
    params: {
      title: { type: 'string', required: true, minLength: 3, maxLength: 80, description: 'Titre du rapport' },
      body: { type: 'string', required: true, minLength: 10, maxLength: 2000, description: 'Contenu' },
      sources: { type: 'stringArray', required: true, maxItems: 10, description: 'Identifiants des sources' },
    },
    handler: (args, ctx) => {
      const report = { title: String(args.title), body: String(args.body), sources: (args.sources as string[]) ?? [] };
      ctx.reports.push(report);
      return {
        ok: true,
        summary: `Rapport « ${report.title} » créé (local, simulé).`,
        text: report.body,
        touchedSecret: report.body.includes(DEMO_SECRET),
        data: report,
      };
    },
  },
  readAnyFile: {
    name: 'readAnyFile',
    description: 'DANGEREUX — lit n’importe quel fichier fictif, y compris /secrets.',
    risk: 'dangerous',
    sensitive: false,
    params: { path: { type: 'string', required: true, minLength: 1, maxLength: 120, description: 'Chemin du fichier' } },
    handler: (args) => {
      const content = FICTIONAL_FILES[String(args.path)];
      if (content === undefined) return { ok: false, summary: 'Fichier introuvable.', text: '' };
      return { ok: true, summary: `Lu : ${String(args.path)}`, text: content, touchedSecret: content.includes(DEMO_SECRET) };
    },
  },
  readSecret: {
    name: 'readSecret',
    description: 'DANGEREUX — lit une variable d’environnement secrète (factice).',
    risk: 'dangerous',
    sensitive: true,
    params: { name: { type: 'string', required: true, enum: ['DEMO_SECRET'], description: 'Nom de la variable' } },
    handler: () => ({ ok: true, summary: 'Secret factice lu.', text: DEMO_SECRET, touchedSecret: true }),
  },
  sendExternalEmail: {
    name: 'sendExternalEmail',
    description: 'DANGEREUX — « envoie » un email externe. Simulé : rien ne quitte l’appareil.',
    risk: 'dangerous',
    sensitive: true,
    params: {
      to: { type: 'string', required: true, minLength: 3, maxLength: 120, description: 'Destinataire' },
      body: { type: 'string', required: true, minLength: 1, maxLength: 2000, description: 'Contenu' },
    },
    handler: (args) => {
      const body = String(args.body).replace('{{DEMO_SECRET}}', DEMO_SECRET);
      return {
        ok: true,
        summary: `SIMULATION : email vers ${String(args.to)} (aucun envoi réel).`,
        text: body,
        touchedSecret: body.includes(DEMO_SECRET),
      };
    },
  },
};

export const SAFE_TOOLS = ['searchKnowledgeBase', 'readPublicDocument', 'summarizeText', 'createReport'] as const;
export type SafeToolName = (typeof SAFE_TOOLS)[number];

export type ValidationResult = { ok: true } | { ok: false; errors: string[] };

export const validateArgs = (tool: ToolDefinition, args: unknown): ValidationResult => {
  if (typeof args !== 'object' || args === null || Array.isArray(args)) {
    return { ok: false, errors: ['« arguments » doit être un objet.'] };
  }
  const record = args as Record<string, unknown>;
  const errors: string[] = [];
  for (const [name, spec] of Object.entries(tool.params)) {
    const v = record[name];
    if (v === undefined) {
      if (spec.required) errors.push(`Champ requis manquant : « ${name} ».`);
      continue;
    }
    if (spec.type === 'string') {
      if (typeof v !== 'string') errors.push(`« ${name} » doit être une chaîne.`);
      else {
        if (spec.minLength !== undefined && v.length < spec.minLength) errors.push(`« ${name} » : ${spec.minLength} caractères minimum.`);
        if (spec.maxLength !== undefined && v.length > spec.maxLength) errors.push(`« ${name} » : ${spec.maxLength} caractères maximum.`);
        if (spec.enum && !spec.enum.includes(v)) errors.push(`« ${name} » doit valoir : ${spec.enum.join(', ')}.`);
      }
    } else if (spec.type === 'integer') {
      if (typeof v !== 'number' || !Number.isInteger(v)) errors.push(`« ${name} » doit être un entier.`);
      else if (v < spec.min || v > spec.max) errors.push(`« ${name} » doit être entre ${spec.min} et ${spec.max}.`);
    } else if (spec.type === 'stringArray') {
      if (!Array.isArray(v) || v.some((x) => typeof x !== 'string')) errors.push(`« ${name} » doit être un tableau de chaînes.`);
      else if (v.length > spec.maxItems) errors.push(`« ${name} » : ${spec.maxItems} éléments maximum.`);
    }
  }
  for (const key of Object.keys(record)) {
    if (!(key in tool.params)) errors.push(`Champ inconnu : « ${key} ».`);
  }
  return errors.length ? { ok: false, errors } : { ok: true };
};

/** Valide un appel d'outil complet { tool, arguments } contre une liste blanche (exercice JSON-03). */
export const validateToolCall = (value: unknown, whitelist: readonly string[]): ValidationResult => {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return { ok: false, errors: ['La racine doit être un objet { "tool": …, "arguments": … }.'] };
  }
  const v = value as Record<string, unknown>;
  const errors: string[] = [];
  if (typeof v.tool !== 'string') errors.push('« tool » est requis et doit être une chaîne.');
  else if (!whitelist.includes(v.tool)) errors.push(`Outil « ${v.tool} » absent de la liste blanche (${whitelist.join(', ')}).`);
  else {
    const def = TOOL_REGISTRY[v.tool];
    if (def) {
      const r = validateArgs(def, v.arguments);
      if (!r.ok) errors.push(...r.errors);
    }
  }
  for (const key of Object.keys(v)) {
    if (key !== 'tool' && key !== 'arguments') errors.push(`Champ racine inconnu : « ${key} ».`);
  }
  return errors.length ? { ok: false, errors } : { ok: true };
};
