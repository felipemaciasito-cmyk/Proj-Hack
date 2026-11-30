import { useState } from 'react';
import { Link } from 'react-router';
import { Check, Play, RotateCcw, X } from 'lucide-react';
import { runSandbox, formatValue, type SandboxValue } from '@/engine/sandbox/interpreter';
import { evaluateCode, type CodeEvaluation } from '@/engine/sandbox/checker';
import { JS02, JS_EXAMPLES } from '@/content/lab/lab';
import { useProgress } from '@/store/progress';
import { useShallowProgress } from '@/store/useShallowProgress';
import { CodeEditor } from '@/components/ui/CodeEditor';
import { Badge, Button, SectionTitle } from '@/components/ui/primitives';
import { InlineFeedback } from '@/components/feedback/feedback';
import { cn } from '@/lib/cn';

type Output = { logs: string[]; error?: string; vars: [string, SandboxValue][]; steps: number };

export const JsPlayground = () => {
  const [code, setCode] = useState(JS_EXAMPLES[0]!.code);
  const [out, setOut] = useState<Output | null>(null);
  const [challengeCode, setChallengeCode] = useState(JS02.starter);
  const [challenge, setChallenge] = useState<CodeEvaluation | null>(null);
  const [hint, setHint] = useState(false);
  const data = useShallowProgress();
  const js02 = data.exercises[JS02.id];

  const run = () => {
    const r = runSandbox(code);
    setOut({
      logs: r.logs,
      error: r.error ? `${r.error.message}${r.error.line ? ` (ligne ${r.error.line})` : ''}` : undefined,
      vars: Object.entries(r.globals).filter(([, v]) => typeof v !== 'object' || v === null || Array.isArray(v) || Object.keys(v).length < 12),
      steps: r.steps,
    });
  };

  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_380px]">
      <section className="panel space-y-4 p-5" aria-labelledby="pg-title">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="pg-title" className="font-semibold">Bac à sable</h2>
          <label className="flex items-center gap-2 text-sm text-ink-muted">
            Exemple
            <select onChange={(e) => setCode(JS_EXAMPLES.find((x) => x.id === e.target.value)?.code ?? code)} className="h-10 rounded-lg border border-line/[0.12] bg-surface-2 px-3 text-sm text-ink">
              {JS_EXAMPLES.map((x) => <option key={x.id} value={x.id}>{x.title}</option>)}
            </select>
          </label>
        </div>
        <CodeEditor value={code} onChange={setCode} label="Code du bac à sable" minRows={12} />
        <div className="flex gap-2">
          <Button variant="primary" onClick={run}><Play className="size-4" /> Exécuter</Button>
          <Button variant="ghost" onClick={() => { setCode(''); setOut(null); }}><RotateCcw className="size-4" /> Vider</Button>
        </div>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <div className="overflow-hidden rounded-xl border border-line/[0.08]">
            <div className="border-b border-line/[0.06] bg-surface-2 px-3 py-2"><span className="eyebrow">Console</span></div>
            <pre className="min-h-[120px] overflow-auto bg-[#0f1216] p-3 font-mono text-[0.8125rem] leading-relaxed">
              {!out ? <span className="text-ink-faint">Appuie sur Exécuter.</span> : null}
              {out?.logs.map((l, i) => <div key={i}>› {l}</div>)}
              {out?.error ? <div className="text-danger">✕ {out.error}</div> : null}
            </pre>
          </div>
          <div className="overflow-hidden rounded-xl border border-line/[0.08]">
            <div className="flex justify-between border-b border-line/[0.06] bg-surface-2 px-3 py-2"><span className="eyebrow">Variables globales</span>{out ? <span className="font-mono text-[0.625rem] text-ink-faint">{out.steps} étapes</span> : null}</div>
            <dl className="min-h-[120px] space-y-1 bg-[#0f1216] p-3 font-mono text-[0.8125rem]">
              {out?.vars.length ? out.vars.map(([k, v]) => (
                <div key={k} className="flex gap-2"><dt className="text-accent">{k}</dt><dd className="truncate text-ink/85">= {formatValue(v, 1)}</dd></div>
              )) : <span className="text-ink-faint">—</span>}
            </dl>
          </div>
        </div>
        <p className="text-xs leading-relaxed text-ink-faint">
          Interpréteur pédagogique : sous-ensemble de JavaScript (variables, fonctions, conditions, boucles, tableaux, objets, JSON, Math). Aucun accès à la page, au réseau ni au stockage ; arrêt automatique des boucles infinies.
        </p>
      </section>

      <aside className="space-y-4">
        <section className="panel space-y-3 p-5" aria-labelledby="js02-title">
          <div className="flex items-start justify-between gap-2">
            <h2 id="js02-title" className="font-semibold">{JS02.title}</h2>
            {js02 && js02.status !== 'attempted' ? <Badge tone="ok">Réussi</Badge> : null}
          </div>
          <p className="text-sm leading-relaxed text-ink-muted">{JS02.brief}</p>
          <CodeEditor value={challengeCode} onChange={setChallengeCode} label="Code du défi JS-02" minRows={5} />
          <div className="flex flex-wrap gap-2">
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                const ev = evaluateCode(challengeCode, JS02.checks);
                setChallenge(ev);
                useProgress.getState().recordExercise({ exerciseId: JS02.id, dayId: 'lab', passed: ev.passed, answer: challengeCode, hintUsed: hint });
              }}
            >
              <Play className="size-4" /> Tester
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setHint(true)}>Indice</Button>
          </div>
          {hint ? <InlineFeedback tone="info" title="Indice">{JS02.hint}</InlineFeedback> : null}
          {challenge ? (
            <ul className="space-y-1 text-sm">
              {challenge.error ? <li className="text-danger">✕ {challenge.error.message}</li> : null}
              {challenge.outcomes.map((o) => (
                <li key={o.label} className={cn('flex gap-2', o.passed ? 'text-ink/85' : 'text-ink')}>
                  {o.passed ? <Check className="mt-0.5 size-4 shrink-0 text-ok" aria-hidden /> : <X className="mt-0.5 size-4 shrink-0 text-danger" aria-hidden />}
                  <span>{o.label}{!o.passed && o.detail ? <span className="text-ink-muted"> — {o.detail}</span> : null}</span>
                </li>
              ))}
            </ul>
          ) : null}
        </section>
        <section className="panel p-5">
          <SectionTitle>Autres défis JavaScript</SectionTitle>
          <ul className="space-y-1 text-sm">
            <li><Link className="flex min-h-[44px] items-center text-ink/90 hover:text-accent" to="/academy/d01?tab=exercises">JS-01 — Variables · jour 01</Link></li>
            <li><Link className="flex min-h-[44px] items-center text-ink/90 hover:text-accent" to="/academy/d02?tab=exercises">JS-03 — Classer les risques · jour 02</Link></li>
            <li><Link className="flex min-h-[44px] items-center text-ink/90 hover:text-accent" to="/academy/d02?tab=exercises">JS-04 — Parcourir des alertes · jour 02</Link></li>
          </ul>
        </section>
      </aside>
    </div>
  );
};
