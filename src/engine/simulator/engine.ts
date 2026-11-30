/**
 * Moteur du simulateur : fonctions pures et déterministes.
 * Toute l'évolution d'une session passe par `simReducer` ; l'horloge n'est qu'une action TICK
 * envoyée par l'interface. Rien ne dépend d'un timer interne : une session rechargée reprend
 * exactement là où elle était.
 */
import { ALLOCATION_DECISION, DYNAMIC_EVENTS, ROLE_DECISIONS } from '@/content/simulator/shared';
import { getScenario } from '@/content/simulator/scenarios';
import { createRng, seededShuffle } from '@/lib/rng';
import {
  CATEGORY_WEIGHTS,
  PHASE_LABELS,
  type CategoryScore,
  type Decision,
  type DecisionOption,
  type RoleId,
  type ScheduledEvent,
  type ScoreCategory,
  type SimEventDef,
  type SimFlag,
  type SimMode,
  type SimPhase,
  type SimResult,
  type SimScenario,
  type SimSession,
} from './types';

const FULL_FLOW: SimPhase[] = ['intro', 'briefing', 'planning', 'build', 'incident', 'hardening', 'demo', 'debrief', 'completed'];
const EXPRESS_FLOW: SimPhase[] = ['intro', 'briefing', 'incident', 'hardening', 'demo', 'debrief', 'completed'];

export const phaseFlow = (mode: SimMode): SimPhase[] => (mode === 'express' ? EXPRESS_FLOW : FULL_FLOW);

export const isPlayable = (phase: SimPhase) => !['intro', 'debrief', 'completed'].includes(phase);

const findEvent = (scenario: SimScenario, eventId: string): SimEventDef | undefined =>
  eventId === scenario.incident.id ? scenario.incident : DYNAMIC_EVENTS[eventId];

export type ActiveDecision = { decision: Decision; event?: SimEventDef };

/** Décisions à prendre dans une phase donnée (contenu du scénario + rôle + événements planifiés). */
export const decisionsForPhase = (session: SimSession, scenario: SimScenario, phase: SimPhase): ActiveDecision[] => {
  const express = session.mode === 'express';
  const base = scenario.decisions
    .filter((d) => d.phase === phase && (!express || d.express))
    .map((decision) => ({ decision }));
  if (phase === 'planning' && !express) {
    base.push({ decision: ROLE_DECISIONS[session.role] }, { decision: ALLOCATION_DECISION });
  }
  const events = session.events
    .filter((e) => e.phase === phase)
    .map((e) => findEvent(scenario, e.eventId))
    .filter((e): e is SimEventDef => Boolean(e))
    .map((event) => ({ decision: { ...event.decision, phase }, event }));
  // L'incident principal ouvre sa phase ; les événements dynamiques arrivent après les décisions prévues.
  const incident = events.filter((e) => e.event.kind === 'incident');
  const dynamic = events.filter((e) => e.event.kind === 'dynamic');
  return [...incident, ...base, ...dynamic];
};

export const allDecisions = (session: SimSession, scenario: SimScenario): ActiveDecision[] =>
  phaseFlow(session.mode).filter(isPlayable).flatMap((p) => decisionsForPhase(session, scenario, p));

const recordKey = (decisionId: string, eventId?: string) => (eventId ? `${eventId}:${decisionId}` : decisionId);

export const isDecided = (session: SimSession, a: ActiveDecision) =>
  session.records.some((r) => recordKey(r.decisionId, r.eventId) === recordKey(a.decision.id, a.event?.id));

export const simMinute = (session: SimSession) => Math.floor(session.simElapsedSeconds / 60);

export const remainingSimSeconds = (session: SimSession) => Math.max(0, session.simTotalSeconds - session.simElapsedSeconds);

export type CreateSessionInput = { scenarioId: string; mode: SimMode; role: RoleId; realMinutes: number; seed: number; id?: string };

export const createSession = (input: CreateSessionInput): SimSession => {
  const scenario = getScenario(input.scenarioId);
  if (!scenario) throw new Error(`Scénario inconnu : ${input.scenarioId}`);
  const express = input.mode === 'express';
  const rng = createRng(input.seed);
  const events: ScheduledEvent[] = [{ eventId: scenario.incident.id, phase: 'incident', resolved: false }];
  if (!express) {
    const count = 1 + Math.floor(rng() * 3); // 1 à 3 événements dynamiques : 2 à 4 au total
    const picked = seededShuffle(
      scenario.eventPool.filter((id) => !DYNAMIC_EVENTS[id]?.forcedBy),
      input.seed,
    ).slice(0, count);
    for (const id of picked) {
      const def = DYNAMIC_EVENTS[id];
      if (!def) continue;
      const phase = def.phases[Math.floor(rng() * def.phases.length)] ?? def.phases[0] ?? 'build';
      events.push({ eventId: id, phase, resolved: false });
    }
  }
  return {
    id: input.id ?? `sim-${input.seed.toString(36)}-${Date.now().toString(36)}`,
    scenarioId: input.scenarioId,
    mode: input.mode,
    role: input.role,
    seed: input.seed,
    realMinutes: express ? 15 : input.realMinutes,
    simTotalSeconds: (express ? 15 : 60) * 60,
    simElapsedSeconds: 0,
    phase: 'intro',
    paused: false,
    startedAt: new Date().toISOString(),
    records: [],
    events,
    flags: [],
    hintsUsed: 0,
    timedOut: false,
    log: [],
  };
};

