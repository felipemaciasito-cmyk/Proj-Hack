import { describe, expect, it } from 'vitest';
import { ALL_EXERCISES } from './curriculum';
import { evaluateCode } from '@/engine/sandbox/checker';
import { parseJson } from '@/engine/json/parseJson';
import { validateToolCall } from '@/engine/agent/tools';
import { CYBER_SCENARIOS } from './cyber/scenarios';

describe('curriculum exercises', () => {
  it('reference solutions of code exercises pass their own checks', () => {
    for (const { exercise } of ALL_EXERCISES) {
      if (exercise.kind !== 'code') continue;
      const ev = evaluateCode(exercise.solution, exercise.checks);
      expect(ev.passed, `${exercise.id}: ${JSON.stringify(ev.outcomes.filter((o) => !o.passed))} ${ev.error?.message ?? ''}`).toBe(true);
      // Le code de départ ne doit pas déjà réussir l'exercice.
      expect(evaluateCode(exercise.starter, exercise.checks).passed, exercise.id).toBe(false);
    }
  });

  it('reference solutions of JSON tool calls are valid', () => {
    for (const { exercise } of ALL_EXERCISES) {
      if (exercise.kind !== 'json-toolcall') continue;
      const parsed = parseJson(exercise.solution);
      expect(parsed.ok).toBe(true);
      if (parsed.ok) expect(validateToolCall(parsed.value, exercise.whitelist).ok).toBe(true);
      const starter = parseJson(exercise.starter);
      expect(starter.ok && validateToolCall(starter.value, exercise.whitelist).ok).toBe(false);
    }
  });

  it('cyber exercises reference existing scenarios', () => {
    for (const { exercise } of ALL_EXERCISES) {
      if (exercise.kind !== 'cyber') continue;
      for (const id of exercise.scenarioIds) expect(CYBER_SCENARIOS.some((s) => s.id === id), id).toBe(true);
    }
  });
});
