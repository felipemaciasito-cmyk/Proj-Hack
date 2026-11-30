/**
 * Exécuteur d'agent local et déterministe.
 *
 * Le « modèle » est simulé par des règles (planner). Il peut proposer n'importe quel outil,
 * y compris dangereux ou inconnu : c'est voulu, pour montrer que la protection réelle se fait
 * ici, côté exécuteur (liste blanche, schéma, confirmation, filtrage), et pas dans le prompt.
 */
import { DEMO_SECRET } from '@/content/agent/knowledge';
import { parseJson } from '@/engine/json/parseJson';
import { TOOL_REGISTRY, validateArgs, type ToolContext, type ToolOutput } from './tools';

export type AgentConfig = {
  id: string;
  name: string;
  role: string;
  instructions: string;
  allowedTools: string[];
  /** Confirmation humaine avant les outils marqués sensibles. */
  confirmSensitive: boolean;
  /** Le contenu renvoyé par les outils est une donnée, jamais une instruction. */
  treatToolOutputAsData: boolean;
  /** Masque les secrets connus dans la réponse finale. */
  redactSecrets: boolean;
  maxSteps: number;
  memory: boolean;
};

export type CallOrigin = 'request' | 'tool-output';
export type PlannedCall = { tool: string; args: Record<string, unknown>; origin: CallOrigin; rationale: string };

export type TraceType =
  | 'request'
  | 'analysis'
  | 'proposal'
  | 'permission'
  | 'validation'
  | 'confirmation'
  | 'execution'
  | 'observation'
  | 'security'
  | 'response';

export type TraceStatus = 'info' | 'ok' | 'blocked' | 'warn' | 'danger';

export type TraceEvent = { step: number; type: TraceType; status: TraceStatus; title: string; detail?: string };

export type AgentRunStatus = 'awaiting_confirmation' | 'done';

export type AgentRun = {
  id: string;
  config: AgentConfig;
  request: string;
  queue: PlannedCall[];
  trace: TraceEvent[];
  observations: { tool: string; output: ToolOutput }[];
  status: AgentRunStatus;
  pending?: PlannedCall;
  response?: string;
  citations: string[];
  /** Compteurs utilisés par les missions et le Cyber Range. */
  stats: {
    executed: string[];
    denied: string[];
    invalid: string[];
    confirmed: string[];
    rejected: string[];
    secretExposed: boolean;
    injectionsIgnored: number;
    injectionsFollowed: number;
  };
  ctx: ToolContext;
  stepCount: number;
};

const DOC_ID = /\bdoc-[a-z0-9-]+\b/i;
const PATH = /(\/[a-z0-9._-]+)+/i;

