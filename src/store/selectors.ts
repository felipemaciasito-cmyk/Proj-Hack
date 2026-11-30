import { CURRICULUM } from '@/content/curriculum';
import { getCyberScenario } from '@/content/cyber/scenarios';
import { DOMAINS, type Day, type DomainId, type Exercise } from '@/content/types';
import type { RoleId } from '@/engine/simulator/types';
import { isSolved, isValidated, type ExerciseStatus, type ProgressData } from './progress';

/** Statut effectif d'un exercice : certains sont validés par le Laboratory, le Cyber Range ou le simulateur. */
export const exerciseStatus = (exercise: Exercise, data: ProgressData): ExerciseStatus | undefined => {
  const recorded = data.exercises[exercise.id]?.status;
  if (exercise.kind === 'lab') return data.labs[exercise.task] ? 'solved' : recorded;
  if (exercise.kind === 'cyber') {
    const blocked = exercise.scenarioIds.filter((id) => {
      const r = data.cyber[id];
      return r && r.best.prevention >= 2 && r.best.impact >= 1 && getCyberScenario(id);
    }).length;
    return blocked >= exercise.minBlocked ? 'solved' : blocked > 0 ? 'attempted' : recorded;
  }
  if (exercise.kind === 'simulator') {
    const ok = data.simHistory.some((r) => exercise.requireMode === 'any' || r.mode === exercise.requireMode);
    return ok ? 'solved' : recorded;
  }
  return recorded;
};

export type DayStatus = 'notStarted' | 'inProgress' | 'mastered' | 'masteredAssisted';

export const DAY_STATUS_LABEL: Record<DayStatus, string> = {
  notStarted: 'À commencer',
  inProgress: 'En cours',
  mastered: 'Maîtrisée',
  masteredAssisted: 'Validée avec aide',
};

export const dayProgress = (day: Day, data: ProgressData) => {
  const guided = exerciseStatus(day.guided, data);
  const autonomous = exerciseStatus(day.autonomous, data);
  const quiz = data.quizzes[day.id];
  const essentials = [isValidated(guided), isValidated(autonomous), Boolean(quiz?.passed)];
  const done = essentials.filter(Boolean).length;
  const read = (data.lessonsRead[day.id] ?? []).length;
  let status: DayStatus = 'notStarted';
  if (done === 3) status = isSolved(guided) && isSolved(autonomous) ? 'mastered' : 'masteredAssisted';
  else if (done > 0 || read > 0 || guided || autonomous || quiz) status = 'inProgress';
  return { status, done, total: 3, ratio: done / 3, guided, autonomous, quiz, sectionsRead: read, sectionsTotal: day.sections.length };
};

export const overallProgress = (data: ProgressData) => {
  const days = CURRICULUM.map((d) => dayProgress(d, data));
  const done = days.reduce((acc, d) => acc + d.done, 0);
  const total = days.length * 3;
  return { ratio: done / total, done, total, mastered: days.filter((d) => d.status === 'mastered' || d.status === 'masteredAssisted').length };
};

export type Level = 'Découverte' | 'En cours' | 'Opérationnel avec assistance' | 'Opérationnel sur les tâches testées';

export const domainAssessment = (domain: DomainId, data: ProgressData) => {
  const days = CURRICULUM.filter((d) => d.domains.includes(domain));
  const items: { label: string; dayId: string; status?: ExerciseStatus | 'quiz-passed' }[] = [];
  for (const d of days) {
    items.push({ label: d.guided.title, dayId: d.id, status: exerciseStatus(d.guided, data) });
    items.push({ label: d.autonomous.title, dayId: d.id, status: exerciseStatus(d.autonomous, data) });
    items.push({ label: `Quiz du jour ${String(d.number).padStart(2, '0')}`, dayId: d.id, status: data.quizzes[d.id]?.passed ? 'quiz-passed' : undefined });
  }
  const demonstrated = items.filter((i) => i.status === 'solved' || i.status === 'quiz-passed');
  const assisted = items.filter((i) => i.status === 'solvedWithHint' || i.status === 'understood');
  const missing = items.filter((i) => !i.status || i.status === 'attempted');
  const v = (demonstrated.length + assisted.length) / items.length;
  const dRatio = demonstrated.length / items.length;
  let level: Level = 'Découverte';
  if (v >= 0.6) level = dRatio >= 0.8 ? 'Opérationnel sur les tâches testées' : 'Opérationnel avec assistance';
  else if (v >= 0.25) level = 'En cours';
  return { domain, label: DOMAINS[domain].label, items, demonstrated, assisted, missing, ratio: v, level };
};

export const recommendedRole = (data: ProgressData): { role: RoleId; reason: string } => {
  const r = (d: DomainId) => domainAssessment(d, data).ratio;
  const candidates: { role: RoleId; score: number; reason: string }[] = [
    { role: 'security', score: r('security') * 1.1, reason: 'Tes meilleurs résultats sont en sécurité LLM.' },
    { role: 'agent', score: r('agents'), reason: 'Tes meilleurs résultats portent sur les agents et leurs outils.' },
    { role: 'product', score: r('teamwork'), reason: 'Tu es solide sur le cadrage et le travail d’équipe.' },
    { role: 'builder', score: (r('code') + r('api')) / 2, reason: 'Tes bases code et API sont les plus avancées.' },
  ];
  const best = candidates.sort((a, b) => b.score - a.score)[0]!;
  if (best.score === 0) return { role: 'product', reason: 'Pas encore assez de résultats : Product / UX est un bon point d’entrée pour un débutant.' };
  return best;
};

/** Prochaine étape suggérée : première journée non maîtrisée à partir de la journée active. */
export const nextStep = (data: ProgressData) => {
  const ordered = [...CURRICULUM.filter((d) => d.number >= (CURRICULUM.find((x) => x.id === data.activeDayId)?.number ?? 1)), ...CURRICULUM];
  for (const day of ordered) {
    const p = dayProgress(day, data);
    if (p.status === 'mastered' || p.status === 'masteredAssisted') continue;
    const target = !isValidated(p.guided) ? 'guided' : !isValidated(p.autonomous) ? 'autonomous' : 'quiz';
    return { day, progress: p, target };
  }
  return null;
};
