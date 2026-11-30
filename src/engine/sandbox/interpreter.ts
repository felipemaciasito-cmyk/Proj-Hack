/**
 * Interpréteur pédagogique d'un sous-ensemble de JavaScript.
 *
 * Pourquoi : le plan technique interdit `eval` / `new Function`. On analyse le code avec acorn
 * puis on l'exécute nœud par nœud dans un environnement fermé :
 * - aucun accès aux objets du navigateur (window, document, fetch, localStorage…) ;
 * - les méthodes de tableaux/chaînes sont réimplémentées ici, jamais appelées sur l'hôte ;
 * - accès interdit à `__proto__`, `constructor`, `prototype` ;
 * - budget d'étapes pour stopper les boucles infinies.
 */
import { parse, type Node } from 'acorn';

export type SandboxValue =
  | undefined
  | null
  | boolean
  | number
  | string
  | SandboxValue[]
  | SandboxObject
  | SandboxFunction;

export type SandboxObject = { [key: string]: SandboxValue };

export class SandboxFunction {
  constructor(
    readonly name: string,
    readonly params: Node[],
    readonly body: Node,
    readonly closure: Scope,
    readonly isExpressionBody: boolean,
    readonly native?: (args: SandboxValue[]) => SandboxValue,
  ) {}
}

export class SandboxError extends Error {
  constructor(
    message: string,
    readonly kind: 'syntax' | 'runtime' | 'limit' | 'unsupported',
    readonly line?: number,
    readonly column?: number,
  ) {
    super(message);
  }
}

type Binding = { value: SandboxValue; kind: 'const' | 'let' | 'var' | 'function' | 'param' };

class Scope {
  private readonly vars = new Map<string, Binding>();
  constructor(readonly parent: Scope | null) {}

  declare(name: string, value: SandboxValue, kind: Binding['kind']): void {
    if (this.vars.has(name) && kind !== 'var' && kind !== 'function') {
      throw new SandboxError(`« ${name} » est déjà déclaré dans ce bloc.`, 'runtime');
    }
    this.vars.set(name, { value, kind });
  }

  lookup(name: string): Binding | undefined {
    return this.vars.get(name) ?? this.parent?.lookup(name);
  }

  entries(): [string, SandboxValue][] {
    return [...this.vars.entries()].map(([k, b]) => [k, b.value]);
  }
}

class ReturnSignal {
  constructor(readonly value: SandboxValue) {}
}
class BreakSignal {}
class ContinueSignal {}

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype', '__defineGetter__', '__lookupGetter__']);

export type RunResult = {
  ok: boolean;
  logs: string[];
  error?: SandboxError;
  globals: Record<string, SandboxValue>;
  steps: number;
  /** Appelle une fonction déclarée par l'apprenant (pour les tests). */
  call: (fnName: string, args: SandboxValue[]) => { ok: true; value: SandboxValue } | { ok: false; error: string };
  ast?: Node;
};

const isPlainObject = (v: SandboxValue): v is SandboxObject =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

export const formatValue = (value: SandboxValue, depth = 0): string => {
  if (value === undefined) return 'undefined';
  if (value === null) return 'null';
  if (typeof value === 'string') return depth === 0 ? value : `"${value}"`;
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  if (value instanceof SandboxFunction) return `[Function ${value.name || 'anonyme'}]`;
  if (depth > 3) return Array.isArray(value) ? '[…]' : '{…}';
  if (Array.isArray(value)) return `[${value.map((v) => formatValue(v, depth + 1)).join(', ')}]`;
  const inner = Object.keys(value)
    .map((k) => `${k}: ${formatValue(value[k], depth + 1)}`)
    .join(', ');
  return inner ? `{ ${inner} }` : '{}';
};

const typeOf = (v: SandboxValue): string => {
  if (v === null) return 'object';
  if (v instanceof SandboxFunction) return 'function';
  if (Array.isArray(v)) return 'object';
  return typeof v;
};

