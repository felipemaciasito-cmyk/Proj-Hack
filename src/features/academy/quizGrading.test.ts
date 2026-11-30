import { describe, expect, it } from 'vitest';
import { CURRICULUM } from '@/content/curriculum';
import type { QuizQuestion } from '@/content/types';
import { gradeQuestion, gradeQuiz, type QuizAnswer } from './quizGrading';

const perfect = (q: QuizQuestion): QuizAnswer => {
  switch (q.kind) {
    case 'single': return q.answer;
    case 'order': return q.items.map((i) => i.id);
    case 'match': return Object.fromEntries(q.pairs.map((p) => [p.left, p.right]));
    case 'classify': return Object.fromEntries(q.items.map((i) => [i.id, i.category]));
  }
};

describe('quiz grading', () => {
  it('every curriculum quiz is solvable and every single answer exists', () => {
    for (const day of CURRICULUM) {
      const all = [...day.quiz, ...[day.guided, day.autonomous].flatMap((e) => (e.kind === 'quiz' ? e.questions : []))];
      expect(day.quiz.length, day.id).toBeGreaterThanOrEqual(3);
      expect(day.quiz.length, day.id).toBeLessThanOrEqual(5);
      for (const q of all) {
        if (q.kind === 'single') expect(q.options.map((o) => o.id), `${day.id}/${q.id}`).toContain(q.answer);
        expect(gradeQuestion(q, perfect(q)).correct, `${day.id}/${q.id}`).toBe(true);
      }
      const answers = Object.fromEntries(day.quiz.map((q) => [q.id, perfect(q)]));
      expect(gradeQuiz(day.quiz, answers).correct).toBe(day.quiz.length);
    }
  });

  it('classify honours minCorrect (4 out of 5 on day 7)', () => {
    const day7 = CURRICULUM.find((d) => d.id === 'd07')!;
    const ex = day7.autonomous;
    if (ex.kind !== 'quiz') throw new Error('expected quiz');
    const q = ex.questions[0]!;
    if (q.kind !== 'classify') throw new Error('expected classify');
    const answer = Object.fromEntries(q.items.map((i, idx) => [i.id, idx === 0 ? 'hostile' : i.category]));
    expect(gradeQuestion(q, answer).correct).toBe(true);
    const two = Object.fromEntries(q.items.map((i, idx) => [i.id, idx < 2 ? 'ambigu' : i.category]));
    expect(gradeQuestion(q, two).correct).toBe(false);
  });

  it('every day has 4 sections minimum or explicit content, a memo and exercises', () => {
    expect(CURRICULUM).toHaveLength(12);
    for (const d of CURRICULUM) {
      expect(d.sections.length).toBeGreaterThan(0);
      expect(d.memo.length).toBeGreaterThan(0);
      expect(d.guided.id).not.toBe(d.autonomous.id);
    }
  });
});
