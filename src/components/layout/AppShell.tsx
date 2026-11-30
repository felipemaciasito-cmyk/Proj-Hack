import { useEffect, type ReactNode } from 'react';
import { NavLink, useLocation } from 'react-router';
import { Database, HardDrive, Search, Settings, Gauge, TriangleAlert } from 'lucide-react';
import { cn } from '@/lib/cn';
import { usePersistStatus } from '@/lib/persistence/storage';
import { useProgress } from '@/store/progress';
import { NAV_ITEMS } from './navigation';
import { CommandPalette, useCommandPalette } from './CommandPalette';
import { ToastViewport } from '@/components/feedback/feedback';

const Logo = ({ compact }: { compact?: boolean }) => (
  <NavLink to="/" className="flex items-center gap-2.5 rounded-lg" aria-label="PROJ HACK — Tour de contrôle">
    <svg viewBox="0 0 32 32" className="size-8 shrink-0" aria-hidden>
      <rect width="32" height="32" rx="8" fill="rgb(var(--surface-2))" stroke="rgb(var(--line) / 0.1)" />
      <path d="M10 23V9h7a5 5 0 0 1 0 10h-7" fill="none" stroke="rgb(var(--accent))" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="22.5" cy="23" r="1.6" fill="rgb(var(--accent))" />
    </svg>
    {!compact ? (
      <span className="leading-none">
        <span className="block text-[0.9375rem] font-semibold tracking-[0.12em]">PROJ HACK</span>
        <span className="mt-1 block font-mono text-[0.625rem] uppercase tracking-wider text-ink-faint">Training range · 12 j</span>
      </span>
    ) : null}
  </NavLink>
);

const StorageIndicator = ({ compact }: { compact?: boolean }) => {
  const { mode, error } = usePersistStatus();
  const label = mode === 'indexeddb' ? 'Sauvegarde locale' : mode === 'localstorage' ? 'Sauvegarde réduite' : 'Non sauvegardé';
  const Icon = mode === 'memory' ? TriangleAlert : mode === 'localstorage' ? HardDrive : Database;
  return (
    <div title={error ?? 'Progression enregistrée dans ce navigateur (IndexedDB). Aucun serveur.'} className={cn('flex items-center gap-2 text-xs', mode === 'memory' ? 'text-warn' : 'text-ink-faint')}>
      <Icon className="size-3.5" aria-hidden />
      {!compact ? <span>{label} · mode local</span> : <span className="sr-only">{label}</span>}
    </div>
  );
};

const SearchButton = ({ className }: { className?: string }) => {
  const setOpen = useCommandPalette((s) => s.setOpen);
  return (
    <button
      onClick={() => setOpen(true)}
      className={cn('flex h-10 items-center gap-2 rounded-xl border border-line/[0.08] bg-surface-1 px-3 text-sm text-ink-muted transition-colors hover:border-line/[0.16] hover:text-ink', className)}
      aria-label="Rechercher (⌘K)"
    >
      <Search className="size-4" aria-hidden />
      <span className="hidden lg:inline">Rechercher</span>
      <kbd className="ml-auto hidden font-mono text-[0.6875rem] text-ink-faint lg:inline">⌘K</kbd>
    </button>
  );
};

const isActive = (to: string, pathname: string) => (to === '/' ? pathname === '/' : pathname === to || pathname.startsWith(`${to}/`));