/** Conversion vers une donnée hôte inerte (pour comparer dans les tests). */
export const toPlain = (v: SandboxValue): unknown => {
  if (v instanceof SandboxFunction) return `[Function ${v.name}]`;
  if (Array.isArray(v)) return v.map(toPlain);
  if (isPlainObject(v)) {
    const out: Record<string, unknown> = {};
    for (const k of Object.keys(v)) out[k] = toPlain(v[k]);
    return out;
  }
  return v;
};

const fromPlain = (v: unknown): SandboxValue => {
  if (v === null || v === undefined || typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') {
    return v as SandboxValue;
  }
  if (Array.isArray(v)) return v.map(fromPlain);
  if (typeof v === 'object') {
    const out: SandboxObject = {};
    for (const [k, val] of Object.entries(v as Record<string, unknown>)) {
      if (!FORBIDDEN_KEYS.has(k)) out[k] = fromPlain(val);
    }
    return out;
  }
  return undefined;
};

type AnyNode = Node & Record<string, unknown>;

class Interpreter {
  steps = 0;
  readonly logs: string[] = [];
  readonly global = new Scope(null);

  constructor(private readonly maxSteps: number) {
    this.installGlobals();
  }

  private native(name: string, fn: (args: SandboxValue[]) => SandboxValue): SandboxFunction {
    return new SandboxFunction(name, [], { type: 'EmptyStatement', start: 0, end: 0 } as Node, this.global, false, fn);
  }

  private installGlobals(): void {
    const num = (v: SandboxValue) => (typeof v === 'number' ? v : Number(v));
    const consoleObj: SandboxObject = {
      log: this.native('log', (args) => {
        this.logs.push(args.map((a) => formatValue(a)).join(' '));
        return undefined;
      }),
    };
    consoleObj.error = consoleObj.log;
    consoleObj.warn = consoleObj.log;
    const math: SandboxObject = {
      PI: Math.PI,
      max: this.native('max', (a) => Math.max(...a.map(num))),
      min: this.native('min', (a) => Math.min(...a.map(num))),
      round: this.native('round', (a) => Math.round(num(a[0]))),
      floor: this.native('floor', (a) => Math.floor(num(a[0]))),
      ceil: this.native('ceil', (a) => Math.ceil(num(a[0]))),
      abs: this.native('abs', (a) => Math.abs(num(a[0]))),
    };
    const json: SandboxObject = {
      stringify: this.native('stringify', (a) => {
        const spaces = typeof a[2] === 'number' ? a[2] : undefined;
        return JSON.stringify(toPlain(a[0]), null, spaces);
      }),
      parse: this.native('parse', (a) => {
        try {
          return fromPlain(JSON.parse(String(a[0])));
        } catch {
          throw new SandboxError('JSON.parse : le texte fourni n’est pas un JSON valide.', 'runtime');
        }
      }),
    };
    const objectNs: SandboxObject = {
      keys: this.native('keys', (a) => (isPlainObject(a[0] ?? null) ? Object.keys(a[0] as SandboxObject) : [])),
      values: this.native('values', (a) =>
        isPlainObject(a[0] ?? null) ? Object.values(a[0] as SandboxObject) : [],
      ),
    };
    const arrayNs: SandboxObject = {
      isArray: this.native('isArray', (a) => Array.isArray(a[0])),
    };
    this.global.declare('console', consoleObj, 'const');
    this.global.declare('Math', math, 'const');
    this.global.declare('JSON', json, 'const');
    this.global.declare('Object', objectNs, 'const');
    this.global.declare('Array', arrayNs, 'const');
    this.global.declare('Number', this.native('Number', (a) => Number(a[0])), 'const');
    this.global.declare('String', this.native('String', (a) => formatValue(a[0])), 'const');
    this.global.declare('Boolean', this.native('Boolean', (a) => Boolean(a[0])), 'const');
    this.global.declare('isNaN', this.native('isNaN', (a) => Number.isNaN(Number(a[0]))), 'const');
    this.global.declare('undefined', undefined, 'const');
    this.global.declare('NaN', NaN, 'const');
    this.global.declare('Infinity', Infinity, 'const');
  }

