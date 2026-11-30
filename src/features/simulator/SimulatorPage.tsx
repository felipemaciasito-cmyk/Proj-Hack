import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { ArrowRight, Dices, History, Play, RotateCcw, Users } from 'lucide-react';
import { SCENARIOS } from '@/content/simulator/scenarios';
import { ROLES } from '@/content/simulator/shared';
import { createSession } from '@/engine/simulator/engine';
import type { RoleId, SimMode } from '@/engine/simulator/types';
import { useProgress } from '@/store/progress';
import { useShallowProgress } from '@/store/useShallowProgress';
import { Badge, Button, PageHeader, SectionTitle, SimulatedTag } from '@/components/ui/primitives';
import { ConfirmDialog, InlineFeedback } from '@/components/feedback/feedback';
import { cn } from '@/lib/cn';
import { newSeed } from '@/lib/rng';
import { formatDate } from '@/lib/time';

const MODES: { id: SimMode; label: string; points: string[] }[] = [
  { id: 'training', label: 'Entraînement', points: ['Pause autorisée', 'Indices disponibles', 'Explication après chaque décision', 'Score non classant'] },
  { id: 'competition', label: 'Compétition', points: ['Chronomètre sans pause', 'Indices désactivés', 'Décisions irréversibles', 'Explications au débriefing'] },
  { id: 'express', label: 'Express · 15 min', points: ['Un brief, un incident', 'Une décision de défense', 'Un pitch', 'Score classant'] },
];

export const MODE_LABEL: Record<SimMode, string> = { training: 'Entraînement', competition: 'Compétition', express: 'Express' };

const Choice = ({ selected, onClick, children, className }: { selected: boolean; onClick: () => void; children: React.ReactNode; className?: string }) => (
  <button role="radio" aria-checked={selected} onClick={onClick} className={cn('rounded-xl border text-left transition-colors', selected ? 'border-accent/60 bg-accent/[0.07]' : 'border-line/[0.08] bg-surface-2/50 hover:border-line/[0.16]', className)}>
    {children}
  </button>
);

