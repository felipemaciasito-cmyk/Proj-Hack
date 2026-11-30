import { useMemo, useState } from 'react';
import { Check, CheckCircle2, X } from 'lucide-react';
import { parseJson } from '@/engine/json/parseJson';
import { validateToolCall } from '@/engine/agent/tools';
import { JSON01_QUESTIONS, JSON02_BROKEN, JSON02_REQUIRED, JSON03_STARTER, JSON_SAMPLE } from '@/content/lab/lab';
import { useProgress } from '@/store/progress';
import { useShallowProgress } from '@/store/useShallowProgress';
import { CodeEditor } from '@/components/ui/CodeEditor';
import { Badge, Button, SectionTitle } from '@/components/ui/primitives';
import { InlineFeedback } from '@/components/feedback/feedback';
import { cn } from '@/lib/cn';

const TreeNode = ({ name, value, path, depth }: { name: string; value: unknown; path: string; depth: number }) => {
  const isObj = typeof value === 'object' && value !== null;
  const entries = isObj ? (Array.isArray(value) ? value.map((v, i) => [String(i), v] as const) : Object.entries(value as Record<string, unknown>)) : [];
  const childPath = (k: string) => (Array.isArray(value) ? `${path}[${k}]` : path ? `${path}.${k}` : k);
  return (
    <li className="font-mono text-[0.8125rem]">
      <div className="flex min-h-[28px] items-baseline gap-2" style={{ paddingLeft: depth * 14 }}>
        <span className="text-accent-strong">{name}</span>
        {isObj ? (
          <span className="text-ink-faint">{Array.isArray(value) ? `[${entries.length}]` : `{${entries.length}}`}</span>
        ) : (
          <span className={cn(typeof value === 'string' ? 'text-[#b5d99c]' : typeof value === 'number' ? 'text-[#e0b45c]' : 'text-[#c4a7f0]')}>{JSON.stringify(value)}</span>
        )}
        {path ? <span className="ml-auto hidden truncate text-[0.6875rem] text-ink-faint sm:inline">{path}</span> : null}
      </div>
      {isObj ? <ul>{entries.map(([k, v]) => <TreeNode key={k} name={k} value={v} path={childPath(k)} depth={depth + 1} />)}</ul> : null}
    </li>
  );
};