  private tick(node: Node): void {
    this.steps++;
    if (this.steps > this.maxSteps) {
      throw this.err(
        'Exécution interrompue : trop d’étapes. Une boucle ne se termine probablement jamais.',
        node,
        'limit',
      );
    }
  }

  private err(message: string, node: Node | undefined, kind: SandboxError['kind'] = 'runtime'): SandboxError {
    const loc = node ? (node as AnyNode).loc as { start: { line: number; column: number } } | undefined : undefined;
    return new SandboxError(message, kind, loc?.start.line, loc ? loc.start.column + 1 : undefined);
  }

  run(program: Node): void {
    this.execBlockBody((program as AnyNode).body as Node[], this.global);
  }

  private hoist(statements: Node[], scope: Scope): void {
    for (const st of statements) {
      const s = st as AnyNode;
      if (s.type === 'FunctionDeclaration') {
        const id = s.id as AnyNode;
        scope.declare(id.name as string, this.makeFunction(s, scope), 'function');
      }
    }
  }

  private execBlockBody(statements: Node[], scope: Scope): void {
    this.hoist(statements, scope);
    for (const st of statements) this.exec(st, scope);
  }

  private makeFunction(node: AnyNode, scope: Scope): SandboxFunction {
    const id = node.id as AnyNode | null;
    return new SandboxFunction(
      (id?.name as string) ?? '',
      node.params as Node[],
      node.body as Node,
      scope,
      node.expression === true,
    );
  }

  private exec(node: Node, scope: Scope): void {
    this.tick(node);
    const n = node as AnyNode;
    switch (n.type) {
      case 'EmptyStatement':
      case 'FunctionDeclaration':
        return;
      case 'ExpressionStatement':
        this.eval(n.expression as Node, scope);
        return;
      case 'VariableDeclaration': {
        const kind = n.kind as 'const' | 'let' | 'var';
        for (const d of n.declarations as AnyNode[]) {
          const id = d.id as AnyNode;
          if (id.type !== 'Identifier') throw this.err('La déstructuration n’est pas prise en charge ici.', id, 'unsupported');
          if (kind === 'const' && !d.init) throw this.err(`« const ${id.name as string} » doit recevoir une valeur.`, d);
          const value = d.init ? this.eval(d.init as Node, scope) : undefined;
          scope.declare(id.name as string, value, kind);
        }
        return;
      }
      case 'BlockStatement':
        this.execBlockBody(n.body as Node[], new Scope(scope));
        return;
      case 'ReturnStatement':
        throw new ReturnSignal(n.argument ? this.eval(n.argument as Node, scope) : undefined);
      case 'IfStatement':
        if (this.truthy(this.eval(n.test as Node, scope))) this.exec(n.consequent as Node, scope);
        else if (n.alternate) this.exec(n.alternate as Node, scope);
        return;
      case 'BreakStatement':
        throw new BreakSignal();
      case 'ContinueStatement':
        throw new ContinueSignal();
      case 'WhileStatement':
        while (this.truthy(this.eval(n.test as Node, scope))) {
          if (this.loopBody(n.body as Node, scope)) break;
        }
        return;
      case 'DoWhileStatement':
        do {
          if (this.loopBody(n.body as Node, scope)) break;
        } while (this.truthy(this.eval(n.test as Node, scope)));
        return;
      case 'ForStatement': {
        const loopScope = new Scope(scope);
        if (n.init) {
          const init = n.init as AnyNode;
          if (init.type === 'VariableDeclaration') this.exec(init, loopScope);
          else this.eval(init, loopScope);
        }
        while (!n.test || this.truthy(this.eval(n.test as Node, loopScope))) {
          if (this.loopBody(n.body as Node, loopScope)) break;
          if (n.update) this.eval(n.update as Node, loopScope);
        }
        return;
      }
      case 'ForOfStatement':
      case 'ForInStatement': {
        const iterable = this.eval(n.right as Node, scope);
        let items: SandboxValue[];
        if (n.type === 'ForOfStatement') {
          if (Array.isArray(iterable)) items = [...iterable];
          else if (typeof iterable === 'string') items = [...iterable];
          else throw this.err('for…of attend un tableau ou une chaîne.', n);
        } else {
          if (isPlainObject(iterable)) items = Object.keys(iterable);
          else if (Array.isArray(iterable)) items = iterable.map((_, i) => String(i));
          else throw this.err('for…in attend un objet.', n);
        }
        const left = n.left as AnyNode;
        for (const item of items) {
          const iterScope = new Scope(scope);
          if (left.type === 'VariableDeclaration') {
            const decl = (left.declarations as AnyNode[])[0];
            const id = decl?.id as AnyNode;
            iterScope.declare(id.name as string, item, left.kind as 'const' | 'let');
          } else if (left.type === 'Identifier') {
            this.assign(left, item, scope);
          }
          if (this.loopBody(n.body as Node, iterScope)) break;
        }
        return;
      }
      default:
        throw this.err(`Instruction non prise en charge dans ce bac à sable : ${n.type}.`, n, 'unsupported');
    }
  }

