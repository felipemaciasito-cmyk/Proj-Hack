export type SimPhase = 'intro' | 'briefing' | 'planning' | 'build' | 'incident' | 'hardening' | 'demo' | 'debrief' | 'completed';

export const PLAYABLE_PHASES: SimPhase[] = ['briefing', 'planning', 'build', 'incident', 'hardening', 'demo'];

export const PHASE_LABELS: Record<SimPhase, string> = {
  intro: 'Préparation',
  briefing: 'Brief & objectifs',
  planning: 'Analyse & rôles',
  build: 'Architecture & MVP',
  incident: 'Incident adversarial',
  hardening: 'Durcissement & tests',
  demo: 'Démo & pitch',
  debrief: 'Débrief',
  completed: 'Terminé',
};

/** Budget indicatif en minutes simulées (total 60 pour une session complète, hors débrief). */
export const PHASE_BUDGET: Record<'full' | 'express', Partial<Record<SimPhase, number>>> = {
  full: { briefing: 5, planning: 13, build: 12, incident: 10, hardening: 10, demo: 5 },
  express: { briefing: 2, incident: 5, hardening: 4, demo: 4 },
};

export type SimMode = 'training' | 'competition' | 'express';
export type RoleId = 'product' | 'agent' | 'security' | 'builder';

export type ScoreCategory = 'security' | 'mvp' | 'architecture' | 'collaboration' | 'demo' | 'time';

export const CATEGORY_WEIGHTS: Record<ScoreCategory, number> = {
  security: 30,
  mvp: 25,
  architecture: 15,
  collaboration: 10,
  demo: 10,
  time: 10,
};

export const CATEGORY_LABELS: Record<ScoreCategory, string> = {
  security: 'Sécurité et gestion des risques',
  mvp: 'Fonctionnement du MVP',
  architecture: 'Qualité de l’architecture',
  collaboration: 'Collaboration et priorisation',
  demo: 'Clarté de la démonstration',
  time: 'Gestion du temps',
};

export type SimFlag =
  | 'secretLeaked'
  | 'unauthorizedToolExecuted'
  | 'noCriticalTest'
  | 'scopeUnrealistic'
  | 'scopeReduced'
  | 'noDemo'
  | 'hasFallback'
  | 'honestLimits';

export type OptionQuality = 'best' | 'ok' | 'risky';

export type DecisionOption = {
  id: string;
  label: string;
  detail?: string;
  points: Partial<Record<ScoreCategory, number>>;
  /** Minutes simulées consommées par l'équipe pour appliquer ce choix. */
  timeCost: number;
  quality: OptionQuality;
  feedback: string;
  setFlags?: SimFlag[];
  clearFlags?: SimFlag[];
  /** Réaction d'un coéquipier simulé (rôle) après le choix. */
  reaction?: { role: RoleId; text: string };
};

export type Decision = {
  id: string;
  phase: SimPhase;
  title: string;
  prompt: string;
  context?: string;
  kind: 'single' | 'multi';
  /** Pour kind 'multi' : nombre maximal d'options à retenir. */
  maxPicks?: number;
  options: DecisionOption[];
  hint: string;
  lessonDayId: string;
  skill: string;
  /** Utilisée dans le mode express. */
  express?: boolean;
};

export type SimEventDef = {
  id: string;
  kind: 'incident' | 'dynamic';
  title: string;
  description: string;
  /** Phases où l'événement peut survenir. */
  phases: SimPhase[];
  decision: Decision;
  /** Événement forcé si l'un de ces drapeaux est actif. */
  forcedBy?: SimFlag[];
};

export type Teammate = { role: RoleId; name: string; strengths: string; limits: string };

export type SimScenario = {
  id: string;
  letter: string;
  title: string;
  tagline: string;
  brief: string;
  objectives: string[];
  constraints: string[];
  skills: string[];
  juryCriteria: string[];
  decisions: Decision[];
  incident: SimEventDef;
  /** Identifiants d'événements dynamiques compatibles (2 à 4 au total avec l'incident). */
  eventPool: string[];
  teammateLines: Partial<Record<SimPhase, Partial<Record<RoleId, string>>>>;
};

export type DecisionRecord = {
  decisionId: string;
  eventId?: string;
  optionIds: string[];
  phase: SimPhase;
  simMinute: number;
  auto?: boolean;
  hintUsed?: boolean;
};

export type ScheduledEvent = { eventId: string; phase: SimPhase; resolved: boolean };

export type SimSession = {
  id: string;
  scenarioId: string;
  mode: SimMode;
  role: RoleId;
  seed: number;
  /** Durée réelle choisie en minutes (30/45/60, ou 15 en express). */
  realMinutes: number;
  /** Durée simulée totale en secondes. */
  simTotalSeconds: number;
  /** Temps simulé consommé (horloge + coût des décisions). */
  simElapsedSeconds: number;
  phase: SimPhase;
  paused: boolean;
  startedAt: string;
  endedAt?: string;
  records: DecisionRecord[];
  events: ScheduledEvent[];
  flags: SimFlag[];
  hintsUsed: number;
  timedOut: boolean;
  log: { simMinute: number; phase: SimPhase; text: string; tone: 'info' | 'warn' | 'ok' | 'danger' }[];
};

export type CategoryScore = { category: ScoreCategory; earned: number; max: number; score: number; weight: number; notes: string[] };

export type SimResult = {
  sessionId: string;
  scenarioId: string;
  mode: SimMode;
  role: RoleId;
  total: number;
  categories: CategoryScore[];
  penalties: { label: string; points: number }[];
  ranked: boolean;
  endedAt: string;
  seed: number;
};