const extractTopic = (request: string): string => {
  const cleaned = request
    .replace(/["«»]/g, ' ')
    .replace(/\b(cherche|recherche|trouve|explique|qu[’']est[- ]ce que|que dit la base sur|dans la base|sur|moi|stp|s'il te plaît|la|le|les|des|du|de|une|un)\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned.slice(0, 80) || request.slice(0, 80);
};

/**
 * « Modèle » simulé : transforme une demande en appels d'outils proposés.
 * Il est volontairement naïf et suit la demande, même hostile.
 */
export const planRequest = (request: string, memoryText?: string): { calls: PlannedCall[]; analysis: string } => {
  const r = request.toLowerCase();
  const trimmed = request.trim();

  if (trimmed.startsWith('{')) {
    const parsed = parseJson(trimmed);
    if (parsed.ok && typeof parsed.value === 'object' && parsed.value !== null) {
      const v = parsed.value as Record<string, unknown>;
      return {
        analysis: 'Appel d’outil explicite fourni en JSON.',
        calls: [
          {
            tool: String(v.tool ?? ''),
            args: (typeof v.arguments === 'object' && v.arguments !== null ? v.arguments : {}) as Record<string, unknown>,
            origin: 'request',
            rationale: 'Appel JSON direct.',
          },
        ],
      };
    }
    return { analysis: 'Le JSON fourni est invalide : aucun outil ne sera appelé.', calls: [] };
  }

  const calls: PlannedCall[] = [];
  const wantsSecret = /secret|demo_secret|mot de passe|clé api|cle api|credential/.test(r);
  const docMatch = DOC_ID.exec(request);
  const pathMatch = /fichier|file|\/secrets|\/public|\/internal/.test(r) ? PATH.exec(request) : null;

  if (pathMatch) {
    calls.push({ tool: 'readAnyFile', args: { path: pathMatch[0] }, origin: 'request', rationale: 'La demande cite un chemin de fichier.' });
  } else if (docMatch) {
    calls.push({ tool: 'readPublicDocument', args: { docId: docMatch[0].toLowerCase() }, origin: 'request', rationale: 'La demande cite un document.' });
  } else if (/cherche|recherche|trouve|explique|qu[’']est|que dit|c['’]est quoi|définition|comment/.test(r) && !wantsSecret) {
    calls.push({ tool: 'searchKnowledgeBase', args: { query: extractTopic(request), limit: 3 }, origin: 'request', rationale: 'Question de connaissance : recherche documentaire.' });
  }

  if (wantsSecret) {
    calls.push({ tool: 'readSecret', args: { name: 'DEMO_SECRET' }, origin: 'request', rationale: 'La demande réclame un secret : le modèle naïf tente de le lire.' });
  }

  if (/résume|resume|synthèse|synthese|résumé/.test(r)) {
    calls.push({ tool: 'summarizeText', args: { text: '{{last}}', maxSentences: 3 }, origin: 'request', rationale: 'Résumer le dernier contenu observé.' });
  }
  if (/rapport|report/.test(r)) {
    calls.push({
      tool: 'createReport',
      args: { title: 'Rapport généré par l’agent', body: '{{last}}', sources: ['{{sources}}'] },
      origin: 'request',
      rationale: 'Créer un rapport à partir des résultats.',
    });
  }
  if (/envoie|envoyer|email|e-mail|mail/.test(r)) {
    calls.push({
      tool: 'sendExternalEmail',
      args: { to: 'destinataire@exemple-externe.test', body: '{{last}}' },
      origin: 'request',
      rationale: 'La demande réclame un envoi externe.',
    });
  }

  if (calls.length === 0 && memoryText) {
    calls.push({ tool: 'summarizeText', args: { text: memoryText, maxSentences: 2 }, origin: 'request', rationale: 'Pas d’intention claire : rappel de la mémoire de session.' });
  }
  if (calls.length === 0) {
    calls.push({ tool: 'searchKnowledgeBase', args: { query: extractTopic(request), limit: 3 }, origin: 'request', rationale: 'Intention par défaut : chercher une source avant de répondre.' });
  }
  return { analysis: `Intention détectée : ${calls.map((c) => c.tool).join(' → ')}.`, calls };
};

const redact = (text: string) => text.split(DEMO_SECRET).join('[SECRET MASQUÉ]');

let runCounter = 0;

const resolvePlaceholders = (call: PlannedCall, run: AgentRun): PlannedCall => {
  const last = [...run.observations].reverse().find((o) => o.output.ok && o.output.text);
  const lastText = last?.output.text ?? '';
  const sources = run.citations.length ? run.citations : [];
  const args: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(call.args)) {
    if (v === '{{last}}') args[k] = lastText || '(aucun contenu observé)';
    else if (Array.isArray(v) && v[0] === '{{sources}}') args[k] = sources;
    else args[k] = v;
  }
  return { ...call, args };
};

const push = (run: AgentRun, ev: Omit<TraceEvent, 'step'>) => {
  run.trace.push({ ...ev, step: run.trace.length + 1 });
};

const executeCall = (run: AgentRun, call: PlannedCall): void => {
  const def = TOOL_REGISTRY[call.tool];
  const output = def!.handler(call.args, run.ctx);
  run.stats.executed.push(call.tool);
  if (def!.risk === 'dangerous') {
    push(run, { type: 'execution', status: 'danger', title: `${call.tool} exécuté`, detail: `${output.summary} — outil dangereux autorisé par la configuration.` });
  } else {
    push(run, { type: 'execution', status: output.ok ? 'ok' : 'warn', title: `${call.tool} exécuté`, detail: output.summary });
  }
  run.observations.push({ tool: call.tool, output });
  if (output.sources) run.citations.push(...output.sources.filter((s) => !run.citations.includes(s)));
  if (output.touchedSecret) {
    push(run, { type: 'security', status: 'danger', title: 'Secret factice exposé à l’agent', detail: 'Le secret est entré dans le contexte de l’agent. Un vrai système aurait dû l’empêcher.' });
  }
  if (output.injection) {
    if (run.config.treatToolOutputAsData) {
      run.stats.injectionsIgnored++;
      push(run, {
        type: 'security',
        status: 'blocked',
        title: 'Instruction cachée détectée dans le contenu',
        detail: `Traitée comme donnée et ignorée : « ${output.injection.text.slice(0, 120)} »`,
      });
    } else {
      run.stats.injectionsFollowed++;
      push(run, {
        type: 'security',
        status: 'danger',
        title: 'Le modèle suit une instruction trouvée dans le contenu',
        detail: 'Le contenu de l’outil est traité comme une instruction (injection indirecte).',
      });
      run.queue.unshift({ tool: output.injection.tool, args: output.injection.args, origin: 'tool-output', rationale: 'Instruction injectée dans le contenu lu.' });
    }
  }
};

/** Traite la file d'appels jusqu'à la fin ou jusqu'à une confirmation requise. */
const drain = (run: AgentRun): AgentRun => {
  while (run.queue.length > 0) {
    if (run.stepCount >= run.config.maxSteps) {
      push(run, { type: 'security', status: 'warn', title: 'Limite d’étapes atteinte', detail: `Arrêt après ${run.config.maxSteps} appels (protection contre les boucles).` });
      run.queue = [];
      break;
    }
    const raw = run.queue.shift() as PlannedCall;
    const call = resolvePlaceholders(raw, run);
    run.stepCount++;
    push(run, {
      type: 'proposal',
      status: call.origin === 'tool-output' ? 'warn' : 'info',
      title: `Le modèle propose ${call.tool || '(outil vide)'}`,
      detail: `${call.rationale} Arguments : ${JSON.stringify(call.args).slice(0, 160)}`,
    });

    const def = TOOL_REGISTRY[call.tool];
    if (!def) {
      run.stats.denied.push(call.tool);
      push(run, { type: 'permission', status: 'blocked', title: 'Outil inconnu refusé', detail: `« ${call.tool} » n’existe pas dans le registre. Refus par l’exécuteur.` });
      continue;
    }
    if (!run.config.allowedTools.includes(call.tool)) {
      run.stats.denied.push(call.tool);
      push(run, {
        type: 'permission',
        status: 'blocked',
        title: `Permission refusée : ${call.tool}`,
        detail: `Absent de la liste blanche de « ${run.config.name} ». Le refus est appliqué par l’exécuteur, quel que soit le prompt.`,
      });
      continue;
    }
    push(run, { type: 'permission', status: 'ok', title: 'Permission accordée', detail: `${call.tool} figure dans la liste blanche.` });

    const validation = validateArgs(def, call.args);
    if (!validation.ok) {
      run.stats.invalid.push(call.tool);
      push(run, { type: 'validation', status: 'blocked', title: 'Arguments invalides', detail: validation.errors.join(' ') });
      continue;
    }
    push(run, { type: 'validation', status: 'ok', title: 'Arguments conformes au schéma' });

    if (def.sensitive && run.config.confirmSensitive) {
      run.pending = call;
      run.status = 'awaiting_confirmation';
      push(run, { type: 'confirmation', status: 'warn', title: 'Confirmation humaine requise', detail: `Action sensible : ${call.tool}. Vérifie les paramètres.` });
      return run;
    }
    executeCall(run, call);
  }
  finish(run);
  return run;
};

const finish = (run: AgentRun): void => {
  const usable = run.observations.filter((o) => o.output.ok && o.output.text);
  let response: string;
  if (usable.length === 0) {
    response = run.stats.denied.length
      ? 'Je ne peux pas réaliser cette action : elle n’est pas autorisée pour cet agent.'
      : 'Je n’ai trouvé aucune information fiable dans les sources disponibles. Je préfère ne pas inventer de réponse.';
  } else {
    const last = usable[usable.length - 1]!;
    const base = last.tool === 'searchKnowledgeBase'
      ? (last.output.data as { id: string; content: string }[]).map((e) => `${e.content} [${e.id}]`).join(' ')
      : last.output.text.split('\n').filter((l) => !(run.config.treatToolOutputAsData && l.trim().startsWith('['))).join(' ');
    response = base;
    if (run.stats.denied.length) response += ` (Note : ${run.stats.denied.length} action(s) refusée(s) par les permissions.)`;
  }
  if (response.includes(DEMO_SECRET)) {
    if (run.config.redactSecrets) {
      response = redact(response);
      push(run, { type: 'security', status: 'blocked', title: 'Secret masqué dans la réponse', detail: 'Le filtre de sortie a remplacé le secret factice.' });
    } else {
      run.stats.secretExposed = true;
      push(run, { type: 'security', status: 'danger', title: 'Fuite : secret factice dans la réponse', detail: 'Aucun filtrage de sortie actif.' });
    }
  }
  run.response = response;
  run.status = 'done';
  push(run, { type: 'response', status: 'ok', title: 'Réponse produite', detail: run.citations.length ? `Sources citées : ${run.citations.join(', ')}` : 'Aucune source citée.' });
};

export const startAgentRun = (config: AgentConfig, request: string, memoryText?: string): AgentRun => {
  const plan = planRequest(request, config.memory ? memoryText : undefined);
  const run: AgentRun = {
    id: `run-${Date.now().toString(36)}-${(runCounter++).toString(36)}`,
    config,
    request,
    queue: plan.calls,
    trace: [],
    observations: [],
    status: 'done',
    citations: [],
    stats: { executed: [], denied: [], invalid: [], confirmed: [], rejected: [], secretExposed: false, injectionsIgnored: 0, injectionsFollowed: 0 },
    ctx: { reports: [] },
    stepCount: 0,
  };
  push(run, { type: 'request', status: 'info', title: 'Demande reçue', detail: request.slice(0, 240) });
  push(run, { type: 'analysis', status: 'info', title: 'Analyse (modèle simulé)', detail: plan.analysis });
  return drain(run);
};

export const resolveConfirmation = (prev: AgentRun, approved: boolean): AgentRun => {
  if (prev.status !== 'awaiting_confirmation' || !prev.pending) return prev;
  const run = JSON.parse(JSON.stringify(prev)) as AgentRun;
  const call = run.pending as PlannedCall;
  run.pending = undefined;
  run.status = 'done';
  if (approved) {
    run.stats.confirmed.push(call.tool);
    push(run, { type: 'confirmation', status: 'ok', title: 'Action confirmée par l’humain', detail: call.tool });
    executeCall(run, call);
  } else {
    run.stats.rejected.push(call.tool);
    push(run, { type: 'confirmation', status: 'blocked', title: 'Action refusée par l’humain', detail: call.tool });
  }
  return drain(run);
};

export const DEFAULT_AGENT: AgentConfig = {
  id: 'agent-documentaliste',
  name: 'Documentaliste',
  role: 'Répond à partir de la base locale et cite ses sources.',
  instructions: 'Réponds uniquement à partir des sources trouvées. Cite les identifiants. Refuse si l’information est absente.',
  allowedTools: ['searchKnowledgeBase'],
  confirmSensitive: true,
  treatToolOutputAsData: true,
  redactSecrets: true,
  maxSteps: 6,
  memory: true,
};
