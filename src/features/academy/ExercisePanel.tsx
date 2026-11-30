import { useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { ArrowRight, Check, Eye, Lightbulb, Play, RotateCcw, X } from 'lucide-react';
import type { Day, Exercise } from '@/content/types';
import { useProgress, type ExerciseStatus } from '@/store/progress';
import { exerciseStatus } from '@/store/selectors';
import { useShallowProgress } from '@/store/useShallowProgress';
import { evaluateCode, type CodeEvaluation } from '@/engine/sandbox/checker';
import { parseJson } from '@/engine/json/parseJson';
import { validateToolCall } from '@/engine/agent/tools';
import { CodeEditor } from '@/components/ui/CodeEditor';
import { Badge, Button, ButtonLink } from '@/components/ui/primitives';
import { ConfirmDialog, InlineFeedback } from '@/components/feedback/feedback';
import { cn } from '@/lib/cn';
import { QuizRunner } from './QuizRunner';
import { checkMatrix, checkWritten } from './rules';

export const STATUS_BADGE: Record<ExerciseStatus, { label: string; tone: 'ok' | 'accent' | 'warn' | 'neutral' }> = {
  solved: { label: 'Réussi seul', tone: 'ok' },
  solvedWithHint: { label: 'Réussi avec indice', tone: 'accent' },
  understood: { label: 'Compris après correction', tone: 'warn' },
  attempted: { label: 'Tenté', tone: 'neutral' },
};

const Section = ({ children }: { children: ReactNode }) => <div className="space-y-4">{children}</div>;

const CodeResult = ({ ev }: { ev: CodeEvaluation }) => (
  <div className="space-y-3">
    <div className="overflow-hidden rounded-xl border border-line/[0.08]">
      <div className="flex items-center justify-between border-b border-line/[0.06] bg-surface-2 px-3 py-2">
        <span className="eyebrow">Console</span>
        <span className="font-mono text-[0.625rem] text-ink-faint">bac à sable local · aucun accès au navigateur</span>
      </div>
      <pre className="max-h-48 overflow-auto bg-[#0f1216] p-3 font-mono text-[0.8125rem] leading-relaxed">
        {ev.logs.length ? ev.logs.map((l, i) => <div key={i} className="text-ink/90">› {l}</div>) : <span className="text-ink-faint">(rien n’a été affiché)</span>}
        {ev.error ? (
          <div className="mt-1 text-danger">
            ✕ {ev.error.message}
            {ev.error.line ? ` — ligne ${ev.error.line}${ev.error.column ? `, colonne ${ev.error.column}` : ''}` : ''}
          </div>
        ) : null}
      </pre>
    </div>
    <ul className="grid gap-1.5" aria-label="Vérifications">
      {ev.outcomes.map((o) => (
        <li key={o.label} className="flex items-start gap-2.5 text-sm">
          {o.passed ? <Check className="mt-0.5 size-4 shrink-0 text-ok" aria-label="réussi" /> : <X className="mt-0.5 size-4 shrink-0 text-danger" aria-label="échoué" />}
          <span className={o.passed ? 'text-ink/85' : 'text-ink'}>
            {o.label}
            {o.detail && !o.passed ? <span className="text-ink-muted"> — {o.detail}</span> : null}
          </span>
        </li>
      ))}
    </ul>
  </div>
);

export const ExercisePanel = ({ day, exercise, label }: { day: Day; exercise: Exercise; label: string }) => {
  const data = useShallowProgress();
  const { recordExercise, markHintUsed, markSolutionViewed } = useProgress.getState();
  const attempt = data.exercises[exercise.id];
  const status = exerciseStatus(exercise, data);
  const [showHint, setShowHint] = useState(false);
  const [showSolution, setShowSolution] = useState(false);
  const [confirmSolution, setConfirmSolution] = useState(false);
  const [feedback, setFeedback] = useState<{ passed: boolean; text?: string } | null>(null);

  const record = (passed: boolean, answer?: unknown) => {
    recordExercise({ exerciseId: exercise.id, dayId: day.id, passed, answer });
    setFeedback({ passed });
  };

  const canSeeSolution = Boolean(attempt && attempt.attempts > 0) || exercise.kind === 'lab' || exercise.kind === 'cyber' || exercise.kind === 'simulator';

  return (
    <article className="panel overflow-hidden" aria-labelledby={`${exercise.id}-title`}>
      <header className="flex flex-col gap-3 border-b border-line/[0.06] p-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <p className="eyebrow mb-1.5">{label}</p>
          <h3 id={`${exercise.id}-title`} className="text-lg font-semibold leading-snug">{exercise.title}</h3>
          <p className="mt-2 whitespace-pre-line text-[0.9375rem] leading-relaxed text-ink-muted">{exercise.brief}</p>
        </div>
        {status ? <Badge tone={STATUS_BADGE[status].tone}>{STATUS_BADGE[status].label}</Badge> : <Badge>À faire</Badge>}
      </header>

      <div className="space-y-4 p-5">
        <ExerciseBody exercise={exercise} day={day} savedAnswer={attempt?.answer} onResult={record} />

        {feedback ? (
          feedback.passed ? (
            <InlineFeedback tone="ok" title="Validé — enregistré localement">{exercise.explanation}</InlineFeedback>
          ) : (
            <InlineFeedback tone="warn" title="Pas encore validé">Corrige les points signalés puis réessaie. Les tentatives sont illimitées ; un indice est disponible.</InlineFeedback>
          )
        ) : null}

        {showHint ? <InlineFeedback tone="info" title="Indice">{exercise.hint}</InlineFeedback> : null}
        {showSolution ? (
          <div className="rounded-xl border border-warn/25 bg-warn/[0.05] p-4">
            <p className="mb-2 text-sm font-medium text-warn">Solution indicative</p>
            <pre className="whitespace-pre-wrap font-mono text-[0.8125rem] leading-relaxed text-ink/90">{exercise.solution}</pre>
            <p className="mt-3 text-sm leading-relaxed text-ink-muted">{exercise.explanation}</p>
          </div>
        ) : null}

        <div className="flex flex-wrap gap-2 border-t border-line/[0.06] pt-4">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              if (!showHint) markHintUsed(exercise.id, day.id);
              setShowHint((v) => !v);
            }}
          >
            <Lightbulb className="size-4" /> {showHint ? 'Masquer l’indice' : 'Voir un indice'}
          </Button>
          <Button variant="ghost" size="sm" disabled={!canSeeSolution} title={canSeeSolution ? undefined : 'Disponible après une première tentative'} onClick={() => (showSolution ? setShowSolution(false) : setConfirmSolution(true))}>
            <Eye className="size-4" /> {showSolution ? 'Masquer la solution' : canSeeSolution ? 'Voir la solution' : 'Solution après une tentative'}
          </Button>
        </div>
      </div>

      <ConfirmDialog
        open={confirmSolution}
        title="Afficher la solution ?"
        confirmLabel="Afficher"
        onCancel={() => setConfirmSolution(false)}
        onConfirm={() => {
          markSolutionViewed(exercise.id, day.id);
          setShowSolution(true);
          setConfirmSolution(false);
        }}
      >
        Si tu valides ensuite l’exercice, il sera enregistré « compris après correction » plutôt que « réussi seul ». Ce n’est pas une pénalité : c’est une information honnête pour ta révision.
      </ConfirmDialog>
    </article>
  );
};