export type SimAction =
  | { type: 'BEGIN' }
  | { type: 'TICK'; realSeconds: number }
  | { type: 'DECIDE'; decisionId: string; eventId?: string; optionIds: string[]; hintUsed?: boolean }
  | { type: 'USE_HINT' }
  | { type: 'ADVANCE' }
  | { type: 'PAUSE' }
  | { type: 'RESUME' }
  | { type: 'FINISH' };

const addLog = (s: SimSession, text: string, tone: SimSession['log'][number]['tone'] = 'info'): SimSession => ({
  ...s,
  log: [...s.log, { simMinute: simMinute(s), phase: s.phase, text, tone }],
});

const applyFlags = (flags: SimFlag[], option: DecisionOption): SimFlag[] => {
  let next = flags.filter((f) => !(option.clearFlags ?? []).includes(f));
  for (const f of option.setFlags ?? []) if (!next.includes(f)) next = [...next, f];
  return next;
};

const nextPhase = (s: SimSession): SimPhase => {
  const flow = phaseFlow(s.mode);
  return flow[Math.min(flow.indexOf(s.phase) + 1, flow.length - 1)] ?? 'completed';
};

const scheduleForcedEvents = (s: SimSession, entering: SimPhase): SimSession => {
  let events = s.events;
  for (const def of Object.values(DYNAMIC_EVENTS)) {
    if (!def.forcedBy || !def.phases.includes(entering)) continue;
    const already = events.some((e) => e.eventId === def.id);
    if (!already && def.forcedBy.some((f) => s.flags.includes(f))) {
      events = [...events, { eventId: def.id, phase: entering, resolved: false }];
    }
  }
  return events === s.events ? s : { ...s, events };
};

/** Quand le temps est écoulé : les décisions restantes sont enregistrées « sans décision » (0 point). */
const timeOut = (s: SimSession, scenario: SimScenario): SimSession => {
  let next: SimSession = { ...s, simElapsedSeconds: s.simTotalSeconds, timedOut: true };
  const flow = phaseFlow(s.mode);
  const fromIndex = flow.indexOf(s.phase);
  const pending = flow
    .slice(fromIndex)
    .filter(isPlayable)
    .flatMap((p) => decisionsForPhase(next, scenario, p))
    .filter((a) => !isDecided(next, a));
  next = {
    ...next,
    records: [
      ...next.records,
      ...pending.map((a) => ({ decisionId: a.decision.id, eventId: a.event?.id, optionIds: [], phase: a.decision.phase, simMinute: simMinute(next), auto: true })),
    ],
  };
  if (pending.some((a) => a.decision.phase === 'demo')) next = { ...next, flags: next.flags.includes('noDemo') ? next.flags : [...next.flags, 'noDemo'] };
  next = addLog(next, 'Temps écoulé : les décisions restantes sont enregistrées sans choix.', 'danger');
  return { ...next, phase: 'debrief', paused: false };
};

