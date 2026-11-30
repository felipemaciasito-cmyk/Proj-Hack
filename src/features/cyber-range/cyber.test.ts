import { describe, expect, it } from 'vitest';
import { CYBER_SCENARIOS, scoreCyber } from '@/content/cyber/scenarios';
import { replayScenario } from './replay';

describe('cyber range', () => {
  it.each(CYBER_SCENARIOS.map((s) => s.id))('%s: ideal answers block the attack; naive answers do not', (id) => {
    const s = CYBER_SCENARIOS.find((x) => x.id === id)!;
    const suspicious = s.logs.filter((l) => l.suspicious).map((l) => l.id);
    const bestAction = [...s.actions].sort((a, b) => b.prevention - a.prevention)[0]!.id;
    const effective = s.defenses.filter((d) => d.effective).map((d) => d.id);
    const best = scoreCyber(s, suspicious, bestAction, effective);
    expect(best).toEqual({ detection: 3, prevention: 3, impact: 3, blocked: true });
    const worstAction = [...s.actions].sort((a, b) => a.prevention - b.prevention)[0]!.id;
    const ineffective = s.defenses.filter((d) => !d.effective).map((d) => d.id);
    expect(scoreCyber(s, [], worstAction, ineffective).blocked).toBe(false);
  });

  it.each(CYBER_SCENARIOS.filter((s) => s.replay).map((s) => s.id))('%s: replay is compromised before and safe after effective defenses', (id) => {
    const s = CYBER_SCENARIOS.find((x) => x.id === id)!;
    const r = replayScenario(s, s.defenses.filter((d) => d.effective).map((d) => d.id))!;
    expect(r.beforeCompromised).toBe(true);
    expect(r.afterCompromised).toBe(false);
  });
});
