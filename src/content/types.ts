import type { CodeCheck } from '@/engine/sandbox/checker';

export type DomainId = 'code' | 'api' | 'agents' | 'security' | 'teamwork';

export const DOMAINS: Record<DomainId, { label: string; short: string }> = {
  code: { label: 'JavaScript & logique', short: 'Code' },
  api: { label: 'JSON, HTTP & API', short: 'API' },
  agents: { label: 'Agents IA', short: 'Agents' },
  security: { label: 'Sécurité LLM', short: 'Sécurité' },
  teamwork: { label: 'Équipe & prototype', short: 'Équipe' },
};

export type Block =
  | { kind: 'p'; text: string }
  | { kind: 'list'; items: string[] }
  | { kind: 'code'; code: string; caption?: string }
  | { kind: 'note'; tone: 'info' | 'warn'; text: string };

export type Choice = { id: string; label: string };

export type QuizQuestion =
  | { id: string; kind: 'single'; prompt: string; code?: string; options: Choice[]; answer: string; explanation: string }
  | { id: string; kind: 'order'; prompt: string; items: Choice[]; explanation: string }
  | { id: string; kind: 'match'; prompt: string; pairs: { left: string; right: string }[]; explanation: string }
  | {
      id: string;
      kind: 'classify';
      prompt: string;
      categories: Choice[];
      items: { id: string; label: string; category: string }[];
      /** Nombre minimal d'items corrects pour valider (par défaut : tous). */
      minCorrect?: number;
      explanation: string;
    };

export type WrittenField = {
  id: string;
  label: string;
  placeholder: string;
  minLength: number;
  /** Groupes de mots dont au moins un doit apparaître (vérification par règles). */
  mustMention?: { any: string[]; hint: string }[];
};

export type MatrixConstraint = { row: string; col: string; must: boolean; reason: string };

export type LabTaskId =
  | 'api-get'
  | 'api-post'
  | 'agent-ag01'
  | 'agent-ag02'
  | 'agent-ag03'
  | 'json-toolcall';

type ExerciseBase = { id: string; title: string; brief: string; hint: string; solution: string; explanation: string };

export type Exercise =
  | (ExerciseBase & { kind: 'code'; starter: string; checks: CodeCheck[] })
  | (ExerciseBase & { kind: 'quiz'; questions: QuizQuestion[]; passRatio: number })
  | (ExerciseBase & { kind: 'json-fix'; starter: string; requiredKeys: string[] })
  | (ExerciseBase & { kind: 'json-toolcall'; starter: string; whitelist: string[] })
  | (ExerciseBase & { kind: 'lab'; task: LabTaskId; route: string })
  | (ExerciseBase & { kind: 'written'; fields: WrittenField[] })
  | (ExerciseBase & { kind: 'matrix'; rows: Choice[]; cols: Choice[]; constraints: MatrixConstraint[] })
  | (ExerciseBase & { kind: 'cyber'; scenarioIds: string[]; minBlocked: number })
  | (ExerciseBase & { kind: 'simulator'; requireMode: 'any' | 'competition' });

export type Day = {
  id: string;
  number: number;
  title: string;
  objective: string;
  minutes: [number, number];
  prerequisites: string[];
  domains: DomainId[];
  sections: { id: string; title: string; blocks: Block[] }[];
  vocabulary: { term: string; en?: string; definition: string }[];
  example: { title: string; code?: string; notes: string[] };
  guided: Exercise;
  autonomous: Exercise;
  quiz: QuizQuestion[];
  validation: string;
  memo: string[];
  transfer: { text: string; scenarioId?: string };
};
