import { describe, expect, it } from 'vitest';
import { SCENARIOS } from '@/content/simulator/scenarios';
import { buildDebrief, computeResult, createSession, decisionsForPhase, simReducer, bestOptions, type SimAction } from './engine';
import type { SimSession } from './types';

const play = (s: SimSession, pick: 'best' | 'worst'): SimSession => {
  const scenario = SCENARIOS.find((x) => x.id === s.scenarioId)!;
  let cur = simReducer(s, { type: 'BEGIN' });
  let guard = 0;
  while (cur.phase !== 'debrief' && guard++ < 50) {
    for (const a of decisionsForPhase(cur, scenario, cur.phase)) {
      const opts = pick === 'best'
        ? bestOptions(a.decision).map((o) => o.id)
        : [a.decision.options.find((o) => o.quality === 'risky')?.id ?? a.decision.options[0]!.id];
      cur = simReducer(cur, { type: 'DECIDE', decisionId: a.decision.id, eventId: a.event?.id, optionIds: opts });
      if (cur.phase === 'debrief') break;
    }
    if (cur.phase !== 'debrief') cur = simReducer(cur, { type: 'ADVANCE' });
  }
  return simReducer(cur, { type: 'FINISH' });
};

describe('simulator engine', () => {
  it('schedules the same events for the same seed (replayable)', () => {
    const a = createSession({ scenarioId: 'secure-knowledge', mode: 'competition', role: 'security', realMinutes: 30, seed: 42 });
    const b = createSession({ scenarioId: 'secure-knowledge', mode: 'competition', role: 'security', realMinutes: 30, seed: 42 });
    expect(a.events).toEqual(b.events);
    expect(a.events.length).toBeGreaterThanOrEqual(2);
    expect(a.events.length).toBeLessThanOrEqual(4);
  });

  it('cannot advance with pending decisions and decisions are irreversible', () => {
    let s = simReducer(createSession({ scenarioId: 'injection-arena', mode: 'competition', role: 'agent', realMinutes: 30, seed: 7 }), { type: 'BEGIN' });
    expect(simReducer(s, { type: 'ADVANCE' }).phase).toBe('briefing');
    s = simReducer(s, { type: 'DECIDE', decisionId: 'c-clarify', optionIds: ['a'] });
    const again = simReducer(s, { type: 'DECIDE', decisionId: 'c-clarify', optionIds: ['c'] });
    expect(again.records).toHaveLength(1);
    expect(simReducer(s, { type: 'ADVANCE' }).phase).toBe('planning');
  });

  it('pause only in training mode', () => {
    const comp = simReducer(createSession({ scenarioId: 'secure-knowledge', mode: 'competition', role: 'product', realMinutes: 30, seed: 1 }), { type: 'BEGIN' });
    expect(simReducer(comp, { type: 'PAUSE' }).paused).toBe(false);
    const train = simReducer(createSession({ scenarioId: 'secure-knowledge', mode: 'training', role: 'product', realMinutes: 30, seed: 1 }), { type: 'BEGIN' });
    const paused = simReducer(train, { type: 'PAUSE' });
    expect(paused.paused).toBe(true);
    expect(simReducer(paused, { type: 'TICK', realSeconds: 60 }).simElapsedSeconds).toBe(paused.simElapsedSeconds);
  });

  it('times out and jumps to debrief with auto records', () => {
    const s = simReducer(createSession({ scenarioId: 'rapid-prototype', mode: 'competition', role: 'builder', realMinutes: 30, seed: 3 }), { type: 'BEGIN' });
    const out = simReducer(s, { type: 'TICK', realSeconds: 31 * 60 });
    expect(out.phase).toBe('debrief');
    expect(out.timedOut).toBe(true);
    expect(out.records.every((r) => r.auto)).toBe(true);
    expect(computeResult(out).total).toBeLessThan(20);
  });

  it.each(SCENARIOS.map((s) => s.id))('scores best play high and risky play low on %s', (scenarioId) => {
    for (const mode of ['competition', 'express'] as const) {
      const best = play(createSession({ scenarioId, mode, role: 'security', realMinutes: 60, seed: 11 }), 'best');
      const worst = play(createSession({ scenarioId, mode, role: 'security', realMinutes: 60, seed: 11 }), 'worst');
      expect(best.phase).toBe('completed');
      const rb = computeResult(best);
      const rw = computeResult(worst);
      expect(rb.total).toBeGreaterThanOrEqual(85);
      expect(rw.total).toBeLessThan(40);
      expect(rb.penalties).toHaveLength(0);
      const d = buildDebrief(worst, rw);
      expect(d.improvements.length).toBeGreaterThan(0);
      expect(d.incidents.some((i) => !i.detected)).toBe(true);
    }
  });

  it('ignores unknown actions safely', () => {
    const s = createSession({ scenarioId: 'secure-knowledge', mode: 'training', role: 'product', realMinutes: 30, seed: 5 });
    expect(simReducer(s, { type: 'DECIDE', decisionId: 'nope', optionIds: ['x'] } as SimAction)).toBe(s);
  });
});