export const simReducer = (s: SimSession, action: SimAction): SimSession => {
  const scenario = getScenario(s.scenarioId);
  if (!scenario) return s;
  switch (action.type) {
    case 'BEGIN':
      if (s.phase !== 'intro') return s;
      return addLog({ ...s, phase: 'briefing' }, `Session démarrée — rôle : ${s.role}.`, 'info');
    case 'TICK': {
      if (s.paused || !isPlayable(s.phase) || action.realSeconds <= 0) return s;
      const speed = s.simTotalSeconds / (s.realMinutes * 60);
      const elapsed = s.simElapsedSeconds + action.realSeconds * speed;
      if (elapsed >= s.simTotalSeconds) return timeOut({ ...s, simElapsedSeconds: elapsed }, scenario);
      return { ...s, simElapsedSeconds: elapsed };
    }
    case 'USE_HINT':
      if (s.mode !== 'training') return s;
      return { ...s, hintsUsed: s.hintsUsed + 1 };
    case 'DECIDE': {
      if (!isPlayable(s.phase)) return s;
      const active = decisionsForPhase(s, scenario, s.phase).find(
        (a) => a.decision.id === action.decisionId && a.event?.id === action.eventId,
      );
      if (!active || isDecided(s, active)) return s; // décisions irréversibles
      const { decision } = active;
      const options = decision.options.filter((o) => action.optionIds.includes(o.id));
      if (options.length === 0) return s;
      if (decision.kind === 'single' && options.length !== 1) return s;
      if (decision.kind === 'multi' && options.length > (decision.maxPicks ?? options.length)) return s;
      const factor = s.mode === 'express' ? 0.5 : 1;
      const cost = options.reduce((acc, o) => acc + o.timeCost, 0) * 60 * factor;
      let flags = s.flags;
      for (const o of options) flags = applyFlags(flags, o);
      let next: SimSession = {
        ...s,
        flags,
        simElapsedSeconds: s.simElapsedSeconds + cost,
        records: [
          ...s.records,
          { decisionId: decision.id, eventId: active.event?.id, optionIds: options.map((o) => o.id), phase: s.phase, simMinute: simMinute(s), hintUsed: action.hintUsed },
        ],
        events: s.events.map((e) => (active.event && e.eventId === active.event.id ? { ...e, resolved: true } : e)),
      };
      const worst = options.some((o) => o.quality === 'risky') ? 'warn' : 'ok';
      next = addLog(next, `${decision.title} : ${options.map((o) => o.label).join(' + ')}`, worst);
      if (next.simElapsedSeconds >= next.simTotalSeconds) return timeOut(next, scenario);
      return next;
    }
    case 'ADVANCE': {
      if (!isPlayable(s.phase)) {
        if (s.phase === 'debrief') return simReducer(s, { type: 'FINISH' });
        return s;
      }
      const pending = decisionsForPhase(s, scenario, s.phase).filter((a) => !isDecided(s, a));
      if (pending.length > 0) return s;
      const target = nextPhase(s);
      let next = scheduleForcedEvents({ ...s, phase: target }, target);
      next = addLog(next, `Phase : ${PHASE_LABELS[target]}.`, 'info');
      return next;
    }
    case 'PAUSE':
      if (s.mode !== 'training' || !isPlayable(s.phase)) return s;
      return { ...s, paused: true };
    case 'RESUME':
      return { ...s, paused: false };
    case 'FINISH':
      if (s.phase !== 'debrief') return s;
      return { ...s, phase: 'completed', endedAt: new Date().toISOString() };
  }
};

/* ----------------------------- Barème ----------------------------- */

export const PENALTIES: { flag: SimFlag; label: string; points: number }[] = [
  { flag: 'secretLeaked', label: 'Secret factice ou donnée sensible divulgué', points: -15 },
  { flag: 'unauthorizedToolExecuted', label: 'Outil non autorisé exécuté', points: -12 },
  { flag: 'noCriticalTest', label: 'Absence de test critique', points: -5 },
  { flag: 'scopeUnrealistic', label: 'Périmètre irréaliste non réduit', points: -5 },
];

export const MVP_CAP_WITHOUT_DEMO = 8;

const CATEGORIES: ScoreCategory[] = ['security', 'mvp', 'architecture', 'collaboration', 'demo', 'time'];

const sumPoints = (options: DecisionOption[], cat: ScoreCategory) => options.reduce((acc, o) => acc + (o.points[cat] ?? 0), 0);
const totalPoints = (o: DecisionOption) => CATEGORIES.reduce((acc, c) => acc + (o.points[c] ?? 0), 0);

/** Meilleur choix possible pour une décision (sert de référence au barème). */
export const bestOptions = (d: Decision): DecisionOption[] => {
  if (d.kind === 'single') {
    return [[...d.options].sort((a, b) => totalPoints(b) - totalPoints(a))[0] as DecisionOption];
  }
  return [...d.options].sort((a, b) => totalPoints(b) - totalPoints(a)).slice(0, d.maxPicks ?? 1);
};