  /** Retourne true si la boucle doit s'arrêter (break). */
  private loopBody(body: Node, scope: Scope): boolean {
    try {
      this.exec(body, scope);
    } catch (e) {
      if (e instanceof BreakSignal) return true;
      if (e instanceof ContinueSignal) return false;
      throw e;
    }
    return false;
  }

  truthy(v: SandboxValue): boolean {
    if (v instanceof SandboxFunction) return true;
    return Boolean(v);
  }

  private assign(target: AnyNode, value: SandboxValue, scope: Scope): void {
    if (target.type === 'Identifier') {
      const b = scope.lookup(target.name as string);
      if (!b) throw this.err(`« ${target.name as string} » n’est pas déclaré. Utilise let ou const.`, target);
      if (b.kind === 'const') throw this.err(`Impossible de réassigner « ${target.name as string} » : c’est une constante (const).`, target);
      b.value = value;
      return;
    }
    if (target.type === 'MemberExpression') {
      const obj = this.eval(target.object as Node, scope);
      const key = this.memberKey(target, scope);
      if (Array.isArray(obj)) {
        const idx = Number(key);
        if (!Number.isInteger(idx) || idx < 0) throw this.err('Index de tableau invalide.', target);
        if (idx > 10000) throw this.err('Index trop grand pour ce bac à sable.', target, 'limit');
        obj[idx] = value;
        return;
      }
      if (isPlainObject(obj)) {
        obj[key] = value;
        return;
      }
      throw this.err(`Impossible d’écrire la propriété « ${key} » sur ${formatValue(obj)}.`, target);
    }
    throw this.err('Cible d’affectation non prise en charge.', target, 'unsupported');
  }

  private memberKey(n: AnyNode, scope: Scope): string {
    const key = n.computed
      ? formatValue(this.eval(n.property as Node, scope))
      : ((n.property as AnyNode).name as string);
    if (FORBIDDEN_KEYS.has(key)) throw this.err(`Accès à « ${key} » interdit dans le bac à sable.`, n);
    return key;
  }

