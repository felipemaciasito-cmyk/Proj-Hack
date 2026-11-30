/**
 * Palette de commandes.
 * Adaptée du composant « Command Palette » (21st.dev, @sarmaasis / Caliper UI) :
 * rôles combobox/listbox, surbrillance glissante calculée par arithmétique, navigation clavier.
 * Modifications : intégration en dialogue modal, données réelles de l'application, tokens PROJ HACK,
 * icônes lucide, et cibles tactiles de 48 px pour l'iPad.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { Search } from 'lucide-react';
import { create } from 'zustand';
import { cn } from '@/lib/cn';
import { CURRICULUM } from '@/content/curriculum';
import { SCENARIOS } from '@/content/simulator/scenarios';
import { CYBER_SCENARIOS } from '@/content/cyber/scenarios';
import { NAV_ITEMS } from './navigation';

export const useCommandPalette = create<{ open: boolean; setOpen: (open: boolean) => void }>((set) => ({
  open: false,
  setOpen: (open) => set({ open }),
}));

type Command = { group: string; label: string; hint?: string; to: string };

const COMMANDS: Command[] = [
  ...NAV_ITEMS.map((n) => ({ group: 'Navigation', label: n.label, hint: n.description, to: n.to })),
  ...CURRICULUM.map((d) => ({ group: 'Academy', label: `Jour ${String(d.number).padStart(2, '0')} — ${d.title}`, to: `/academy/${d.id}` })),
  { group: 'Laboratory', label: 'JavaScript Playground', to: '/lab/js' },
  { group: 'Laboratory', label: 'JSON Inspector', to: '/lab/json' },
  { group: 'Laboratory', label: 'API Workbench', to: '/lab/api' },
  { group: 'Laboratory', label: 'Agent Builder & Trace Viewer', to: '/lab/agent' },
  ...CYBER_SCENARIOS.map((c) => ({ group: 'Cyber Range', label: `${c.code} — ${c.title}`, to: `/cyber/${c.id}` })),
  ...SCENARIOS.map((s) => ({ group: 'Simulateur', label: `Scénario ${s.letter} — ${s.title}`, to: `/simulator?scenario=${s.id}` })),
];

const ROW = 48;
const HEAD = 30;

const normalize = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

export const CommandPalette = () => {
  const { open, setOpen } = useCommandPalette();
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const navigate = useNavigate();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen(!useCommandPalette.getState().open);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [setOpen]);

  useEffect(() => {
    const d = dialogRef.current;
    if (!d) return;
    if (open && !d.open) {
      d.showModal?.();
      setQuery('');
      setActive(0);
      requestAnimationFrame(() => inputRef.current?.focus());
    }
    if (!open && d.open) d.close();
  }, [open]);

  const results = useMemo(() => {
    const q = normalize(query.trim());
    return COMMANDS.filter((c) => !q || normalize(`${c.label} ${c.group} ${c.hint ?? ''}`).includes(q));
  }, [query]);

  const layout = useMemo(() => {
    let y = 0;
    let last = '';
    return results.map((c) => {
      if (c.group !== last) {
        last = c.group;
        y += HEAD;
      }
      const top = y;
      y += ROW;
      return { ...c, top, header: top - HEAD };
    });
  }, [results]);

  const total = layout.length ? (layout[layout.length - 1]?.top ?? 0) + ROW : 0;
  const safe = Math.min(active, Math.max(0, results.length - 1));
  const current = layout[safe];

  useEffect(() => {
    const list = listRef.current;
    if (!list || !current) return;
    if (current.top < list.scrollTop) list.scrollTop = current.top - HEAD;
    else if (current.top + ROW > list.scrollTop + list.clientHeight) list.scrollTop = current.top + ROW - list.clientHeight + 8;
  }, [current]);

  const run = (to: string) => {
    setOpen(false);
    navigate(to);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!results.length) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((safe + 1) % results.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((safe - 1 + results.length) % results.length);
    } else if (e.key === 'Enter' && current) {
      e.preventDefault();
      run(current.to);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-label="Palette de commandes"
      onCancel={(e) => {
        e.preventDefault();
        setOpen(false);
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) setOpen(false);
      }}
      className="mx-auto mb-auto mt-[10vh] w-[min(94vw,36rem)] overflow-hidden rounded-2xl border border-line/[0.1] bg-surface-1/95 p-0 text-ink shadow-2xl backdrop-blur-xl backdrop:bg-bg/70 backdrop:backdrop-blur-sm"
    >
      <div className="flex items-center gap-3 border-b border-line/[0.08] px-4">
        <Search className="size-[18px] text-ink-faint" aria-hidden />
        <input
          ref={inputRef}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
          }}
          onKeyDown={onKeyDown}
          placeholder="Aller à une journée, un atelier, un scénario…"
          aria-label="Rechercher une destination"
          role="combobox"
          aria-expanded="true"
          aria-controls="cmd-list"
          aria-activedescendant={current ? `cmd-${safe}` : undefined}
          className="h-14 w-full bg-transparent text-base outline-none placeholder:text-ink-faint"
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
        />
        <button onClick={() => setOpen(false)} className="rounded-md border border-line/[0.12] px-1.5 py-0.5 font-mono text-[11px] text-ink-faint">
          esc
        </button>
      </div>
      <div ref={listRef} id="cmd-list" role="listbox" aria-label="Destinations" className="relative max-h-[min(60vh,420px)] overflow-y-auto overscroll-contain p-2">
        {results.length === 0 ? (
          <div className="px-4 py-12 text-center text-sm text-ink-muted">
            Aucun résultat pour <span className="font-medium text-ink">« {query} »</span>
          </div>
        ) : (
          <div className="relative" style={{ height: total }}>
            {current ? (
              <div
                aria-hidden
                className="absolute inset-x-0 rounded-lg bg-accent/[0.09] ring-1 ring-accent/20 transition-transform duration-200 ease-out"
                style={{ height: ROW - 4, transform: `translateY(${current.top + 2}px)` }}
              />
            ) : null}
            {layout.map((c, i) => (
              <div key={`${c.group}-${c.label}`}>
                {i === 0 || layout[i - 1]?.group !== c.group ? (
                  <div className="eyebrow absolute inset-x-3 flex items-end pb-1.5" style={{ top: c.header, height: HEAD }}>
                    {c.group}
                  </div>
                ) : null}
                <div
                  id={`cmd-${i}`}
                  role="option"
                  aria-selected={i === safe}
                  onMouseMove={() => setActive(i)}
                  onClick={() => run(c.to)}
                  className="absolute inset-x-0 flex cursor-pointer items-center gap-3 rounded-lg px-3 text-[0.9375rem]"
                  style={{ top: c.top, height: ROW }}
                >
                  <span className={cn('flex-1 truncate', i === safe ? 'text-ink' : 'text-ink/85')}>{c.label}</span>
                  {c.hint ? <span className="hidden truncate text-xs text-ink-faint sm:block">{c.hint}</span> : null}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      <div className="flex items-center justify-between border-t border-line/[0.08] bg-surface-2/50 px-4 py-2.5 font-mono text-[11px] text-ink-faint">
        <span>↑ ↓ naviguer · ↵ ouvrir</span>
        <span>⌘K / Ctrl K</span>
      </div>
    </dialog>
  );
};