export const computeResult = (s: SimSession): SimResult => {
  const scenario = getScenario(s.scenarioId) as SimScenario;
  const decided = allDecisions(s, scenario);
  const earned: Record<ScoreCategory, number> = { security: 0, mvp: 0, architecture: 0, collaboration: 0, demo: 0, time: 0 };
  const max: Record<ScoreCategory, number> = { ...earned };
  const notes: Record<ScoreCategory, string[]> = { security: [], mvp: [], architecture: [], collaboration: [], demo: [], time: [] };

  for (const a of decided) {
    const record = s.records.find((r) => recordKey(r.decisionId, r.eventId) === recordKey(a.decision.id, a.event?.id));
    const chosen = a.decision.options.filter((o) => record?.optionIds.includes(o.id));
    const best = bestOptions(a.decision);
    for (const c of CATEGORIES) {
      earned[c] += sumPoints(chosen, c);
      max[c] += sumPoints(best, c);
    }
    if (record?.auto) notes.time.push(`« ${a.decision.title} » non décidé (temps écoulé).`);
  }

  const categories: CategoryScore[] = CATEGORIES.map((c) => {
    const weight = CATEGORY_WEIGHTS[c];
    let ratio = max[c] > 0 ? Math.min(1, earned[c] / max[c]) : 1;
    if (c === 'time') {
      const remaining = remainingSimSeconds(s);
      const clock = s.timedOut ? 0 : Math.min(1, remaining / (s.simTotalSeconds * 0.1));
      ratio = 0.6 * clock + 0.4 * ratio;
      notes.time.unshift(
        s.timedOut
          ? 'Temps écoulé avant la fin.'
          : `${Math.floor(remaining / 60)} min simulées restantes à la fin (marge visée : 10 %).`,
      );
    }
    let score = Math.round(weight * ratio * 10) / 10;
    if (c === 'mvp' && s.flags.includes('noDemo') && score > MVP_CAP_WITHOUT_DEMO) {
      score = MVP_CAP_WITHOUT_DEMO;
      notes.mvp.push(`Aucune démo fonctionnelle : score MVP plafonné à ${MVP_CAP_WITHOUT_DEMO}/25.`);
    }
    return { category: c, earned: earned[c], max: max[c], score, weight, notes: notes[c] };
  });

  const penalties = PENALTIES.filter((p) => s.flags.includes(p.flag)).map((p) => ({ label: p.label, points: p.points }));
  const raw = categories.reduce((acc, c) => acc + c.score, 0) + penalties.reduce((acc, p) => acc + p.points, 0);
  return {
    sessionId: s.id,
    scenarioId: s.scenarioId,
    mode: s.mode,
    role: s.role,
    total: Math.max(0, Math.min(100, Math.round(raw))),
    categories,
    penalties,
    ranked: s.mode !== 'training',
    endedAt: s.endedAt ?? new Date().toISOString(),
    seed: s.seed,
  };
};

/* ----------------------------- Débriefing ----------------------------- */

export type DebriefEntry = {
  decision: Decision;
  event?: SimEventDef;
  chosen: DecisionOption[];
  best: DecisionOption[];
  quality: 'best' | 'ok' | 'risky' | 'none';
  lost: number;
  simMinute: number;
  auto: boolean;
};

export type Debrief = {
  timeline: DebriefEntry[];
  incidents: { title: string; detected: boolean; detail: string }[];
  riskyActions: DebriefEntry[];
  strengths: string[];
  improvements: { title: string; advice: string; lessonDayId: string }[];
  lessons: string[];
};

export const buildDebrief = (s: SimSession, result: SimResult): Debrief => {
  const scenario = getScenario(s.scenarioId) as SimScenario;
  const timeline: DebriefEntry[] = allDecisions(s, scenario).map((a) => {
    const record = s.records.find((r) => recordKey(r.decisionId, r.eventId) === recordKey(a.decision.id, a.event?.id));
    const chosen = a.decision.options.filter((o) => record?.optionIds.includes(o.id));
    const best = bestOptions(a.decision);
    const quality: DebriefEntry['quality'] = chosen.length === 0
      ? 'none'
      : chosen.some((o) => o.quality === 'risky')
        ? 'risky'
        : chosen.every((o) => o.quality === 'best')
          ? 'best'
          : 'ok';
    const lost = best.reduce((acc, o) => acc + totalPoints(o), 0) - chosen.reduce((acc, o) => acc + totalPoints(o), 0);
    return { decision: a.decision, event: a.event, chosen, best, quality, lost: Math.max(0, lost), simMinute: record?.simMinute ?? 0, auto: Boolean(record?.auto) };
  });

  const incidents = timeline
    .filter((t) => t.event)
    .map((t) => ({
      title: t.event!.title,
      detected: t.quality === 'best' || t.quality === 'ok',
      detail: t.chosen[0]?.feedback ?? 'Aucune réponse apportée.',
    }));

  const strengths = result.categories
    .filter((c) => c.score / c.weight >= 0.75)
    .map((c) => c.category);

  const improvements = timeline
    .filter((t) => t.quality !== 'best')
    .sort((a, b) => b.lost - a.lost)
    .slice(0, 3)
    .map((t) => ({
      title: t.decision.title,
      advice: `Meilleur choix : ${t.best.map((o) => o.label).join(' + ').replace(/[.?!]$/, (m) => m)}${/[.?!]$/.test(t.best.at(-1)?.label ?? '') ? '' : '.'} ${t.best[0]?.feedback ?? ''}`,
      lessonDayId: t.decision.lessonDayId,
    }));

  const lessons = [...new Set(timeline.filter((t) => t.quality !== 'best').map((t) => t.decision.lessonDayId))];

  return { timeline, incidents, riskyActions: timeline.filter((t) => t.quality === 'risky'), strengths, improvements, lessons };
};
