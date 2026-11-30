import { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Check, X } from 'lucide-react';
import type { QuizQuestion } from '@/content/types';
import { cn } from '@/lib/cn';
import { hashString, seededShuffle } from '@/lib/rng';
import { Button } from '@/components/ui/primitives';
import { InlineFeedback } from '@/components/feedback/feedback';
import { gradeQuiz, isAnswered, type QuizAnswer } from './quizGrading';

const choiceClass = (selected: boolean, state?: 'correct' | 'wrong') =>
  cn(
    'flex min-h-[48px] w-full items-center gap-3 rounded-xl border px-4 py-2.5 text-left text-[0.9375rem] transition-colors',
    state === 'correct' && 'border-ok/50 bg-ok/[0.08]',
    state === 'wrong' && 'border-danger/50 bg-danger/[0.08]',
    !state && (selected ? 'border-accent/60 bg-accent/[0.08] text-ink' : 'border-line/[0.08] bg-surface-2/60 text-ink/90 hover:border-line/[0.16]'),
  );

const QuestionView = ({ q, answer, onAnswer, locked }: { q: QuizQuestion; answer: QuizAnswer; onAnswer: (a: QuizAnswer) => void; locked: boolean }) => {
  const seed = hashString(q.id + q.prompt);

  if (q.kind === 'single') {
    return (
      <div role="radiogroup" aria-label={q.prompt} className="grid gap-2">
        {q.options.map((o) => {
          const selected = answer === o.id;
          const state = locked ? (o.id === q.answer ? 'correct' : selected ? 'wrong' : undefined) : undefined;
          return (
            <button key={o.id} role="radio" aria-checked={selected} disabled={locked} onClick={() => onAnswer(o.id)} className={choiceClass(selected, state)}>
              <span className={cn('grid size-5 shrink-0 place-items-center rounded-full border', selected ? 'border-accent bg-accent text-accent-ink' : 'border-line/[0.25]')}>
                {selected ? <span className="size-1.5 rounded-full bg-accent-ink" /> : null}
              </span>
              <span>{o.label}</span>
            </button>
          );
        })}
      </div>
    );
  }

  if (q.kind === 'order') {
    // Ordre initial mélangé de façon déterministe ; déplacement par boutons (pas de glisser-déposer : plus fiable au doigt).
    const current = (Array.isArray(answer) && answer.length === q.items.length ? answer : seededShuffle(q.items.map((i) => i.id), seed)) as string[];
    const move = (idx: number, dir: -1 | 1) => {
      const next = [...current];
      const j = idx + dir;
      if (j < 0 || j >= next.length) return;
      [next[idx], next[j]] = [next[j] as string, next[idx] as string];
      onAnswer(next);
    };
    return (
      <ol className="grid gap-2">
        {current.map((id, idx) => {
          const item = q.items.find((i) => i.id === id)!;
          const state = locked ? (q.items[idx]?.id === id ? 'correct' : 'wrong') : undefined;
          return (
            <li key={id} className={cn(choiceClass(false, state), 'pr-2')}>
              <span className="tabular w-5 shrink-0 font-mono text-xs text-ink-faint">{idx + 1}</span>
              <span className="flex-1">{item.label}</span>
              {!locked ? (
                <span className="flex gap-1">
                  <button onClick={() => move(idx, -1)} disabled={idx === 0} aria-label={`Monter « ${item.label} »`} className="grid size-10 place-items-center rounded-lg text-ink-muted hover:bg-surface-3 disabled:opacity-25">
                    <ArrowUp className="size-4" />
                  </button>
                  <button onClick={() => move(idx, 1)} disabled={idx === current.length - 1} aria-label={`Descendre « ${item.label} »`} className="grid size-10 place-items-center rounded-lg text-ink-muted hover:bg-surface-3 disabled:opacity-25">
                    <ArrowDown className="size-4" />
                  </button>
                </span>
              ) : null}
            </li>
          );
        })}
      </ol>
    );
  }

  if (q.kind === 'match') {
    const map = (answer && typeof answer === 'object' && !Array.isArray(answer) ? answer : {}) as Record<string, string>;
    const rights = seededShuffle(q.pairs.map((p) => p.right), seed);
    return (
      <div className="grid gap-2">
        {q.pairs.map((p) => {
          const state = locked ? (map[p.left] === p.right ? 'correct' : 'wrong') : undefined;
          return (
            <label key={p.left} className={cn(choiceClass(false, state), 'flex-col items-stretch gap-2 sm:flex-row sm:items-center')}>
              <span className="flex-1 font-medium">{p.left}</span>
              <select
                value={map[p.left] ?? ''}
                disabled={locked}
                onChange={(e) => onAnswer({ ...map, [p.left]: e.target.value })}
                className="h-11 rounded-lg border border-line/[0.12] bg-surface-1 px-3 text-sm text-ink sm:max-w-[60%]"
              >
                <option value="">Choisir…</option>
                {rights.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </label>
          );
        })}
      </div>
    );
  }

  const map = (answer && typeof answer === 'object' && !Array.isArray(answer) ? answer : {}) as Record<string, string>;
  return (
    <div className="grid gap-2">
      {q.items.map((item) => {
        const state = locked ? (map[item.id] === item.category ? 'correct' : 'wrong') : undefined;
        return (
          <div key={item.id} className={cn(choiceClass(false, state), 'flex-col items-stretch gap-2')}>
            <span>{item.label}</span>
            <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label={`Catégorie pour : ${item.label}`}>
              {q.categories.map((c) => {
                const selected = map[item.id] === c.id;
                return (
                  <button
                    key={c.id}
                    role="radio"
                    aria-checked={selected}
                    disabled={locked}
                    onClick={() => onAnswer({ ...map, [item.id]: c.id })}
                    className={cn('h-10 rounded-lg border px-3 text-sm transition-colors', selected ? 'border-accent/60 bg-accent/15 text-ink' : 'border-line/[0.1] text-ink-muted hover:text-ink')}
                  >
                    {c.label}
                  </button>
                );
              })}
            </div>
            {locked && map[item.id] !== item.category ? (
              <span className="text-xs text-ink-muted">Attendu : {q.categories.find((c) => c.id === item.category)?.label}</span>
            ) : null}
          </div>
        );
      })}
    </div>
  );
};

type Props = {
  questions: QuizQuestion[];
  passRatio: number;
  onSubmit: (result: { correct: number; total: number; passed: boolean; answers: Record<string, QuizAnswer> }) => void;
  submitLabel?: string;
};

export const QuizRunner = ({ questions, passRatio, onSubmit, submitLabel = 'Valider mes réponses' }: Props) => {
  const [answers, setAnswers] = useState<Record<string, QuizAnswer>>({});
  const [submitted, setSubmitted] = useState(false);
  const result = useMemo(() => (submitted ? gradeQuiz(questions, answers) : null), [submitted, questions, answers]);
  const needed = Math.ceil(passRatio * questions.length);
  const unanswered = questions.filter((q) => !isAnswered(q, answers[q.id]) && q.kind !== 'order').length;

  const submit = () => {
    // Les questions d'ordre non touchées utilisent l'ordre affiché.
    const full = { ...answers };
    for (const q of questions) {
      if (q.kind === 'order' && !Array.isArray(full[q.id])) full[q.id] = seededShuffle(q.items.map((i) => i.id), hashString(q.id + q.prompt));
    }
    setAnswers(full);
    const graded = gradeQuiz(questions, full);
    setSubmitted(true);
    onSubmit({ correct: graded.correct, total: graded.total, passed: graded.correct >= needed, answers: full });
  };

  return (
    <div className="space-y-5">
      {questions.map((q, i) => {
        const grade = result?.grades.find((g) => g.id === q.id);
        return (
          <fieldset key={q.id} className="space-y-3">
            <legend className="mb-3 flex gap-3 text-[0.9375rem] font-medium leading-snug">
              <span className="tabular mt-0.5 font-mono text-xs text-ink-faint">{String(i + 1).padStart(2, '0')}</span>
              <span>{q.prompt}</span>
            </legend>
            {q.kind === 'single' && q.code ? (
              <pre className="overflow-x-auto rounded-xl border border-line/[0.06] bg-[#0f1216] p-3 font-mono text-[0.8125rem] leading-relaxed text-ink/90">{q.code}</pre>
            ) : null}
            <QuestionView q={q} answer={answers[q.id]} onAnswer={(a) => setAnswers((s) => ({ ...s, [q.id]: a }))} locked={submitted} />
            {grade ? (
              <div className={cn('flex gap-2.5 rounded-xl border p-3 text-sm leading-relaxed', grade.correct ? 'border-ok/25 bg-ok/[0.05]' : 'border-danger/25 bg-danger/[0.05]')}>
                {grade.correct ? <Check className="mt-0.5 size-4 shrink-0 text-ok" aria-label="Correct" /> : <X className="mt-0.5 size-4 shrink-0 text-danger" aria-label="Incorrect" />}
                <p className="text-ink/90">
                  {grade.detail ? <span className="font-medium">{grade.detail}. </span> : null}
                  {q.explanation}
                </p>
              </div>
            ) : null}
          </fieldset>
        );
      })}
      <div className="flex flex-wrap items-center gap-3 border-t border-line/[0.06] pt-4">
        {!submitted ? (
          <>
            <Button variant="primary" onClick={submit} disabled={unanswered > 0}>
              {submitLabel}
            </Button>
            <span className="text-sm text-ink-faint">{unanswered > 0 ? `${unanswered} question(s) sans réponse` : `Réussite à partir de ${needed}/${questions.length}`}</span>
          </>
        ) : (
          <>
            {result && result.correct >= needed ? (
              <InlineFeedback tone="ok" title={`${result.correct}/${result.total} — validé`} className="flex-1">
                Résultat enregistré localement.
              </InlineFeedback>
            ) : (
              <InlineFeedback tone="warn" title={`${result?.correct}/${result?.total} — pas encore`} className="flex-1">
                Lis les explications, puis recommence : les tentatives sont illimitées.
              </InlineFeedback>
            )}
            <Button
              onClick={() => {
                setAnswers({});
                setSubmitted(false);
              }}
            >
              Recommencer
            </Button>
          </>
        )}
      </div>
    </div>
  );
};