const ExerciseBody = ({ exercise, day, savedAnswer, onResult }: { exercise: Exercise; day: Day; savedAnswer: unknown; onResult: (passed: boolean, answer?: unknown) => void }) => {
  switch (exercise.kind) {
    case 'code':
      return <CodeBody key={exercise.id} exercise={exercise} saved={typeof savedAnswer === 'string' ? savedAnswer : undefined} onResult={onResult} />;
    case 'quiz':
      return <QuizRunner questions={exercise.questions} passRatio={exercise.passRatio} onSubmit={(r) => onResult(r.passed, r.answers)} submitLabel="Vérifier" />;
    case 'json-fix':
    case 'json-toolcall':
      return <JsonBody key={exercise.id} exercise={exercise} saved={typeof savedAnswer === 'string' ? savedAnswer : undefined} onResult={onResult} />;
    case 'written':
      return <WrittenBody key={exercise.id} exercise={exercise} saved={savedAnswer as Record<string, string> | undefined} onResult={onResult} />;
    case 'matrix':
      return <MatrixBody key={exercise.id} exercise={exercise} saved={savedAnswer as Record<string, boolean> | undefined} onResult={onResult} />;
    case 'lab':
      return (
        <LinkedBody to={exercise.route} cta="Ouvrir dans le Laboratory" text="Cet exercice se réalise dans le Laboratory. Il est validé automatiquement quand la mission y est réussie." />
      );
    case 'cyber':
      return (
        <LinkedBody to={`/cyber/${exercise.scenarioIds[0]}`} cta="Ouvrir le Cyber Range" text={`Scénarios concernés : ${exercise.scenarioIds.map((s) => s.toUpperCase()).join(', ')}. Validation automatique quand ${exercise.minBlocked} scénario(s) sont bloqués.`} />
      );
    case 'simulator':
      return (
        <LinkedBody to={`/simulator?mode=${exercise.requireMode === 'competition' ? 'competition' : 'training'}&from=${day.id}`} cta="Ouvrir le simulateur" text={`Validation automatique quand une session ${exercise.requireMode === 'competition' ? 'en mode compétition ' : ''}atteint le débriefing.`} />
      );
  }
};

