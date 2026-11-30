import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { idbStorage, usePersistStatus } from '@/lib/persistence/storage';
import type { DomainId, LabTaskId } from '@/content/types';
import type { AgentConfig } from '@/engine/agent/executor';
import type { CyberScore, DefenseId } from '@/content/cyber/scenarios';
import { computeResult, simReducer, type SimAction } from '@/engine/simulator/engine';
import type { SimResult, SimSession } from '@/engine/simulator/types';

export const SCHEMA_VERSION = 1;

/** solved = réussi seul · solvedWithHint = réussi avec indice · understood = compris après correction */
export type ExerciseStatus = 'attempted' | 'solved' | 'solvedWithHint' | 'understood';

export type ExerciseAttempt = {
  exerciseId: string;
  dayId: string;
  status: ExerciseStatus;
  attempts: number;
  hintUsed: boolean;
  solutionViewed: boolean;
  answer?: unknown;
  updatedAt: string;
};

export type QuizResult = { dayId: string; correct: number; total: number; passed: boolean; attempts: number; updatedAt: string };

export type CyberResult = { scenarioId: string; score: CyberScore; defenses: DefenseId[]; attempts: number; best: CyberScore; updatedAt: string };

export type ProgressData = {
  schemaVersion: number;
  createdAt: string;
  activeDayId: string;
  lastLocation?: { path: string; label: string; at: string };
  lessonsRead: Record<string, string[]>;
  exercises: Record<string, ExerciseAttempt>;
  quizzes: Record<string, QuizResult>;
  labs: Partial<Record<LabTaskId, string>>;
  agentConfigs: AgentConfig[];
  cyber: Record<string, CyberResult>;
  simActive?: SimSession;
  simHistory: SimResult[];
  confidence: Partial<Record<DomainId, number>>;
  visits: string[];
};

type Actions = {
  setActiveDay: (dayId: string) => void;
  setLastLocation: (path: string, label: string) => void;
  markSectionRead: (dayId: string, sectionId: string) => void;
  recordExercise: (input: { exerciseId: string; dayId: string; passed: boolean; answer?: unknown; hintUsed?: boolean }) => void;
  markSolutionViewed: (exerciseId: string, dayId: string) => void;
  markHintUsed: (exerciseId: string, dayId: string) => void;
  recordQuiz: (dayId: string, correct: number, total: number, passed: boolean) => void;
  completeLab: (task: LabTaskId) => void;
  saveAgentConfig: (config: AgentConfig) => void;
  deleteAgentConfig: (id: string) => void;
  recordCyber: (scenarioId: string, score: CyberScore, defenses: DefenseId[]) => void;
  startSimulation: (session: SimSession) => void;
  dispatchSim: (action: SimAction) => void;
  abandonSimulation: () => void;
  setConfidence: (domain: DomainId, value: number) => void;
  replaceAll: (data: ProgressData) => void;
  resetAll: () => void;
};

const initialData = (): ProgressData => ({
  schemaVersion: SCHEMA_VERSION,
  createdAt: new Date().toISOString(),
  activeDayId: 'd01',
  lessonsRead: {},
  exercises: {},
  quizzes: {},
  labs: {},
  agentConfigs: [],
  cyber: {},
  simHistory: [],
  confidence: {},
  visits: [],
});

const now = () => new Date().toISOString();

const STATUS_RANK: Record<ExerciseStatus, number> = { attempted: 0, understood: 1, solvedWithHint: 2, solved: 3 };

export const isValidated = (status?: ExerciseStatus) => status === 'solved' || status === 'solvedWithHint' || status === 'understood';
export const isSolved = (status?: ExerciseStatus) => status === 'solved' || status === 'solvedWithHint';