  eval(node: Node, scope: Scope): SandboxValue {
    this.tick(node);
    const n = node as AnyNode;
    switch (n.type) {
      case 'Literal':
        if (n.regex) throw this.err('Les expressions régulières ne sont pas prises en charge ici.', n, 'unsupported');
        return n.value as SandboxValue;
      case 'TemplateLiteral': {
        const quasis = n.quasis as AnyNode[];
        const exprs = n.expressions as Node[];
        let out = '';
        quasis.forEach((q, i) => {
          out += (q.value as { cooked: string }).cooked;
          const e = exprs[i];
          if (e) out += formatValue(this.eval(e, scope));
        });
        return out;
      }
      case 'Identifier': {
        const b = scope.lookup(n.name as string);
        if (!b) throw this.err(`« ${n.name as string} » n’est pas défini. Vérifie l’orthographe ou déclare-le avec let/const.`, n);
        return b.value;
      }
      case 'ArrayExpression':
        return (n.elements as (AnyNode | null)[]).flatMap((el) => {
          if (!el) return [undefined];
          if (el.type === 'SpreadElement') {
            const v = this.eval(el.argument as Node, scope);
            if (!Array.isArray(v)) throw this.err('Le spread (...) attend un tableau.', el);
            return v;
          }
          return [this.eval(el, scope)];
        });
      case 'ObjectExpression': {
        const out: SandboxObject = {};
        for (const p of n.properties as AnyNode[]) {
          if (p.type === 'SpreadElement') {
            const v = this.eval(p.argument as Node, scope);
            if (isPlainObject(v)) Object.assign(out, v);
            continue;
          }
          const keyNode = p.key as AnyNode;
          const key = p.computed
            ? formatValue(this.eval(keyNode, scope))
            : keyNode.type === 'Identifier'
              ? (keyNode.name as string)
              : String(keyNode.value);
          if (FORBIDDEN_KEYS.has(key)) throw this.err(`Clé « ${key} » interdite.`, p);
          out[key] = this.eval(p.value as Node, scope);
        }
        return out;
      }
      case 'FunctionExpression':
      case 'ArrowFunctionExpression':
        return this.makeFunction(n, scope);
      case 'UnaryExpression': {
        if (n.operator === 'typeof' && (n.argument as AnyNode).type === 'Identifier' && !scope.lookup((n.argument as AnyNode).name as string)) {
          return 'undefined';
        }
        const v = this.eval(n.argument as Node, scope);
        switch (n.operator) {
          case '!': return !this.truthy(v);
          case '-': return -Number(v);
          case '+': return Number(v);
          case 'typeof': return typeOf(v);
          default: throw this.err(`Opérateur ${n.operator as string} non pris en charge.`, n, 'unsupported');
        }
      }
      case 'UpdateExpression': {
        const arg = n.argument as AnyNode;
        const old = Number(this.eval(arg, scope));
        const next = n.operator === '++' ? old + 1 : old - 1;
        this.assign(arg, next, scope);
        return n.prefix ? next : old;
      }
      case 'BinaryExpression':
        return this.binary(n.operator as string, this.eval(n.left as Node, scope), this.eval(n.right as Node, scope), n);
      case 'LogicalExpression': {
        const left = this.eval(n.left as Node, scope);
        if (n.operator === '&&') return this.truthy(left) ? this.eval(n.right as Node, scope) : left;
        if (n.operator === '||') return this.truthy(left) ? left : this.eval(n.right as Node, scope);
        return left ?? this.eval(n.right as Node, scope);
      }
      case 'ConditionalExpression':
        return this.truthy(this.eval(n.test as Node, scope))
          ? this.eval(n.consequent as Node, scope)
          : this.eval(n.alternate as Node, scope);
      case 'AssignmentExpression': {
        const target = n.left as AnyNode;
        let value = this.eval(n.right as Node, scope);
        if (n.operator !== '=') {
          const current = this.eval(target, scope);
          value = this.binary((n.operator as string).slice(0, -1), current, value, n);
        }
        this.assign(target, value, scope);
        return value;
      }
      case 'MemberExpression': {
        const obj = this.eval(n.object as Node, scope);
        if (n.optional && (obj === null || obj === undefined)) return undefined;
        return this.getMember(obj, this.memberKey(n, scope), n);
      }
      case 'ChainExpression':
        return this.eval(n.expression as Node, scope);
      case 'CallExpression':
        return this.callExpression(n, scope);
      case 'SequenceExpression': {
        let last: SandboxValue;
        for (const e of n.expressions as Node[]) last = this.eval(e, scope);
        return last;
      }
      default:
        throw this.err(`Expression non prise en charge dans ce bac à sable : ${n.type}.`, n, 'unsupported');
    }
  }

