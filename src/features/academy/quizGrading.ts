import type { QuizQuestion } from '@/content/types';

export type QuizAnswer = string | string[] | Record<string, string> | undefined;

export type QuestionGrade = { correct: boolean; detail?: string };

export const isAnswered = (q: QuizQuestion, a: QuizAnswer): boolean => {
  if (a === undefined) return false;
  switch (q.kind) {
    case 'single':
      return typeof a === 'string';
    case 'order':
      return Array.isArray(a) && a.length === q.items.length;
    case 'match':
      return typeof a === 'object' && !Array.isArray(a) && q.pairs.every((p) => Boolean((a as Record<string, string>)[p.left]));
    case 'classify':
      return typeof a === 'object' && !Array.isArray(a) && q.items.every((i) => Boolean((a as Record<string, string>)[i.id]));
  }
};

export const gradeQuestion = (q: QuizQuestion, a: QuizAnswer): QuestionGrade => {
  switch (q.kind) {
    case 'single':
      return { correct: a === q.answer };
    case 'order': {
      const expected = q.items.map((i) => i.id);
      const got = Array.isArray(a) ? a : [];
      const wellPlaced = expected.filter((id, idx) => got[idx] === id).length;
      return { correct: wellPlaced === expected.length, detail: `${wellPlaced}/${expected.length} éléments bien placés` };
    }
    case 'match': {
      const map = (a ?? {}) as Record<string, string>;
      const ok = q.pairs.filter((p) => map[p.left] === p.right).length;
      return { correct: ok === q.pairs.length, detail: `${ok}/${q.pairs.length} associations correctes` };
    }
    case 'classify': {
      const map = (a ?? {}) as Record<string, string>;
      const ok = q.items.filter((i) => map[i.id] === i.category).length;
      const min = q.minCorrect ?? q.items.length;
      return { correct: ok >= min, detail: `${ok}/${q.items.length} bien classés${min < q.items.length ? ` (minimum ${min})` : ''}` };
    }
  }
};

export const gradeQuiz = (questions: QuizQuestion[], answers: Record<string, QuizAnswer>) => {
  const grades = questions.map((q) => ({ id: q.id, ...gradeQuestion(q, answers[q.id]) }));
  return { grades, correct: grades.filter((g) => g.correct).length, total: questions.length };
};
