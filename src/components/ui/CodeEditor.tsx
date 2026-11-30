/**
 * Éditeur pédagogique léger (alternative à Monaco, trop lourd et peu adapté au tactile) :
 * un textarea natif — donc clavier virtuel, sélection et copier/coller iPad natifs —
 * superposé à une couche colorée. Barre de symboles pour les caractères difficiles d'accès sur iPad.
 */
import { useRef, type KeyboardEvent } from 'react';
import { cn } from '@/lib/cn';

type Lang = 'js' | 'json' | 'text';

const JS_KEYWORDS = /^(const|let|var|function|return|if|else|for|of|in|while|do|break|continue|true|false|null|undefined|new|typeof|async|await)$/;

const escapeHtml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const TOKEN = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|("(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?|`(?:\\.|[^`\\])*`?)|(\b\d+(?:\.\d+)?\b)|([A-Za-z_$][\w$]*)|([{}()[\];,.:=<>+\-*/!&|?%]+)/g;

export const highlight = (code: string, lang: Lang): string => {
  if (lang === 'text') return escapeHtml(code);
  let out = '';
  let last = 0;
  for (const m of code.matchAll(TOKEN)) {
    const index = m.index ?? 0;
    out += escapeHtml(code.slice(last, index));
    const [text, comment, str, num, word, punct] = m;
    let cls = '';
    if (comment) cls = 'text-ink-faint italic';
    else if (str) {
      const isKey = lang === 'json' && /^\s*:/.test(code.slice(index + text.length));
      cls = isKey ? 'text-accent-strong' : 'text-[#b5d99c]';
    } else if (num) cls = 'text-[#e0b45c]';
    else if (word) cls = JS_KEYWORDS.test(word) ? 'text-[#c4a7f0]' : lang === 'js' && /^\s*\(/.test(code.slice(index + text.length)) ? 'text-accent' : 'text-ink';
    else if (punct) cls = 'text-ink-muted';
    out += cls ? `<span class="${cls}">${escapeHtml(text)}</span>` : escapeHtml(text);
    last = index + text.length;
  }
  out += escapeHtml(code.slice(last));
  return `${out}\n`;
};

const SYMBOLS: Record<Lang, string[]> = {
  js: ['{', '}', '(', ')', '[', ']', ';', '"', '`', '${}', '=>', '===', '<', '>', '!', '&&', '||'],
  json: ['{', '}', '[', ']', '"', ':', ',', 'true', 'false', 'null'],
  text: [],
};

type Props = {
  value: string;
  onChange: (value: string) => void;
  lang?: Lang;
  label: string;
  minRows?: number;
  readOnly?: boolean;
  errorLine?: number;
  className?: string;
};

export const CodeEditor = ({ value, onChange, lang = 'js', label, minRows = 10, readOnly, errorLine, className }: Props) => {
  const ref = useRef<HTMLTextAreaElement>(null);
  const preRef = useRef<HTMLPreElement>(null);
  const lines = value.split('\n').length;
  const rows = Math.max(minRows, lines + 1);

  const insert = (text: string) => {
    const ta = ref.current;
    if (!ta) return;
    const start = ta.selectionStart;
    const end = ta.selectionEnd;
    const caretOffset = text === '${}' ? 2 : text.length;
    const next = value.slice(0, start) + text + value.slice(end);
    onChange(next);
    requestAnimationFrame(() => {
      ta.focus();
      ta.setSelectionRange(start + caretOffset, start + caretOffset);
    });
  };

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      insert('  ');
    }
  };

  return (
    <div className={cn('overflow-hidden rounded-xl border border-line/[0.08] bg-[#0f1216]', className)}>
      <div className="relative flex font-mono text-[0.8125rem] leading-[1.6]">
        <div aria-hidden className="select-none border-r border-line/[0.06] py-3 pl-3 pr-2.5 text-right text-ink-faint/70">
          {Array.from({ length: rows }, (_, i) => (
            <div key={i} className={cn('tabular', errorLine === i + 1 && 'text-danger')}>
              {i + 1}
            </div>
          ))}
        </div>
        <div className="relative min-w-0 flex-1">
          <pre
            ref={preRef}
            aria-hidden
            className="pointer-events-none absolute inset-0 m-0 overflow-hidden whitespace-pre-wrap break-words p-3 font-mono"
            dangerouslySetInnerHTML={{ __html: highlight(value, lang) }}
          />
          <textarea
            ref={ref}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={onKeyDown}
            onScroll={(e) => {
              if (preRef.current) preRef.current.scrollTop = e.currentTarget.scrollTop;
            }}
            rows={rows}
            readOnly={readOnly}
            aria-label={label}
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            autoComplete="off"
            className="relative block w-full resize-none whitespace-pre-wrap break-words bg-transparent p-3 font-mono text-transparent caret-accent outline-none selection:bg-accent/30"
            style={{ WebkitTextFillColor: 'transparent' }}
          />
        </div>
      </div>
      {!readOnly && SYMBOLS[lang].length ? (
        <div className="flex gap-1 overflow-x-auto border-t border-line/[0.06] bg-surface-1 p-1.5" role="toolbar" aria-label="Insérer un symbole">
          {SYMBOLS[lang].map((s) => (
            <button
              key={s}
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => insert(s)}
              className="h-10 min-w-[40px] shrink-0 rounded-md bg-surface-2 px-2 font-mono text-sm text-ink-muted active:bg-surface-3"
            >
              {s}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
};