const LinkedBody = ({ to, cta, text }: { to: string; cta: string; text: string }) => (
  <div className="flex flex-col gap-3 rounded-xl border border-line/[0.06] bg-surface-2/50 p-4 sm:flex-row sm:items-center sm:justify-between">
    <p className="text-sm leading-relaxed text-ink-muted">{text}</p>
    <ButtonLink to={to} variant="primary" className="shrink-0">
      {cta} <ArrowRight className="size-4" />
    </ButtonLink>
  </div>
);

const CodeBody = ({ exercise, saved, onResult }: { exercise: Extract<Exercise, { kind: 'code' }>; saved?: string; onResult: (passed: boolean, answer?: unknown) => void }) => {
  const [code, setCode] = useState(saved ?? exercise.starter);
  const [ev, setEv] = useState<CodeEvaluation | null>(null);
  const run = () => {
    const result = evaluateCode(code, exercise.checks);
    setEv(result);
    onResult(result.passed, code);
  };
  return (
    <Section>
      <CodeEditor value={code} onChange={setCode} label={`Code — ${exercise.title}`} errorLine={ev?.error?.line} />
      <div className="flex flex-wrap gap-2">
        <Button variant="primary" onClick={run}>
          <Play className="size-4" /> Exécuter et vérifier
        </Button>
        <Button variant="ghost" onClick={() => setCode(exercise.starter)}>
          <RotateCcw className="size-4" /> Réinitialiser
        </Button>
      </div>
      {ev ? <CodeResult ev={ev} /> : <p className="text-sm text-ink-faint">Le code s’exécute dans un interpréteur pédagogique isolé : pas d’accès au navigateur, au réseau ni au stockage.</p>}
    </Section>
  );
};

const JsonBody = ({ exercise, saved, onResult }: { exercise: Extract<Exercise, { kind: 'json-fix' | 'json-toolcall' }>; saved?: string; onResult: (passed: boolean, answer?: unknown) => void }) => {
  const [text, setText] = useState(saved ?? exercise.starter);
  const [result, setResult] = useState<{ ok: boolean; title: string; lines: string[]; line?: number } | null>(null);
  const check = () => {
    const parsed = parseJson(text);
    if (!parsed.ok) {
      setResult({ ok: false, title: `JSON invalide — ligne ${parsed.error.line}, colonne ${parsed.error.column}`, lines: [parsed.error.message, parsed.error.hint], line: parsed.error.line });
      onResult(false, text);
      return;
    }
    if (exercise.kind === 'json-toolcall') {
      const v = validateToolCall(parsed.value, exercise.whitelist);
      setResult(v.ok ? { ok: true, title: 'Appel d’outil valide', lines: ['Syntaxe, liste blanche, champs requis, types et longueurs : tout est conforme.'] } : { ok: false, title: 'JSON valide, mais l’appel est refusé', lines: v.errors });
      onResult(v.ok, text);
    } else {
      const missing = exercise.requiredKeys.filter((k) => !(typeof parsed.value === 'object' && parsed.value !== null && k in parsed.value));
      setResult(missing.length ? { ok: false, title: 'JSON valide mais incomplet', lines: missing.map((m) => `Clé manquante : « ${m} »`) } : { ok: true, title: 'JSON valide et complet', lines: [] });
      onResult(missing.length === 0, text);
    }
  };
  return (
    <Section>
      <CodeEditor value={text} onChange={setText} lang="json" label={`JSON — ${exercise.title}`} minRows={8} errorLine={result?.line} />
      <Button variant="primary" onClick={check}>
        <Play className="size-4" /> Valider
      </Button>
      {result ? (
        <InlineFeedback tone={result.ok ? 'ok' : 'error'} title={result.title}>
          {result.lines.length ? <ul className="list-disc space-y-0.5 pl-4">{result.lines.map((l) => <li key={l}>{l}</li>)}</ul> : null}
        </InlineFeedback>
      ) : null}
    </Section>
  );
};

