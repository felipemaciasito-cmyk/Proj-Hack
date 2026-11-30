import { useEffect, useRef, type ReactNode } from 'react';
import { create } from 'zustand';
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { cn } from '@/lib/cn';
import { Button } from '@/components/ui/primitives';

/* ---------- États vides / erreur / chargement ---------- */

export const EmptyState = ({ icon, title, children, action }: { icon?: ReactNode; title: string; children?: ReactNode; action?: ReactNode }) => (
  <div className="panel flex flex-col items-center px-6 py-12 text-center">
    {icon ? <div className="mb-4 grid size-12 place-items-center rounded-xl border border-line/[0.08] bg-surface-2 text-ink-muted">{icon}</div> : null}
    <h3 className="text-base font-semibold">{title}</h3>
    {children ? <div className="mt-1.5 max-w-md text-sm leading-relaxed text-ink-muted">{children}</div> : null}
    {action ? <div className="mt-5">{action}</div> : null}
  </div>
);

export const ErrorState = ({ title = 'Une erreur est survenue', children, onRetry }: { title?: string; children?: ReactNode; onRetry?: () => void }) => (
  <div role="alert" className="panel flex flex-col items-center border-danger/25 px-6 py-12 text-center">
    <XCircle className="mb-3 size-8 text-danger" aria-hidden />
    <h3 className="text-base font-semibold">{title}</h3>
    {children ? <div className="mt-1.5 max-w-md text-sm text-ink-muted">{children}</div> : null}
    {onRetry ? (
      <Button className="mt-5" onClick={onRetry}>
        Réessayer
      </Button>
    ) : null}
  </div>
);

export const LoadingState = ({ label = 'Chargement…' }: { label?: string }) => (
  <div role="status" className="flex min-h-[40vh] flex-col items-center justify-center gap-3 text-ink-muted">
    <div className="h-px w-40 overflow-hidden bg-surface-3">
      <div className="h-full w-1/3 animate-[loading_1.1s_ease-in-out_infinite] bg-accent" />
    </div>
    <span className="font-mono text-micro uppercase">{label}</span>
    <style>{'@keyframes loading{0%{transform:translateX(-100%)}100%{transform:translateX(300%)}}'}</style>
  </div>
);

/* ---------- Retour en ligne ---------- */

type FeedbackTone = 'ok' | 'error' | 'warn' | 'info';
const ICONS = { ok: CheckCircle2, error: XCircle, warn: AlertTriangle, info: Info };
const TONE_CLASS: Record<FeedbackTone, string> = {
  ok: 'border-ok/30 bg-ok/[0.07] text-ok',
  error: 'border-danger/30 bg-danger/[0.07] text-danger',
  warn: 'border-warn/30 bg-warn/[0.07] text-warn',
  info: 'border-accent/25 bg-accent/[0.06] text-accent',
};

export const InlineFeedback = ({ tone, title, children, className }: { tone: FeedbackTone; title: string; children?: ReactNode; className?: string }) => {
  const Icon = ICONS[tone];
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} className={cn('flex gap-3 rounded-xl border p-3.5 text-sm animate-rise', TONE_CLASS[tone], className)}>
      <Icon className="mt-0.5 size-4 shrink-0" aria-hidden />
      <div className="min-w-0">
        <p className="font-medium">{title}</p>
        {children ? <div className="mt-1 leading-relaxed text-ink/85">{children}</div> : null}
      </div>
    </div>
  );
};

/* ---------- Toasts ---------- */

type Toast = { id: number; tone: FeedbackTone; text: string };
type ToastStore = { toasts: Toast[]; push: (tone: FeedbackTone, text: string) => void; dismiss: (id: number) => void };
let toastId = 0;

export const useToasts = create<ToastStore>((set) => ({
  toasts: [],
  push: (tone, text) => {
    const id = ++toastId;
    set((s) => ({ toasts: [...s.toasts.slice(-2), { id, tone, text }] }));
    setTimeout(() => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })), 3200);
  },
  dismiss: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}));

export const toast = (tone: FeedbackTone, text: string) => useToasts.getState().push(tone, text);

export const ToastViewport = () => {
  const { toasts, dismiss } = useToasts();
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-50 flex flex-col items-center gap-2 px-4 md:bottom-6">
      {toasts.map((t) => {
        const Icon = ICONS[t.tone];
        return (
          <div key={t.id} className={cn('pointer-events-auto flex items-center gap-2.5 rounded-xl border bg-surface-2/95 px-4 py-2.5 text-sm shadow-2xl backdrop-blur animate-rise', TONE_CLASS[t.tone])}>
            <Icon className="size-4" aria-hidden />
            <span className="text-ink">{t.text}</span>
            <button className="ml-1 grid size-6 place-items-center rounded text-ink-faint hover:text-ink" onClick={() => dismiss(t.id)} aria-label="Fermer">
              <X className="size-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
};

/* ---------- Dialogue de confirmation ---------- */

export const ConfirmDialog = ({
  open,
  title,
  children,
  confirmLabel = 'Confirmer',
  cancelLabel = 'Annuler',
  danger,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  children?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) => {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal?.();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        onCancel();
      }}
      className="m-auto w-[min(92vw,28rem)] rounded-2xl border border-line/[0.1] bg-surface-1 p-0 text-ink shadow-2xl backdrop:bg-bg/70 backdrop:backdrop-blur-sm"
    >
      {open ? (
        <div className="p-6">
          <h2 className="text-lg font-semibold">{title}</h2>
          {children ? <div className="mt-2 text-sm leading-relaxed text-ink-muted">{children}</div> : null}
          <div className="mt-6 flex justify-end gap-2">
            <Button variant="ghost" onClick={onCancel}>
              {cancelLabel}
            </Button>
            <Button variant={danger ? 'danger' : 'primary'} onClick={onConfirm} autoFocus>
              {confirmLabel}
            </Button>
          </div>
        </div>
      ) : null}
    </dialog>
  );
};