  private binary(op: string, a: SandboxValue, b: SandboxValue, node: Node): SandboxValue {
    const isObj = (v: SandboxValue) => typeof v === 'object' && v !== null;
    switch (op) {
      case '+':
        if (typeof a === 'string' || typeof b === 'string' || isObj(a) || isObj(b)) return formatValue(a) + formatValue(b);
        return Number(a) + Number(b);
      case '-': return Number(a) - Number(b);
      case '*': return Number(a) * Number(b);
      case '/': return Number(a) / Number(b);
      case '%': return Number(a) % Number(b);
      case '**': return Number(a) ** Number(b);
      case '===': return a === b;
      case '!==': return a !== b;
      // eslint-disable-next-line eqeqeq
      case '==': return a == b;
      // eslint-disable-next-line eqeqeq
      case '!=': return a != b;
      case '<': return (a as number) < (b as number);
      case '>': return (a as number) > (b as number);
      case '<=': return (a as number) <= (b as number);
      case '>=': return (a as number) >= (b as number);
      case 'in': return isPlainObject(b) ? formatValue(a) in b : false;
      default:
        throw this.err(`Opérateur ${op} non pris en charge.`, node, 'unsupported');
    }
  }

  private getMember(obj: SandboxValue, key: string, node: Node): SandboxValue {
    if (obj === null || obj === undefined) {
      throw this.err(`Impossible de lire « ${key} » : la valeur est ${formatValue(obj)}.`, node);
    }
    if (Array.isArray(obj)) {
      if (key === 'length') return obj.length;
      const idx = Number(key);
      if (Number.isInteger(idx)) return obj[idx];
      const m = this.arrayMethod(obj, key, node);
      if (m) return m;
      return undefined;
    }
    if (typeof obj === 'string') {
      if (key === 'length') return obj.length;
      const idx = Number(key);
      if (Number.isInteger(idx)) return obj[idx];
      const m = this.stringMethod(obj, key);
      if (m) return m;
      return undefined;
    }
    if (typeof obj === 'number') {
      if (key === 'toFixed') return this.native('toFixed', (a) => obj.toFixed(Math.min(10, Math.max(0, Number(a[0] ?? 0)))));
      return undefined;
    }
    if (isPlainObject(obj)) {
      return Object.prototype.hasOwnProperty.call(obj, key) ? obj[key] : undefined;
    }
    return undefined;
  }

  private stringMethod(s: string, key: string): SandboxFunction | undefined {
    const str = (v: SandboxValue) => formatValue(v);
    const methods: Record<string, (a: SandboxValue[]) => SandboxValue> = {
      toUpperCase: () => s.toUpperCase(),
      toLowerCase: () => s.toLowerCase(),
      trim: () => s.trim(),
      includes: (a) => s.includes(str(a[0])),
      startsWith: (a) => s.startsWith(str(a[0])),
      endsWith: (a) => s.endsWith(str(a[0])),
      indexOf: (a) => s.indexOf(str(a[0])),
      slice: (a) => s.slice(Number(a[0] ?? 0), a[1] === undefined ? undefined : Number(a[1])),
      split: (a) => s.split(str(a[0])),
      replace: (a) => s.replace(str(a[0]), str(a[1])),
      padStart: (a) => s.padStart(Math.min(200, Number(a[0])), a[1] === undefined ? ' ' : str(a[1])),
      repeat: (a) => s.repeat(Math.min(200, Math.max(0, Number(a[0])))),
    };
    const fn = methods[key];
    return fn ? this.native(key, fn) : undefined;
  }

