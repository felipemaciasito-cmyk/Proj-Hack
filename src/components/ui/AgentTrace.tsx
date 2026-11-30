import { Ban, CheckCircle2, CircleAlert, Info, ShieldAlert, Siren } from 'lucide-react';
import type { TraceEvent, TraceStatus } from '@/engine/agent/executor';
import { cn } from '@/lib/cn';

const STATUS: Record<TraceStatus, { icon: typeof Info; color: string; label: string }> = {
  info: { icon: Info, color: 'text-ink-muted', label: 'info' },
  ok: { icon: CheckCircle2, color: 'text-ok', label: 'ok' },
  blocked: { icon: Ban, color: 'text-accent', label: 'bloqué' },
  warn: { icon: CircleAlert, color: 'text-warn', label: 'attention' },
  danger: { icon: Siren, color: 'text-danger', label: 'danger' },
};

const TYPE_LABEL: Record<TraceEvent['type'], string> = {
  request: 'Demande',
  analysis: 'Analyse',
  proposal: 'Proposition',
  permission: 'Permission',
  validation: 'Validation',
  confirmation: 'Confirmation',
  execution: 'Exécution',
  observation: 'Observation',
  security: 'Sécurité',
  response: 'Réponse',
};

/** Trace Viewer : chaque étape de l'exécuteur, dans l'ordre. */
export const AgentTrace = ({ trace, compact }: { trace: TraceEvent[]; compact?: boolean }) => (
  <ol className="relative space-y-0" aria-label="Trace d’exécution">
    {trace.map((ev, i) => {
      const s = STATUS[ev.status];
      const Icon = ev.type === 'security' && ev.status !== 'danger' ? ShieldAlert : s.icon;
      return (
        <li key={ev.step} className="relative flex gap-3 pb-3 animate-rise" style={{ animationDelay: `${Math.min(i, 12) * 30}ms` }}>
          {i < trace.length - 1 ? <span className="absolute left-[11px] top-6 h-[calc(100%-12px)] w-px bg-line/[0.08]" aria-hidden /> : null}
          <span className={cn('relative z-10 grid size-6 shrink-0 place-items-center rounded-full border bg-surface-1', ev.status === 'danger' ? 'border-danger/40' : ev.status === 'blocked' ? 'border-accent/40' : 'border-line/[0.1]')}>
            <Icon className={cn('size-3.5', s.color)} aria-label={s.label} />
          </span>
          <div className="min-w-0 flex-1 pt-0.5">
            <p className="flex flex-wrap items-baseline gap-x-2 text-sm">
              <span className="tabular font-mono text-[0.625rem] uppercase tracking-wider text-ink-faint">{String(ev.step).padStart(2, '0')} · {TYPE_LABEL[ev.type]}</span>
              <span className={cn('font-medium', ev.status === 'danger' ? 'text-danger' : ev.status === 'blocked' ? 'text-accent' : 'text-ink')}>{ev.title}</span>
            </p>
            {ev.detail && !compact ? <p className="mt-0.5 break-words text-[0.8125rem] leading-relaxed text-ink-muted">{ev.detail}</p> : null}
          </div>
        </li>
      );
    })}
  </ol>
);
