import { describe, expect, it } from 'vitest';
import { runSandbox } from './interpreter';
import { evaluateCode } from './checker';

describe('sandbox interpreter', () => {
  it('runs variables, template literals and console.log', () => {
    const r = runSandbox('const teamName = "Blue Circuit";\nconst n = 3;\nconsole.log(`${teamName} : ${n} membres`);');
    expect(r.ok).toBe(true);
    expect(r.logs).toEqual(['Blue Circuit : 3 membres']);
  });

  it('supports functions, loops, arrays and callbacks', () => {
    const code = `
      const alerts = [{ severity: 'high', resolved: false }, { severity: 'low', resolved: false }, { severity: 'high', resolved: true }];
      function countOpenHigh(list) {
        let count = 0;
        for (const a of list) { if (a.severity === 'high' && !a.resolved) count++; }
        return count;
      }
      const viaFilter = alerts.filter((a) => a.severity === 'high' && !a.resolved).length;
      console.log(countOpenHigh(alerts), viaFilter);`;
    const r = runSandbox(code);
    expect(r.error).toBeUndefined();
    expect(r.logs).toEqual(['1 1']);
  });

  it('stops infinite loops with a step budget', () => {
    const r = runSandbox('while (true) {}');
    expect(r.ok).toBe(false);
    expect(r.error?.kind).toBe('limit');
  });

  it('has no access to host globals', () => {
    for (const code of ['window.alert(1)', 'document.cookie', 'fetch("/x")', 'globalThis', '[].constructor', '({}).__proto__']) {
      const r = runSandbox(code);
      expect(r.ok, code).toBe(false);
    }
  });

  it('refuses const reassignment with a French message', () => {
    const r = runSandbox('const a = 1; a = 2;');
    expect(r.error?.message).toMatch(/constante/);
  });

  it('reports syntax errors with location', () => {
    const r = runSandbox('const a = ;');
    expect(r.error?.kind).toBe('syntax');
    expect(r.error?.line).toBe(1);
  });

  it('evaluates exercise checks by calling learner functions', () => {
    const ev = evaluateCode(
      'function calculateScore(a, b, c) { return a + b + c; }',
      [
        { kind: 'call', fn: 'calculateScore', args: [10, 20, 30], expect: 60, label: 't1' },
        { kind: 'call', fn: 'calculateScore', args: [0, 5, 5], expect: 10, label: 't2' },
      ],
    );
    expect(ev.passed).toBe(true);
  });
});