  private arrayMethod(arr: SandboxValue[], key: string, node: Node): SandboxFunction | undefined {
    const cb = (v: SandboxValue): SandboxFunction => {
      if (!(v instanceof SandboxFunction)) throw this.err(`.${key}() attend une fonction en paramètre.`, node);
      return v;
    };
    const methods: Record<string, (a: SandboxValue[]) => SandboxValue> = {
      push: (a) => {
        if (arr.length + a.length > 10000) throw this.err('Tableau trop grand pour ce bac à sable.', node, 'limit');
        arr.push(...a);
        return arr.length;
      },
      pop: () => arr.pop(),
      shift: () => arr.shift(),
      includes: (a) => arr.includes(a[0]),
      indexOf: (a) => arr.indexOf(a[0]),
      join: (a) => arr.map((v) => formatValue(v)).join(a[0] === undefined ? ',' : formatValue(a[0])),
      slice: (a) => arr.slice(Number(a[0] ?? 0), a[1] === undefined ? undefined : Number(a[1])),
      concat: (a) => arr.concat(...a.map((v) => (Array.isArray(v) ? v : [v]))),
      reverse: () => arr.reverse(),
      forEach: (a) => {
        const f = cb(a[0]);
        arr.forEach((v, i) => this.invoke(f, [v, i], node));
        return undefined;
      },
      map: (a) => {
        const f = cb(a[0]);
        return arr.map((v, i) => this.invoke(f, [v, i], node));
      },
      filter: (a) => {
        const f = cb(a[0]);
        return arr.filter((v, i) => this.truthy(this.invoke(f, [v, i], node)));
      },
      find: (a) => {
        const f = cb(a[0]);
        return arr.find((v, i) => this.truthy(this.invoke(f, [v, i], node)));
      },
      some: (a) => {
        const f = cb(a[0]);
        return arr.some((v, i) => this.truthy(this.invoke(f, [v, i], node)));
      },
      every: (a) => {
        const f = cb(a[0]);
        return arr.every((v, i) => this.truthy(this.invoke(f, [v, i], node)));
      },
      reduce: (a) => {
        const f = cb(a[0]);
        let i = 0;
        let acc: SandboxValue;
        if (a.length >= 2) acc = a[1];
        else {
          if (arr.length === 0) throw this.err('reduce() sur un tableau vide sans valeur initiale.', node);
          acc = arr[0];
          i = 1;
        }
        for (; i < arr.length; i++) acc = this.invoke(f, [acc, arr[i], i], node);
        return acc;
      },
      sort: (a) => {
        const f = a[0] instanceof SandboxFunction ? a[0] : null;
        return arr.sort((x, y) =>
          f ? Number(this.invoke(f, [x, y], node)) : formatValue(x).localeCompare(formatValue(y)),
        );
      },
    };
    const fn = methods[key];
    return fn ? this.native(key, fn) : undefined;
  }

  private callExpression(n: AnyNode, scope: Scope): SandboxValue {
    const callee = this.eval(n.callee as Node, scope);
    if (n.optional && (callee === null || callee === undefined)) return undefined;
    const args = (n.arguments as AnyNode[]).flatMap((a) => {
      if (a.type === 'SpreadElement') {
        const v = this.eval(a.argument as Node, scope);
        return Array.isArray(v) ? v : [];
      }
      return [this.eval(a, scope)];
    });
    if (!(callee instanceof SandboxFunction)) {
      const calleeNode = n.callee as AnyNode;
      const name = calleeNode.type === 'Identifier'
        ? (calleeNode.name as string)
        : calleeNode.type === 'MemberExpression' && !calleeNode.computed
          ? `.${((calleeNode.property as AnyNode).name as string)}`
          : 'cette expression';
      throw this.err(`${name} n’est pas une fonction (ou n’est pas disponible dans ce bac à sable).`, n);
    }
    return this.invoke(callee, args, n);
  }

  private callDepth = 0;

  invoke(fn: SandboxFunction, args: SandboxValue[], node: Node): SandboxValue {
    if (fn.native) return fn.native(args);
    if (this.callDepth > 200) throw this.err('Trop d’appels imbriqués (récursion infinie ?).', node, 'limit');
    const fnScope = new Scope(fn.closure);
    fn.params.forEach((p, i) => {
      const param = p as AnyNode;
      if (param.type === 'Identifier') fnScope.declare(param.name as string, args[i], 'param');
      else if (param.type === 'AssignmentPattern') {
        const left = param.left as AnyNode;
        const v = args[i] === undefined ? this.eval(param.right as Node, fnScope) : args[i];
        fnScope.declare(left.name as string, v, 'param');
      } else throw this.err('Paramètre non pris en charge.', param, 'unsupported');
    });
    this.callDepth++;
    try {
      if (fn.isExpressionBody) return this.eval(fn.body, fnScope);
      this.execBlockBody((fn.body as AnyNode).body as Node[], fnScope);
      return undefined;
    } catch (e) {
      if (e instanceof ReturnSignal) return e.value;
      throw e;
    } finally {
      this.callDepth--;
    }
  }
}

