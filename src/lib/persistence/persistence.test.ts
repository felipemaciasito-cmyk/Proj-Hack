import { describe, expect, it } from 'vitest';
import { useProgress, getProgressData } from '@/store/progress';
import { flushStorage, idbStorage, usePersistStatus } from './storage';
import { buildExport, parseImport } from './exportImport';

describe('persistence', () => {
  it('writes progress to IndexedDB and reads it back', async () => {
    useProgress.getState().recordExercise({ exerciseId: 'd01-guided', dayId: 'd01', passed: true });
    useProgress.getState().recordQuiz('d01', 4, 4, true);
    await flushStorage();
    const raw = await idbStorage.getItem('proj-hack-progress');
    expect(raw).toBeTruthy();
    const stored = JSON.parse(raw as string);
    expect(stored.state.exercises['d01-guided'].status).toBe('solved');
    expect(stored.state.quizzes.d01.passed).toBe(true);
    expect(usePersistStatus.getState().mode).toBe('indexeddb');
    expect(stored.state.recordQuiz).toBeUndefined();
  });

  it('records hint and correction honestly, never regresses', () => {
    const s = useProgress.getState();
    s.markSolutionViewed('d02-guided', 'd02');
    s.recordExercise({ exerciseId: 'd02-guided', dayId: 'd02', passed: true });
    expect(useProgress.getState().exercises['d02-guided']!.status).toBe('understood');
    s.markHintUsed('d02-auto', 'd02');
    s.recordExercise({ exerciseId: 'd02-auto', dayId: 'd02', passed: true });
    expect(useProgress.getState().exercises['d02-auto']!.status).toBe('solvedWithHint');
    s.recordExercise({ exerciseId: 'd02-auto', dayId: 'd02', passed: false });
    expect(useProgress.getState().exercises['d02-auto']!.status).toBe('solvedWithHint');
  });

  it('exports and re-imports, rejecting foreign files', () => {
    const file = buildExport(getProgressData());
    const parsed = parseImport(JSON.stringify(file));
    expect(parsed.ok).toBe(true);
    expect(parseImport('{"app":"other"}').ok).toBe(false);
    expect(parseImport('not json').ok).toBe(false);
    expect(parseImport(JSON.stringify({ ...file, schemaVersion: 999 })).ok).toBe(false);
  });

  it('reset clears everything', () => {
    useProgress.getState().resetAll();
    expect(Object.keys(useProgress.getState().exercises)).toHaveLength(0);
    expect(typeof useProgress.getState().recordQuiz).toBe('function');
  });
});
