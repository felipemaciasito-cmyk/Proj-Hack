import { describe, expect, it } from 'vitest';
import { parseJson } from './parseJson';

describe('parseJson', () => {
  it('parses valid JSON like JSON.parse', () => {
    const text = '{ "agent": { "name": "A", "permissions": ["read"] }, "n": -2.5e1, "ok": true, "x": null }';
    const r = parseJson(text);
    expect(r.ok && r.value).toEqual(JSON.parse(text));
  });
  it.each([
    ['{ "a": 1, }', /virgule finale/i, 1],
    ['{ a: 1 }', /sans guillemets/i, 1],
    ['{ "a": 1', /accolade/i, 1],
    ["{ 'a': 1 }", /guillemets simples/i, 1],
    ['{\n  "a": 1\n  "b": 2\n}', /virgule manquante/i, 3],
  ])('explains %s', (text, re, line) => {
    const r = parseJson(text);
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.error.message).toMatch(re);
      expect(r.error.line).toBe(line);
    }
  });
});
