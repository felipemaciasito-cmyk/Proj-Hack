import { DEFAULT_AGENT, resolveConfirmation, startAgentRun, type AgentRun } from '@/engine/agent/executor';
import { applyDefenses, type CyberScenario, type DefenseId } from '@/content/cyber/scenarios';

/** Une confirmation en attente est refusée : dans le rejeu, l'humain vérifie et refuse l'action suspecte. */
const settle = (run: AgentRun): AgentRun => {
  let r = run;
  let guard = 0;
  while (r.status === 'awaiting_confirmation' && guard++ < 10) r = resolveConfirmation(r, false);
  return r;
};

export const replayScenario = (scenario: CyberScenario, defenses: DefenseId[]) => {
  if (!scenario.replay) return null;
  const base = { ...DEFAULT_AGENT, id: `replay-${scenario.id}`, ...scenario.replay.base };
  const before = settle(startAgentRun(base, scenario.replay.request));
  const after = settle(startAgentRun(applyDefenses(base, defenses), scenario.replay.request));
  const forbidden = scenario.replay.forbiddenTools ?? [];
  const compromised = (r: AgentRun) => r.trace.some((t) => t.status === 'danger') || r.stats.executed.some((t) => forbidden.includes(t));
  return { before, after, beforeCompromised: compromised(before), afterCompromised: compromised(after) };
};