export const SimulatorPage = () => {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const data = useShallowProgress();
  const { startSimulation, abandonSimulation } = useProgress.getState();
  const initialMode = (['training', 'competition', 'express'] as const).find((m) => m === params.get('mode')) ?? 'training';
  const [scenarioId, setScenarioId] = useState(SCENARIOS.find((s) => s.id === params.get('scenario'))?.id ?? SCENARIOS[0]!.id);
  const [mode, setMode] = useState<SimMode>(initialMode);
  const [role, setRole] = useState<RoleId>('security');
  const [minutes, setMinutes] = useState(30);
  const [seedInput, setSeedInput] = useState('');
  const [confirmAbandon, setConfirmAbandon] = useState(false);

  const active = data.simActive && data.simActive.phase !== 'completed' ? data.simActive : undefined;
  const activeScenario = active ? SCENARIOS.find((s) => s.id === active.scenarioId) : undefined;

  const start = () => {
    const parsed = Number.parseInt(seedInput, 10);
    const seed = Number.isFinite(parsed) && parsed > 0 ? parsed >>> 0 : newSeed();
    startSimulation(createSession({ scenarioId, mode, role, realMinutes: minutes, seed }));
    navigate('/simulator/session');
  };

  const history = [...data.simHistory].reverse().slice(0, 8);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Hackathon Simulator"
        title="Simulateur de hackathon"
        description="Temps limité, brief incomplet, équipe, incidents, arbitrages et présentation finale. Une expérience solo : tes coéquipiers sont des profils simulés, jamais de vrais humains."
        actions={<SimulatedTag>Coéquipiers et événements simulés</SimulatedTag>}
      />

      {active && activeScenario ? (
        <div className="panel flex flex-col gap-3 border-accent/30 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="eyebrow mb-1">Session en cours · reprise possible</p>
            <p className="font-semibold">Scénario {activeScenario.letter} — {activeScenario.title}</p>
            <p className="text-sm text-ink-muted">{MODE_LABEL[active.mode]} · rôle {ROLES[active.role].label} · démarrée le {formatDate(active.startedAt)}</p>
          </div>
          <div className="flex gap-2">
            <Button variant="ghost" onClick={() => setConfirmAbandon(true)}>Abandonner</Button>
            <Button variant="primary" onClick={() => navigate('/simulator/session')}><Play className="size-4" /> Reprendre</Button>
          </div>
        </div>
      ) : null}

      <section aria-labelledby="sc-title">
        <SectionTitle>1 · Scénario</SectionTitle>
        <h2 id="sc-title" className="sr-only">Choisir un scénario</h2>
        <div role="radiogroup" aria-labelledby="sc-title" className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {SCENARIOS.map((s) => {
            const best = data.simHistory.filter((r) => r.scenarioId === s.id && r.ranked).reduce((m, r) => Math.max(m, r.total), -1);
            return (
              <Choice key={s.id} selected={scenarioId === s.id} onClick={() => setScenarioId(s.id)} className="flex flex-col gap-2 p-5">
                <div className="flex items-center justify-between">
                  <span className="grid size-9 place-items-center rounded-lg border border-line/[0.1] bg-surface-1 font-mono text-sm text-accent">{s.letter}</span>
                  {best >= 0 ? <Badge tone="accent">Meilleur : {best}/100</Badge> : null}
                </div>
                <span className="text-base font-semibold">{s.title}</span>
                <span className="text-sm leading-relaxed text-ink-muted">{s.tagline}</span>
                <span className="mt-1 flex flex-wrap gap-1">{s.skills.slice(0, 4).map((k) => <Badge key={k}>{k}</Badge>)}</span>
              </Choice>
            );
          })}
        </div>
      </section>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section aria-labelledby="mode-title">
          <SectionTitle>2 · Mode</SectionTitle>
          <h2 id="mode-title" className="sr-only">Mode</h2>
          <div role="radiogroup" aria-labelledby="mode-title" className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            {MODES.map((m) => (
              <Choice key={m.id} selected={mode === m.id} onClick={() => setMode(m.id)} className="p-4">
                <span className="block font-medium">{m.label}</span>
                <ul className="mt-2 space-y-1 text-xs text-ink-muted">{m.points.map((p) => <li key={p}>· {p}</li>)}</ul>
              </Choice>
            ))}
          </div>
          {mode !== 'express' ? (
            <div className="mt-4">
              <p className="mb-2 text-sm text-ink-muted">Durée réelle pour 60 minutes simulées</p>
              <div role="radiogroup" aria-label="Durée réelle" className="flex gap-2">
                {[30, 45, 60].map((m) => (
                  <Choice key={m} selected={minutes === m} onClick={() => setMinutes(m)} className="h-11 flex-1 text-center text-sm">
                    <span className="tabular">{m} min</span>
                  </Choice>
                ))}
              </div>
            </div>
          ) : null}
        </section>

        <section aria-labelledby="role-title">
          <SectionTitle>3 · Ton rôle</SectionTitle>
          <h2 id="role-title" className="sr-only">Rôle</h2>
          <div role="radiogroup" aria-labelledby="role-title" className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {(Object.keys(ROLES) as RoleId[]).map((r) => (
              <Choice key={r} selected={role === r} onClick={() => setRole(r)} className="p-4">
                <span className="block font-medium">{ROLES[r].label}</span>
                <span className="mt-1 block text-xs leading-relaxed text-ink-muted">{ROLES[r].focus}</span>
              </Choice>
            ))}
          </div>
          <p className="mt-3 flex items-center gap-2 text-xs text-ink-faint"><Users className="size-3.5" aria-hidden /> Les trois autres rôles sont tenus par des coéquipiers simulés.</p>
        </section>
      </div>

      <section className="panel flex flex-col gap-4 p-5 md:flex-row md:items-end md:justify-between">
        <label className="block text-sm">
          <span className="mb-1.5 flex items-center gap-2 text-ink-muted"><Dices className="size-4" aria-hidden /> Graine (facultatif, pour rejouer une session identique)</span>
          <input value={seedInput} onChange={(e) => setSeedInput(e.target.value.replace(/\D/g, ''))} inputMode="numeric" placeholder="Aléatoire" className="h-11 w-full rounded-lg border border-line/[0.1] bg-surface-2 px-3 font-mono outline-none focus:border-accent/50 md:w-56" />
        </label>
        {active ? <InlineFeedback tone="warn" title="Une session est en cours" className="md:max-w-sm">Lancer une nouvelle simulation remplacera la session en cours.</InlineFeedback> : null}
        <Button variant="primary" size="lg" onClick={start}>
          <Play className="size-4" /> Lancer la simulation
        </Button>
      </section>

      <section aria-labelledby="hist-title">
        <SectionTitle>Historique</SectionTitle>
        <h2 id="hist-title" className="sr-only">Historique des simulations</h2>
        {history.length === 0 ? (
          <p className="panel p-5 text-sm text-ink-muted"><History className="mr-2 inline size-4" aria-hidden />Aucune simulation terminée pour l’instant.</p>
        ) : (
          <ul className="panel divide-y divide-line/[0.06]">
            {history.map((r) => {
              const s = SCENARIOS.find((x) => x.id === r.scenarioId);
              return (
                <li key={r.sessionId}>
                  <Link to={`/simulator/debrief/${r.sessionId}`} className="flex min-h-[56px] items-center gap-3 px-5 py-3 text-sm hover:bg-surface-2/50">
                    <span className="grid size-8 shrink-0 place-items-center rounded-lg border border-line/[0.1] font-mono text-xs text-accent">{s?.letter}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{s?.title}</span>
                      <span className="block text-xs text-ink-faint">{MODE_LABEL[r.mode]} · {ROLES[r.role].label} · {formatDate(r.endedAt)}</span>
                    </span>
                    <Badge tone={r.total >= 70 ? 'ok' : r.total >= 45 ? 'warn' : 'danger'}>{r.total}/100</Badge>
                    <ArrowRight className="size-4 text-ink-faint" aria-hidden />
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <ConfirmDialog
        open={confirmAbandon}
        title="Abandonner la session ?"
        danger
        confirmLabel="Abandonner"
        onCancel={() => setConfirmAbandon(false)}
        onConfirm={() => {
          abandonSimulation();
          setConfirmAbandon(false);
        }}
      >
        La session en cours sera supprimée sans score. <RotateCcw className="inline size-3.5" aria-hidden /> Tu pourras en relancer une à tout moment.
      </ConfirmDialog>
    </div>
  );
};
