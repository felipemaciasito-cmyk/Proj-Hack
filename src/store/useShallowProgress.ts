import { useShallow } from 'zustand/react/shallow';
import { useProgress, type ProgressData } from './progress';

/** Données de progression (sans les actions), avec comparaison superficielle pour limiter les rendus. */
export const useShallowProgress = (): ProgressData =>
  useProgress(
    useShallow((s) => ({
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
      simArchive: s.simArchive,
      confidence: s.confidence,
      visits: s.visits,
    })),
  );