export const AppShell = ({ children }: { children: ReactNode }) => {
  const { pathname } = useLocation();
  const setLastLocation = useProgress((s) => s.setLastLocation);

  useEffect(() => {
    window.scrollTo({ top: 0 });
    const item = NAV_ITEMS.find((n) => isActive(n.to, pathname));
    if (pathname !== '/' && item) setLastLocation(pathname, item.label);
  }, [pathname, setLastLocation]);

  return (
    <div className="min-h-dvh bg-bg">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-surface-2 focus:px-4 focus:py-2">
        Aller au contenu
      </a>

      {/* Desktop / iPad paysage : rail latéral étroit et persistant */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[232px] flex-col border-r border-line/[0.06] bg-bg/80 px-4 pb-5 pt-[max(1.25rem,env(safe-area-inset-top))] backdrop-blur-xl lg:flex">
        <Logo />
        <SearchButton className="mt-6 w-full" />
        <nav aria-label="Navigation principale" className="mt-6 flex flex-1 flex-col gap-0.5">
          {NAV_ITEMS.map((item, i) => {
            const active = isActive(item.to, pathname);
            return (
              <div key={item.to}>
                {i === 5 ? <div className="my-3 border-t border-line/[0.06]" /> : null}
                <NavLink
                  to={item.to}
                  className={cn(
                    'group relative flex h-11 items-center gap-3 rounded-xl px-3 text-[0.9375rem] transition-colors',
                    active ? 'bg-surface-2 text-ink' : 'text-ink-muted hover:bg-surface-1 hover:text-ink',
                  )}
                  aria-current={active ? 'page' : undefined}
                >
                  {active ? <span className="absolute left-0 top-1/2 h-5 w-[2px] -translate-y-1/2 rounded-full bg-accent" aria-hidden /> : null}
                  <item.icon className={cn('size-[18px]', active ? 'text-accent' : 'text-ink-faint group-hover:text-ink-muted')} aria-hidden />
                  {item.label}
                </NavLink>
              </div>
            );
          })}
        </nav>
        <StorageIndicator />
      </aside>

      {/* iPad portrait / tablette : barre compacte en haut */}
      <header className="sticky top-0 z-30 border-b border-line/[0.06] bg-bg/85 pt-[env(safe-area-inset-top)] backdrop-blur-xl lg:hidden">
        <div className="flex h-14 items-center gap-3 px-4 sm:px-6">
          <Logo compact />
          <nav aria-label="Navigation principale" className="hidden flex-1 items-center gap-1 overflow-x-auto md:flex">
            {NAV_ITEMS.filter((n) => n.primary).map((item) => {
              const active = isActive(item.to, pathname);
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  aria-current={active ? 'page' : undefined}
                  className={cn('flex h-10 shrink-0 items-center gap-2 rounded-xl px-3 text-sm transition-colors', active ? 'bg-surface-2 text-ink' : 'text-ink-muted hover:text-ink')}
                >
                  <item.icon className={cn('size-4', active ? 'text-accent' : 'text-ink-faint')} aria-hidden />
                  {item.short}
                </NavLink>
              );
            })}
          </nav>
          <div className="ml-auto flex items-center gap-1.5">
            <StorageIndicator compact />
            <SearchButton />
            <NavLink to="/progress" aria-label="Progression" className={cn('grid size-10 place-items-center rounded-xl', isActive('/progress', pathname) ? 'bg-surface-2 text-accent' : 'text-ink-muted')}>
              <Gauge className="size-[18px]" />
            </NavLink>
            <NavLink to="/settings" aria-label="Paramètres" className={cn('grid size-10 place-items-center rounded-xl', isActive('/settings', pathname) ? 'bg-surface-2 text-accent' : 'text-ink-muted')}>
              <Settings className="size-[18px]" />
            </NavLink>
          </div>
        </div>
      </header>

      <main id="main" className="pb-[calc(5.5rem+env(safe-area-inset-bottom))] md:pb-12 lg:pl-[232px]">
        <div className="mx-auto w-full max-w-[1240px] px-4 pt-6 sm:px-6 lg:px-10 lg:pt-10">{children}</div>
      </main>

      {/* Mobile : navigation basse, accessible au pouce */}
      <nav aria-label="Navigation principale" className="fixed inset-x-0 bottom-0 z-30 border-t border-line/[0.06] bg-bg/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden">
        <div className="grid grid-cols-5">
          {NAV_ITEMS.filter((n) => n.primary).map((item) => {
            const active = isActive(item.to, pathname);
            return (
              <NavLink key={item.to} to={item.to} aria-current={active ? 'page' : undefined} className={cn('flex h-16 flex-col items-center justify-center gap-1 text-[0.6875rem]', active ? 'text-ink' : 'text-ink-faint')}>
                <item.icon className={cn('size-5', active && 'text-accent')} aria-hidden />
                {item.short}
              </NavLink>
            );
          })}
        </div>
      </nav>

      <CommandPalette />
      <ToastViewport />
    </div>
  );
};