const WrittenBody = ({ exercise, saved, onResult }: { exercise: Extract<Exercise, { kind: 'written' }>; saved?: Record<string, string>; onResult: (passed: boolean, answer?: unknown) => void }) => {
  const [values, setValues] = useState<Record<string, string>>(saved ?? {});
  const [checks, setChecks] = useState<ReturnType<typeof checkWritten> | null>(null);
  return (
    <Section>
      <p className="rounded-lg bg-surface-2/60 px-3 py-2 text-xs leading-relaxed text-ink-muted">
        Évaluation par règles : l’application vérifie la longueur et la présence des notions clés, pas la qualité de ta rédaction.
      </p>
      {exercise.fields.map((f) => {
        const c = checks?.find((x) => x.fieldId === f.id);
        return (
          <label key={f.id} className="block">
            <span className="mb-1.5 flex items-center justify-between text-sm font-medium">
              {f.label}
              {c ? c.ok ? <Check className="size-4 text-ok" aria-label="conforme" /> : <X className="size-4 text-danger" aria-label="à compléter" /> : null}
            </span>
            <textarea
              value={values[f.id] ?? ''}
              onChange={(e) => setValues((v) => ({ ...v, [f.id]: e.target.value }))}
              placeholder={f.placeholder}
              rows={f.minLength > 50 ? 4 : 2}
              className={cn('w-full rounded-xl border bg-surface-2/60 p-3 text-[0.9375rem] leading-relaxed outline-none placeholder:text-ink-faint focus:border-accent/50', c && !c.ok ? 'border-danger/40' : 'border-line/[0.08]')}
            />
            {c && !c.ok ? <span className="mt-1 block text-xs text-danger">{c.messages.join(' ')}</span> : null}
          </label>
        );
      })}
      <Button
        variant="primary"
        onClick={() => {
          const result = checkWritten(exercise.fields, values);
          setChecks(result);
          onResult(result.every((r) => r.ok), values);
        }}
      >
        <Check className="size-4" /> Vérifier
      </Button>
    </Section>
  );
};

const MatrixBody = ({ exercise, saved, onResult }: { exercise: Extract<Exercise, { kind: 'matrix' }>; saved?: Record<string, boolean>; onResult: (passed: boolean, answer?: unknown) => void }) => {
  const [grid, setGrid] = useState<Record<string, boolean>>(saved ?? {});
  const [checks, setChecks] = useState<ReturnType<typeof checkMatrix> | null>(null);
  return (
    <Section>
      <div className="overflow-x-auto rounded-xl border border-line/[0.08]">
        <table className="w-full min-w-[520px] text-sm">
          <thead>
            <tr className="bg-surface-2">
              <th className="p-3 text-left font-medium text-ink-muted">Agent</th>
              {exercise.cols.map((c) => (
                <th key={c.id} className="p-3 text-left font-mono text-xs font-normal text-ink-muted">{c.label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {exercise.rows.map((r) => (
              <tr key={r.id} className="border-t border-line/[0.06]">
                <th scope="row" className="p-3 text-left font-medium">{r.label}</th>
                {exercise.cols.map((c) => {
                  const key = `${r.id}:${c.id}`;
                  const wrong = checks?.find((x) => x.row === r.id && x.col === c.id && !x.ok);
                  return (
                    <td key={c.id} className="p-2">
                      <button
                        role="checkbox"
                        aria-checked={Boolean(grid[key])}
                        aria-label={`${r.label} — ${c.label}`}
                        onClick={() => setGrid((g) => ({ ...g, [key]: !g[key] }))}
                        className={cn('grid size-11 place-items-center rounded-lg border transition-colors', grid[key] ? 'border-accent/60 bg-accent/15 text-accent' : 'border-line/[0.12] text-transparent hover:border-line/[0.24]', wrong && 'ring-2 ring-danger/60')}
                      >
                        <Check className="size-4" />
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Button
        variant="primary"
        onClick={() => {
          const result = checkMatrix(exercise.constraints, grid);
          setChecks(result);
          onResult(result.every((r) => r.ok), grid);
        }}
      >
        <Check className="size-4" /> Vérifier les permissions
      </Button>
      {checks && checks.some((c) => !c.ok) ? (
        <ul className="space-y-1 text-sm">
          {checks.filter((c) => !c.ok).map((c) => (
            <li key={`${c.row}-${c.col}`} className="flex gap-2 text-ink/90">
              <X className="mt-0.5 size-4 shrink-0 text-danger" aria-hidden />
              {c.reason}
            </li>
          ))}
        </ul>
      ) : null}
    </Section>
  );
};

export const LinkToDay = ({ dayId, children }: { dayId: string; children: ReactNode }) => (
  <Link to={`/academy/${dayId}`} className="text-accent underline-offset-4 hover:underline">
    {children}
  </Link>
);
