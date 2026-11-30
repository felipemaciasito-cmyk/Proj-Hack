import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Link, type LinkProps } from 'react-router';
import { cn } from '@/lib/cn';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';
type Size = 'sm' | 'md' | 'lg';

const VARIANTS: Record<Variant, string> = {
  primary: 'bg-accent text-accent-ink hover:bg-accent-strong active:bg-accent shadow-[0_0_0_1px_rgb(var(--accent)/0.4),0_8px_24px_-12px_rgb(var(--accent)/0.6)]',
  secondary: 'bg-surface-2 text-ink border border-line/[0.1] hover:bg-surface-3 hover:border-line/[0.16]',
  ghost: 'text-ink-muted hover:text-ink hover:bg-surface-2',
  danger: 'bg-danger/15 text-danger border border-danger/30 hover:bg-danger/25',
};
const SIZES: Record<Size, string> = {
  sm: 'h-9 px-3 text-sm gap-1.5 rounded-lg',
  md: 'h-11 px-4 text-[0.9375rem] gap-2 rounded-xl',
  lg: 'h-12 px-5 text-base gap-2 rounded-xl',
};

export const buttonClass = (variant: Variant = 'secondary', size: Size = 'md', className?: string) =>
  cn(
    'inline-flex select-none items-center justify-center font-medium transition-[background-color,border-color,color,transform] duration-150 ease-out active:scale-[0.98] disabled:pointer-events-none disabled:opacity-40',
    VARIANTS[variant],
    SIZES[size],
    className,
  );

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size };

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(({ variant, size, className, type = 'button', ...rest }, ref) => (
  <button ref={ref} type={type} className={buttonClass(variant, size, className)} {...rest} />
));
Button.displayName = 'Button';

export const ButtonLink = ({ variant, size, className, ...rest }: LinkProps & { variant?: Variant; size?: Size }) => (
  <Link className={buttonClass(variant, size, className)} {...rest} />
);

type Tone = 'neutral' | 'accent' | 'ok' | 'warn' | 'danger';
const TONES: Record<Tone, string> = {
  neutral: 'bg-surface-3 text-ink-muted border-line/[0.08]',
  accent: 'bg-accent/10 text-accent border-accent/25',
  ok: 'bg-ok/10 text-ok border-ok/25',
  warn: 'bg-warn/10 text-warn border-warn/25',
  danger: 'bg-danger/10 text-danger border-danger/25',
};

export const Badge = ({ tone = 'neutral', children, className }: { tone?: Tone; children: ReactNode; className?: string }) => (
  <span className={cn('inline-flex h-6 items-center gap-1 whitespace-nowrap rounded-md border px-2 text-xs font-medium', TONES[tone], className)}>{children}</span>
);

export const PageHeader = ({ eyebrow, title, description, actions }: { eyebrow?: string; title: string; description?: ReactNode; actions?: ReactNode }) => (
  <header className="flex flex-col gap-4 pb-6 sm:flex-row sm:items-end sm:justify-between">
    <div className="min-w-0 animate-rise">
      {eyebrow ? <p className="eyebrow mb-2">{eyebrow}</p> : null}
      <h1 className="text-balance text-[1.75rem] font-semibold leading-tight tracking-[-0.02em] text-ink sm:text-[2rem]">{title}</h1>
      {description ? <div className="mt-2 max-w-2xl text-pretty text-[0.9375rem] leading-relaxed text-ink-muted">{description}</div> : null}
    </div>
    {actions ? <div className="flex shrink-0 flex-wrap gap-2">{actions}</div> : null}
  </header>
);

export const SectionTitle = ({ children, aside }: { children: ReactNode; aside?: ReactNode }) => (
  <div className="mb-3 flex items-center justify-between gap-3">
    <h2 className="eyebrow">{children}</h2>
    {aside}
  </div>
);

export const Meter = ({ value, tone = 'accent', label }: { value: number; tone?: 'accent' | 'ok' | 'warn'; label?: string }) => {
  const pct = Math.round(Math.max(0, Math.min(1, value)) * 100);
  const color = tone === 'ok' ? 'bg-ok' : tone === 'warn' ? 'bg-warn' : 'bg-accent';
  return (
    <div role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label={label} className="h-1.5 w-full overflow-hidden rounded-full bg-surface-3">
      <div className={cn('h-full rounded-full transition-[width] duration-500 ease-out', color)} style={{ width: `${pct}%` }} />
    </div>
  );
};

export const Kbd = ({ children }: { children: ReactNode }) => (
  <kbd className="rounded border border-line/[0.12] bg-surface-2 px-1.5 py-0.5 font-mono text-[0.6875rem] text-ink-muted">{children}</kbd>
);

export const SimulatedTag = ({ children = 'Simulé' }: { children?: ReactNode }) => (
  <span className="inline-flex items-center gap-1 rounded border border-warn/30 bg-warn/[0.08] px-1.5 py-0.5 font-mono text-[0.625rem] uppercase tracking-wider text-warn">
    {children}
  </span>
);