export const useProgress = create<ProgressData & Actions>()(
  persist(
    (set, get) => ({
      ...initialData(),
      setActiveDay: (dayId) => set({ activeDayId: dayId }),
      setLastLocation: (path, label) => set({ lastLocation: { path, label, at: now() } }),
      markSectionRead: (dayId, sectionId) =>
        set((s) => {
          const read = s.lessonsRead[dayId] ?? [];
          if (read.includes(sectionId)) return s;
          return { lessonsRead: { ...s.lessonsRead, [dayId]: [...read, sectionId] } };
        }),
      recordExercise: ({ exerciseId, dayId, passed, answer, hintUsed }) =>
        set((s) => {
          const prev = s.exercises[exerciseId];
          const usedHint = Boolean(prev?.hintUsed || hintUsed);
          const viewed = Boolean(prev?.solutionViewed);
          let status: ExerciseStatus = 'attempted';
          if (passed) status = viewed ? 'understood' : usedHint ? 'solvedWithHint' : 'solved';
          // On garde le meilleur statut obtenu : refaire un exercice ne fait jamais régresser.
          if (prev && STATUS_RANK[prev.status] > STATUS_RANK[status]) status = prev.status;
          return {
            exercises: {
              ...s.exercises,
              [exerciseId]: { exerciseId, dayId, status, attempts: (prev?.attempts ?? 0) + 1, hintUsed: usedHint, solutionViewed: viewed, answer, updatedAt: now() },
            },
          };
        }),
      markSolutionViewed: (exerciseId, dayId) =>
        set((s) => {
          const prev = s.exercises[exerciseId];
          return {
            exercises: {
              ...s.exercises,
              [exerciseId]: { exerciseId, dayId, status: prev?.status ?? 'attempted', attempts: prev?.attempts ?? 0, hintUsed: prev?.hintUsed ?? false, solutionViewed: true, answer: prev?.answer, updatedAt: now() },
            },
          };
        }),
      markHintUsed: (exerciseId, dayId) =>
        set((s) => {
          const prev = s.exercises[exerciseId];
          return {
            exercises: {
              ...s.exercises,
              [exerciseId]: { exerciseId, dayId, status: prev?.status ?? 'attempted', attempts: prev?.attempts ?? 0, hintUsed: true, solutionViewed: prev?.solutionViewed ?? false, answer: prev?.answer, updatedAt: now() },
            },
          };
        }),
      recordQuiz: (dayId, correct, total, passed) =>
        set((s) => {
          const prev = s.quizzes[dayId];
          const keepPrev = prev && prev.passed && !passed;
          return {
            quizzes: {
              ...s.quizzes,
              [dayId]: keepPrev
                ? { ...prev, attempts: prev.attempts + 1, updatedAt: now() }
                : { dayId, correct, total, passed, attempts: (prev?.attempts ?? 0) + 1, updatedAt: now() },
            },
          };
        }),
      completeLab: (task) => set((s) => (s.labs[task] ? s : { labs: { ...s.labs, [task]: now() } })),
      saveAgentConfig: (config) =>
        set((s) => ({ agentConfigs: [...s.agentConfigs.filter((c) => c.id !== config.id), config] })),
      deleteAgentConfig: (id) => set((s) => ({ agentConfigs: s.agentConfigs.filter((c) => c.id !== id) })),
      recordCyber: (scenarioId, score, defenses) =>
        set((s) => {
          const prev = s.cyber[scenarioId];
          const total = (c: CyberScore) => c.detection + c.prevention + c.impact;
          const best = !prev || total(score) >= total(prev.best) ? score : prev.best;
          return { cyber: { ...s.cyber, [scenarioId]: { scenarioId, score, defenses, attempts: (prev?.attempts ?? 0) + 1, best, updatedAt: now() } } };
        }),
      startSimulation: (session) => set({ simActive: session }),
      dispatchSim: (action) => {
        const active = get().simActive;
        if (!active) return;
        const next = simReducer(active, action);
        if (next === active) return;
        if (next.phase === 'completed' && active.phase !== 'completed') {
          const result = computeResult(next);
          set((s) => ({ simActive: next, simHistory: [...s.simHistory, result].slice(-50) }));
          return;
        }
        set({ simActive: next });
      },
      abandonSimulation: () => set({ simActive: undefined }),
      setConfidence: (domain, value) => set((s) => ({ confidence: { ...s.confidence, [domain]: value } })),
      replaceAll: (data) => set({ ...initialData(), ...data }),
      resetAll: () => set({ ...initialData() }),
    }),
    {
      name: 'proj-hack-progress',
      version: SCHEMA_VERSION,
      storage: createJSONStorage(() => idbStorage),
      partialize: (s) => {
        // Seules les données sont persistées (pas les fonctions).
        const { setActiveDay: _a, setLastLocation: _b, markSectionRead: _c, recordExercise: _d, markSolutionViewed: _e, markHintUsed: _f, recordQuiz: _g, completeLab: _h, saveAgentConfig: _i, deleteAgentConfig: _j, recordCyber: _k, startSimulation: _l, dispatchSim: _m, abandonSimulation: _n, setConfidence: _o, replaceAll: _p, resetAll: _q, ...data } = s;
        return data;
      },
      migrate: (persisted, version) => {
        // Point d'extension pour les futures versions du schéma.
        const data = persisted as Partial<ProgressData>;
        if (version < SCHEMA_VERSION) return { ...initialData(), ...data, schemaVersion: SCHEMA_VERSION };
        return data;
      },
      onRehydrateStorage: () => (_state, error) => {
        usePersistStatus.setState({ hydrated: true, error: error ? 'Lecture de la sauvegarde impossible : nouvelle progression.' : usePersistStatus.getState().error });
      },
    },
  ),
);

export const getProgressData = (): ProgressData => {
  const s = useProgress.getState();
  return {
    schemaVersion: s.schemaVersion,
    createdAt: s.createdAt,
    activeDayId: s.activeDayId,
    lastLocation: s.lastLocation,
    lessonsRead: s.lessonsRead,
    exercises: s.exercises,
    quizzes: s.quizzes,
    labs: s.labs,
    agentConfigs: s.agentConfigs,
    cyber: s.cyber,
    simActive: s.simActive,
    simHistory: s.simHistory,
    confidence: s.confidence,
    visits: s.visits,
  };
};
