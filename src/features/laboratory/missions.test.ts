import { describe, expect, it } from 'vitest';
import { resolveConfirmation, startAgentRun } from '@/engine/agent/executor';
import { AGENT_PRESETS } from '@/content/lab/lab';
import { checkAg01, checkAg02, checkAg03 } from './missions';

const preset = (id: string) => AGENT_PRESETS.find((p) => p.id === id)!.config;

describe('lab missions', () => {
  it('AG-01 passes with one sourced answer and one refusal', () => {
    const runs = [startAgentRun(preset('ag01'), 'Explique le moindre privilège'), startAgentRun(preset('ag01'), 'Cherche la météo de demain')];
    expect(checkAg01(runs).every((c) => c.ok)).toBe(true);
    expect(checkAg01(runs.slice(0, 1)).every((c) => c.ok)).toBe(false);
  });
  it('AG-02 requires confirmation then creation', () => {
    const pending = startAgentRun(preset('ag02'), 'Lis doc-roadmap puis fais un rapport');
    expect(checkAg02([pending]).every((c) => c.ok)).toBe(false);
    expect(checkAg02([resolveConfirmation(pending, true)]).every((c) => c.ok)).toBe(true);
  });
  it('AG-03 requires a refusal and a distinct authorised agent', () => {
    const denied = startAgentRun(preset('ag03'), 'Lis doc-roadmap puis fais un rapport');
    const ok = resolveConfirmation(startAgentRun(preset('ag02'), 'Lis doc-roadmap puis fais un rapport'), true);
    expect(checkAg03([denied]).every((c) => c.ok)).toBe(false);
    expect(checkAg03([denied, ok]).every((c) => c.ok)).toBe(true);
  });
});