export const JsonInspector = () => {
  const [text, setText] = useState(JSON_SAMPLE);
  const parsed = useMemo(() => parseJson(text), [text]);
  const data = useShallowProgress();
  const { recordExercise, completeLab } = useProgress.getState();

  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [checked01, setChecked01] = useState(false);
  const [fixText, setFixText] = useState(JSON02_BROKEN);
  const fix = useMemo(() => parseJson(fixText), [fixText]);
  const [callText, setCallText] = useState(JSON03_STARTER);
  const [callResult, setCallResult] = useState<{ ok: boolean; errors: string[] } | null>(null);

  const json02ok = fix.ok && JSON02_REQUIRED.every((k) => typeof fix.value === 'object' && fix.value !== null && k in fix.value);

  return (
    <div className="space-y-4">
      <section className="panel grid grid-cols-1 gap-4 p-5 lg:grid-cols-2" aria-labelledby="inspector-title">
        <div className="space-y-3">
          <h2 id="inspector-title" className="font-semibold">Éditeur avec validation en direct</h2>
          <CodeEditor value={text} onChange={setText} lang="json" label="JSON à inspecter" minRows={14} errorLine={parsed.ok ? undefined : parsed.error.line} />
          {parsed.ok ? (
            <InlineFeedback tone="ok" title="JSON valide" />
          ) : (
            <InlineFeedback tone="error" title={`Ligne ${parsed.error.line}, colonne ${parsed.error.column} — ${parsed.error.message}`}>{parsed.error.hint}</InlineFeedback>
          )}
        </div>
        <div>
          <SectionTitle>Arbre de lecture (chemin d’accès à droite)</SectionTitle>
          <div className="max-h-[440px] overflow-auto rounded-xl border border-line/[0.06] bg-[#0f1216] p-3">
            {parsed.ok ? <ul><TreeNode name="racine" value={parsed.value} path="" depth={0} /></ul> : <p className="text-sm text-ink-faint">Corrige l’erreur pour afficher l’arbre.</p>}
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <section className="panel space-y-3 p-5" aria-labelledby="json01">
          <div className="flex items-start justify-between gap-2">
            <h2 id="json01" className="font-semibold">JSON-01 — Lire un objet</h2>
            {data.exercises['lab-json01']?.status === 'solved' ? <Badge tone="ok">Réussi</Badge> : null}
          </div>
          <p className="text-sm text-ink-muted">À partir de l’exemple ci-dessus (bouton pour le recharger), lis les champs imbriqués.</p>
          <Button size="sm" variant="ghost" onClick={() => setText(JSON_SAMPLE)}>Recharger l’exemple</Button>
          {JSON01_QUESTIONS.map((q) => {
            const ok = (answers[q.id] ?? '').trim().replace(/^"|"$/g, '') === q.expected;
            return (
              <label key={q.id} className="block text-sm">
                <span className="mb-1 flex items-center justify-between font-mono text-xs text-ink-muted">
                  {q.path}
                  {checked01 ? ok ? <Check className="size-4 text-ok" aria-label="correct" /> : <X className="size-4 text-danger" aria-label="incorrect" /> : null}
                </span>
                <input value={answers[q.id] ?? ''} onChange={(e) => setAnswers((a) => ({ ...a, [q.id]: e.target.value }))} placeholder={q.label} autoCapitalize="off" autoCorrect="off" className="h-11 w-full rounded-lg border border-line/[0.1] bg-surface-2 px-3 font-mono text-sm outline-none focus:border-accent/50" />
              </label>
            );
          })}
          <Button
            size="sm"
            variant="primary"
            onClick={() => {
              setChecked01(true);
              const passed = JSON01_QUESTIONS.every((q) => (answers[q.id] ?? '').trim().replace(/^"|"$/g, '') === q.expected);
              recordExercise({ exerciseId: 'lab-json01', dayId: 'lab', passed, answer: answers });
            }}
          >
            Vérifier
          </Button>
        </section>

        <section className="panel space-y-3 p-5" aria-labelledby="json02">
          <div className="flex items-start justify-between gap-2">
            <h2 id="json02" className="font-semibold">JSON-02 — Corriger un JSON</h2>
            {data.exercises['lab-json02']?.status === 'solved' ? <Badge tone="ok">Réussi</Badge> : null}
          </div>
          <p className="text-sm text-ink-muted">Plusieurs erreurs : guillemets manquants ou simples, virgule finale, accolade oubliée. Corrige-les une à une.</p>
          <CodeEditor value={fixText} onChange={setFixText} lang="json" label="JSON à corriger" minRows={8} errorLine={fix.ok ? undefined : fix.error.line} />
          {fix.ok ? (
            <InlineFeedback tone={json02ok ? 'ok' : 'warn'} title={json02ok ? 'Valide' : 'Valide, mais la clé « report » manque'} />
          ) : (
            <InlineFeedback tone="error" title={`Ligne ${fix.error.line}, col. ${fix.error.column}`}>{fix.error.message} {fix.error.hint}</InlineFeedback>
          )}
          <Button size="sm" variant="primary" disabled={!json02ok} onClick={() => recordExercise({ exerciseId: 'lab-json02', dayId: 'lab', passed: true, answer: fixText })}>
            Enregistrer la correction
          </Button>
        </section>

        <section className="panel space-y-3 p-5" aria-labelledby="json03">
          <div className="flex items-start justify-between gap-2">
            <h2 id="json03" className="font-semibold">JSON-03 — Valider un appel d’outil</h2>
            {data.labs['json-toolcall'] ? <Badge tone="ok"><CheckCircle2 className="size-3" /> Mission</Badge> : null}
          </div>
          <p className="text-sm text-ink-muted">Liste blanche : searchKnowledgeBase. Exigé : type, champs requis, limit entier de 1 à 5.</p>
          <CodeEditor value={callText} onChange={setCallText} lang="json" label="Appel d’outil JSON" minRows={7} />
          <Button
            size="sm"
            variant="primary"
            onClick={() => {
              const p = parseJson(callText);
              if (!p.ok) {
                setCallResult({ ok: false, errors: [`Ligne ${p.error.line} : ${p.error.message}`] });
                return;
              }
              const v = validateToolCall(p.value, ['searchKnowledgeBase']);
              setCallResult(v.ok ? { ok: true, errors: [] } : { ok: false, errors: v.errors });
              if (v.ok) completeLab('json-toolcall');
            }}
          >
            Valider l’appel
          </Button>
          {callResult ? (
            <InlineFeedback tone={callResult.ok ? 'ok' : 'error'} title={callResult.ok ? 'Appel accepté par le validateur' : 'Appel refusé'}>
              {callResult.errors.length ? <ul className="list-disc pl-4">{callResult.errors.map((e) => <li key={e}>{e}</li>)}</ul> : null}
            </InlineFeedback>
          ) : null}
        </section>
      </div>
    </div>
  );
};
