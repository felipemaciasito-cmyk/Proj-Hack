import { cn } from '@/lib/cn';

type Props = { value: number; size?: number; stroke?: number; label?: string; sublabel?: string; tone?: 'accent' | 'ok'; className?: string };

/** Anneau de progression SVG accessible (valeur entre 0 et 1). */
export const ProgressRing = ({ value, size = 120, stroke = 6, label, sublabel, tone = 'accent', className }: Props) => {
  const clamped = Math.max(0, Math.min(1, value));
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = Math.round(clamped * 100);
  const color = tone === 'ok' ? 'rgb(var(--ok))' : 'rgb(var(--accent))';
  return (
    <div className={cn('relative inline-grid place-items-center', className)} style={{ width: size, height: size }} role="img" aria-label={`${label ?? 'Progression'} : ${pct} %`}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgb(var(--line) / 0.07)" strokeWidth={stroke} />
        {/* graduations fines tous les 10 % */}
        {Array.from({ length: 10 }, (_, i) => {
          const a = (i / 10) * Math.PI * 2;
          const r1 = r + stroke / 2 + 3;
          const r2 = r1 + 3;
          return (
            <line key={i} x1={size / 2 + Math.cos(a) * r1} y1={size / 2 + Math.sin(a) * r1} x2={size / 2 + Math.cos(a) * r2} y2={size / 2 + Math.sin(a) * r2} stroke="rgb(var(--line) / 0.12)" strokeWidth={1} />
          );
        })}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - clamped)}
          style={{ transition: 'stroke-dashoffset 700ms cubic-bezier(0.22,1,0.36,1)' }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">
        <div>
          <div className="tabular text-[1.625rem] font-semibold leading-none tracking-tight">{pct}<span className="text-base text-ink-muted">%</span></div>
          {sublabel ? <div className="mt-1 font-mono text-[0.625rem] uppercase tracking-wider text-ink-faint">{sublabel}</div> : null}
        </div>
      </div>
    </div>
  );
};
