import { collectNodeTypes, formatValue, runSandbox, toPlain, type SandboxValue } from './interpreter';

/** Vérifications déclaratives d'un exercice de code (aucune exécution de code hôte). */
export type CodeCheck =
  | { kind: 'var'; name: string; type: 'string' | 'number' | 'boolean' | 'array' | 'object'; label: string }
  | { kind: 'call'; fn: string; args: unknown[]; expect: unknown; label: string }
  | { kind: 'logIncludes'; parts: string[]; label: string }
  | { kind: 'logCount'; min: number; label: string }
  | { kind: 'uses'; nodeTypes: string[]; label: string }
  | { kind: 'linesAtLeast'; min: number; label: string };

export type CheckOutcome = { label: string; passed: boolean; detail?: string };

export type CodeEvaluation = {
  passed: boolean;
  outcomes: CheckOutcome[];
  logs: string[];
  error?: { message: string; line?: number; column?: number; kind: string };
};

const deepEqual = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);

const typeMatches = (v: SandboxValue, type: string): boolean => {
  if (type === 'array') return Array.isArray(v);
  if (type === 'object') return typeof v === 'object' && v !== null && !Array.isArray(v);
  return typeof v === type;
};

export const evaluateCode = (code: string, checks: CodeCheck[]): CodeEvaluation => {
  const run = runSandbox(code);
  const nodeTypes = collectNodeTypes(run.ast);
  const outcomes: CheckOutcome[] = checks.map((check) => {
    switch (check.kind) {
      case 'var': {
        if (!(check.name in run.globals)) return { label: check.label, passed: false, detail: `Variable « ${check.name} » introuvable.` };
        const v = run.globals[check.name] as SandboxValue;
        const ok = typeMatches(v, check.type);
        return { label: check.label, passed: ok, detail: ok ? undefined : `Type obtenu : ${Array.isArray(v) ? 'array' : typeof v}.` };
      }
      case 'call': {
        const res = run.call(check.fn, check.args as SandboxValue[]);
        if (!res.ok) return { label: check.label, passed: false, detail: res.error };
        const got = toPlain(res.value);
        const ok = deepEqual(got, check.expect);
        return {
          label: check.label,
          passed: ok,
          detail: ok ? `→ ${formatValue(res.value, 1)}` : `Attendu ${JSON.stringify(check.expect)}, obtenu ${formatValue(res.value, 1)}.`,
        };
      }
      case 'logIncludes': {
        const all = run.logs.join('\n').toLowerCase();
        const missing = check.parts.filter((p) => !all.includes(p.toLowerCase()));
        return { label: check.label, passed: missing.length === 0, detail: missing.length ? `Absent de la console : ${missing.join(', ')}` : undefined };
      }
      case 'logCount':
        return { label: check.label, passed: run.logs.length >= check.min, detail: `${run.logs.length} ligne(s) affichée(s).` };
      case 'uses': {
        const ok = check.nodeTypes.some((t) => nodeTypes.has(t));
        return { label: check.label, passed: ok };
      }
      case 'linesAtLeast': {
        const count = code.split('\n').filter((l) => l.trim() && !l.trim().startsWith('//')).length;
        return { label: check.label, passed: count >= check.min, detail: `${count} ligne(s) de code.` };
      }
    }
  });
  return {
    passed: run.ok && outcomes.every((o) => o.passed),
    outcomes,
    logs: run.logs,
    error: run.error
      ? { message: run.error.message, line: run.error.line, column: run.error.column, kind: run.error.kind }
      : undefined,
  };
};
