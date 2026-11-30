import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { ArrowRight, Box, ChevronLeft, ChevronRight, Layers } from 'lucide-react';
import { cn } from '@/lib/cn';
import { prefersReducedMotion, usePreferences } from '@/store/preferences';
import { Button } from '@/components/ui/primitives';
import { hasWebGL, ZONES, type ZoneId } from './zones';

// Three.js est chargé à la demande : l'Academy et les exercices n'en dépendent pas.
const HubScene = lazy(() => import('./HubScene').then((m) => ({ default: m.HubScene })));

/** Plan 2D de remplacement : mêmes zones, mêmes destinations. */
export const HubFallback = ({ selected, onSelect }: { selected: ZoneId | null; onSelect: (id: ZoneId) => void }) => {
  const pos: Record<ZoneId, { x: number; y: number }> = {
    academy: { x: 110, y: 70 },
    lab: { x: 290, y: 70 },
    cyber: { x: 290, y: 190 },
    simulator: { x: 110, y: 190 },
  };
  return (
    <div className="absolute inset-0 grid place-items-center bg-grid">
      <svg viewBox="0 0 400 260" className="h-full max-h-[340px] w-full max-w-[560px]" role="group" aria-label="Plan du laboratoire">
        <polygon points="200,100 222,113 222,147 200,160 178,147 178,113" fill="rgb(var(--surface-2))" stroke="rgb(var(--accent) / 0.4)" />
        {ZONES.map((z) => {
          const p = pos[z.id];
          const active = selected === z.id;
          return (
            <g key={z.id}>
              <line x1="200" y1="130" x2={p.x} y2={p.y} stroke={`rgb(var(--accent) / ${active ? 0.7 : 0.2})`} strokeDasharray="3 4" />
              <g role="button" tabIndex={0} aria-label={`${z.title} — ${z.caption}`} aria-pressed={active} onClick={() => onSelect(z.id)} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onSelect(z.id)} className="cursor-pointer outline-none">
                <rect x={p.x - 62} y={p.y - 24} width="124" height="48" rx="10" fill={active ? 'rgb(var(--accent) / 0.12)' : 'rgb(var(--surface-1))'} stroke={active ? 'rgb(var(--accent))' : 'rgb(var(--line) / 0.14)'} />
                <text x={p.x} y={p.y + 5} textAnchor="middle" fill="rgb(var(--ink))" fontSize="13" fontFamily="Inter Variable, sans-serif" fontWeight="500">
                  {z.title}
                </text>
              </g>
            </g>
          );
        })}
      </svg>
    </div>
  );
};

export const HubView = () => {
  const navigate = useNavigate();
  const { effects, motion } = usePreferences();
  const [selected, setSelected] = useState<ZoneId | null>(null);
  const [webgl] = useState(() => hasWebGL());
  const [failed, setFailed] = useState(false);
  const reduced = prefersReducedMotion(motion);
  const autoLow = typeof navigator !== 'undefined' && ((navigator.hardwareConcurrency ?? 8) <= 4 || Boolean((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData));
  const lowPower = effects === 'low' || (effects === 'auto' && autoLow);
  const use3d = webgl && !failed && effects !== 'off';
  const onFailure = useCallback(() => setFailed(true), []);

  const zone = ZONES.find((z) => z.id === selected);
  const index = selected ? ZONES.findIndex((z) => z.id === selected) : -1;
  const step = (dir: 1 | -1) => setSelected(ZONES[(index + dir + ZONES.length) % ZONES.length]!.id);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelected(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <section aria-label="Laboratoire — vue d’orientation" className="panel relative overflow-hidden">
      <div className="relative h-[clamp(300px,46vh,460px)]">
        {use3d ? (
          <Suspense fallback={<HubFallback selected={selected} onSelect={setSelected} />}>
            <HubScene selected={selected} onSelect={setSelected} reducedMotion={reduced} lowPower={lowPower} onFailure={onFailure} />
          </Suspense>
        ) : (
          <HubFallback selected={selected} onSelect={setSelected} />
        )}
        <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between p-4">
          <div className="flex items-center gap-2 rounded-lg border border-line/[0.08] bg-bg/60 px-2.5 py-1.5 font-mono text-[0.625rem] uppercase tracking-wider text-ink-faint backdrop-blur">
            {use3d ? <Box className="size-3" aria-hidden /> : <Layers className="size-3" aria-hidden />}
            {use3d ? (lowPower ? '3D · mode léger' : '3D interactive') : failed ? '3D indisponible · plan 2D' : webgl ? 'Plan 2D (3D désactivée)' : 'WebGL indisponible · plan 2D'}
          </div>
          {use3d ? <p className="hidden rounded-lg bg-bg/50 px-2.5 py-1.5 text-xs text-ink-faint backdrop-blur sm:block">Glisse pour pivoter · touche une zone</p> : null}
        </div>
      </div>

      {/* Contrôles 2D alternatifs : aucune dépendance au geste 3D ni au survol */}
      <div className="flex flex-col gap-2 border-t border-line/[0.06] bg-surface-1/80 p-3 sm:p-4 xl:flex-row xl:items-center xl:gap-3">
        <div className="flex min-w-0 items-center gap-1.5">
          <Button variant="ghost" size="sm" className="hidden size-11 px-0 sm:inline-flex" onClick={() => step(-1)} aria-label="Zone précédente">
            <ChevronLeft className="size-4" />
          </Button>
          <div className="flex min-w-0 flex-1 gap-1 overflow-x-auto" role="group" aria-label="Choisir une zone">
            {ZONES.map((z) => (
              <button
                key={z.id}
                onClick={() => setSelected(z.id)}
                aria-pressed={selected === z.id}
                className={cn('h-11 shrink-0 rounded-lg px-2.5 text-sm transition-colors sm:px-3', selected === z.id ? 'bg-surface-3 text-ink' : 'text-ink-muted hover:text-ink')}
              >
                {z.title.split(' ')[0]}
              </button>
            ))}
          </div>
          <Button variant="ghost" size="sm" className="hidden size-11 px-0 sm:inline-flex" onClick={() => step(1)} aria-label="Zone suivante">
            <ChevronRight className="size-4" />
          </Button>
        </div>
        <div className="flex min-h-[44px] flex-1 items-center justify-between gap-3 px-1 xl:pl-3" aria-live="polite">
          <p className="text-sm text-ink-muted">{zone ? <><span className="font-medium text-ink">{zone.title}</span> — {zone.caption}</> : 'Sélectionne une zone pour voir sa destination.'}</p>
          {zone ? (
            <Button variant="primary" size="md" onClick={() => navigate(zone.route)}>
              Entrer <ArrowRight className="size-4" />
            </Button>
          ) : null}
        </div>
      </div>
    </section>
  );
};