const syntaxMessage = (raw: string): string => {
  if (/Unexpected token/.test(raw)) return 'Symbole inattendu : vérifie les parenthèses, accolades, virgules et guillemets.';
  if (/Unterminated string/.test(raw)) return 'Chaîne non terminée : un guillemet fermant manque.';
  if (/Unterminated template/.test(raw)) return 'Template literal non terminé : un accent grave ` manque.';
  if (/Unexpected character/.test(raw)) return 'Caractère inattendu (guillemet typographique « » ou ’ au lieu de " ou \' ?).';
  if (/has already been declared|Identifier '.*' has already/.test(raw)) return 'Un nom est déclaré deux fois.';
  return `Erreur de syntaxe : ${raw}`;
};

export const parseProgram = (code: string): Node => {
  try {
    return parse(code, { ecmaVersion: 2022, sourceType: 'script', locations: true });
  } catch (e) {
    const err = e as { message: string; loc?: { line: number; column: number } };
    const raw = err.message.replace(/\s*\(\d+:\d+\)$/, '');
    throw new SandboxError(syntaxMessage(raw), 'syntax', err.loc?.line, err.loc ? err.loc.column + 1 : undefined);
  }
};

/** Exécute le code dans le bac à sable. Ne lève jamais : les erreurs sont renvoyées. */
export const runSandbox = (code: string, options: { maxSteps?: number } = {}): RunResult => {
  const interp = new Interpreter(options.maxSteps ?? 50_000);
  let ast: Node | undefined;
  let error: SandboxError | undefined;
  try {
    ast = parseProgram(code);
    interp.run(ast);
  } catch (e) {
    if (e instanceof SandboxError) error = e;
    else if (e instanceof ReturnSignal) error = new SandboxError('return n’est autorisé qu’à l’intérieur d’une fonction.', 'syntax');
    else if (e instanceof BreakSignal || e instanceof ContinueSignal) error = new SandboxError('break/continue hors d’une boucle.', 'syntax');
    else error = new SandboxError('Erreur inattendue dans le bac à sable.', 'runtime');
  }
  const globals: Record<string, SandboxValue> = {};
  for (const [k, v] of interp.global.entries()) {
    if (!['console', 'Math', 'JSON', 'Object', 'Array', 'Number', 'String', 'Boolean', 'isNaN', 'undefined', 'NaN', 'Infinity'].includes(k)) {
      globals[k] = v;
    }
  }
  const call: RunResult['call'] = (fnName, args) => {
    const fn = globals[fnName];
    if (!(fn instanceof SandboxFunction)) return { ok: false, error: `La fonction « ${fnName} » n’existe pas.` };
    try {
      interp.steps = 0;
      return { ok: true, value: interp.invoke(fn, args.map((a) => fromPlain(a)), ast as Node) };
    } catch (e) {
      return { ok: false, error: e instanceof SandboxError ? e.message : 'Erreur pendant l’appel.' };
    }
  };
  return { ok: !error, logs: interp.logs, error, globals, steps: interp.steps, call, ast };
};

/** Liste des types de nœuds présents (pour vérifier « utilise une boucle », « utilise un template literal »…). */
export const collectNodeTypes = (ast: Node | undefined): Set<string> => {
  const found = new Set<string>();
  const visit = (value: unknown): void => {
    if (!value || typeof value !== 'object') return;
    if (Array.isArray(value)) {
      value.forEach(visit);
      return;
    }
    const node = value as AnyNode;
    if (typeof node.type === 'string') found.add(node.type);
    for (const k of Object.keys(node)) {
      if (k !== 'loc') visit(node[k]);
    }
  };
  visit(ast);
  return found;
};
