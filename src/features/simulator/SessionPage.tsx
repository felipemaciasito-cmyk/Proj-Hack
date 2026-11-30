import { useEffect, useRef, useState } from 'react';
import { Navigate, useNavigate } from 'react-router';
import { AlertOctagon, Check, Flag, Lightbulb, Lock, Pause, Play, Siren, Timer, Users, Zap } from 'lucide-react';
import { getScenario } from '@/content/simulator/scenarios';
import { ROLES, TEAMMATES } from '@/content/simulator/shared';
import { decisionsForPhase, isDecided, isPlayable, phaseFlow, remainingSimSeconds, type ActiveDecision } from '@/engine/simulator/engine';
import { PHASE_BUDGET, PHASE_LABELS, type SimPhase, type SimSession } from '@/engine/simulator/types';
import { useProgress } from '@/store/progress';
import { Badge, Button, ButtonLink, SectionTitle, SimulatedTag } from '@/components/ui/primitives';
import { ConfirmDialog, EmptyState, InlineFeedback } from '@/components/feedback/feedback';
import { cn } from '@/lib/cn';
import { formatClock } from '@/lib/time';
import { MODE_LABEL } from './SimulatorPage';

/** Horloge de jeu : envoie des TICK tant que la page est visible ; l'intervalle est toujours nettoyé. */
const useGameClock = (running: boolean) => {
  const dispatch = useProgress((s) => s.dispatchSim);
  useEffect(() => {
    if (!running) return;
    let last = performance.now();
    const id = window.setInterval(() => {
      const now = performance.now();
      const delta = (now - last) / 1000;
      last = now;
      if (document.visibilityState === 'visible') dispatch({ type: 'TICK', realSeconds: Math.min(delta, 5) });
    }, 1000);
    const onVis = () => {
      last = performance.now();
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [running, dispatch]);
};

const CountdownTimer = ({ session }: { session: SimSession }) => {
  const remaining = remainingSimSeconds(session);
  const ratio = remaining / session.simTotalSeconds;
  const realLeft = (remaining / session.simTotalSeconds) * session.realMinutes * 60;
  return (
    <div className={cn('panel-inset flex items-center gap-4 px-4 py-3', ratio < 0.15 && 'border-danger/40')} role="timer" aria-label={`Temps simulé restant ${formatClock(remaining)}`}>
      <Timer className={cn('size-5', ratio < 0.15 ? 'text-danger' : 'text-accent')} aria-hidden />
      <div>
        <div className={cn('tabular font-mono text-2xl font-medium leading-none', ratio < 0.15 && 'text-danger')}>{formatClock(remaining)}</div>
        <div className="mt-1 text-[0.6875rem] text-ink-faint">temps simulé · ≈ {formatClock(realLeft)} réel</div>
      </div>
      <div className="ml-auto hidden h-10 w-1.5 overflow-hidden rounded-full bg-surface-3 sm:block" aria-hidden>
        <div className={cn('w-full rounded-full transition-[height] duration-1000', ratio < 0.15 ? 'bg-danger' : 'bg-accent')} style={{ height: `${ratio * 100}%`, marginTop: `${(1 - ratio) * 100}%` }} />
      </div>
    </div>
  );
};

const SimulatorTimeline = ({ session }: { session: SimSession }) => {
  const flow = phaseFlow(session.mode).filter(isPlayable);
  const currentIndex = flow.indexOf(session.phase);
  const budget = PHASE_BUDGET[session.mode === 'express' ? 'express' : 'full'];
  return (
    <ol className="flex gap-1" aria-label="Phases de la session">
      {flow.map((p, i) => {
        const done = currentIndex > i || !isPlayable(session.phase);
        const current = p === session.phase;
        return (
          <li key={p} className="min-w-0 flex-1" style={{ flexGrow: budget[p] ?? 5 }}>
            <div className={cn('h-1.5 rounded-full', done ? 'bg-accent/60' : current ? 'bg-accent' : 'bg-surface-3')} />
            <p className={cn('mt-1.5 truncate text-[0.6875rem]', current ? 'text-ink' : 'text-ink-faint')} aria-current={current ? 'step' : undefined}>
              {PHASE_LABELS[p]}
            </p>
          </li>
        );
      })}
    </ol>
  );
};

const DecisionPanel = ({ active, session }: { active: ActiveDecision; session: SimSession }) => {
  const dispatch = useProgress((s) => s.dispatchSim);
  const { decision, event } = active;
  const [picked, setPicked] = useState<string[]>([]);
  const [hint, setHint] = useState(false);
  const decided = isDecided(session, active);
  const record = session.records.find((r) => r.decisionId === decision.id && r.eventId === event?.id);
  const training = session.mode === 'training';
  const max = decision.kind === 'multi' ? decision.maxPicks ?? 1 : 1;

  const toggle = (id: string) => {
    if (decided) return;
    if (decision.kind === 'single') setPicked([id]);
    else setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : p.length < max ? [...p, id] : p));
  };

  const chosen = decision.options.filter((o) => record?.optionIds.includes(o.id));
  const cost = decision.options.filter((o) => picked.includes(o.id)).reduce((a, o) => a + o.timeCost, 0) * (session.mode === 'express' ? 0.5 : 1);

  return (
    <article className={cn('panel overflow-hidden', event?.kind === 'incident' && 'border-danger/30', event?.kind === 'dynamic' && 'border-warn/30')} aria-labelledby={`d-${decision.id}-${event?.id ?? ''}`}>
      {event ? (
        <div className={cn('flex items-start gap-3 border-b p-4', event.kind === 'incident' ? 'border-danger/20 bg-danger/[0.06]' : 'border-warn/20 bg-warn/[0.05]')}>
          {event.kind === 'incident' ? <Siren className="mt-0.5 size-5 shrink-0 text-danger" aria-hidden /> : <Zap className="mt-0.5 size-5 shrink-0 text-warn" aria-hidden />}
          <div>
            <p className={cn('text-sm font-semibold', event.kind === 'incident' ? 'text-danger' : 'text-warn')}>{event.kind === 'incident' ? 'Incident adversarial' : 'Événement'} — {event.title}</p>
            <p className="mt-1 text-sm leading-relaxed text-ink/90">{event.description}</p>
          </div>
        </div>
      ) : null}
      <div className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 id={`d-${decision.id}-${event?.id ?? ''}`} className="font-semibold">{decision.title}</h3>
            <p className="mt-1 text-sm text-ink-muted">{decision.prompt}{decision.kind === 'multi' ? ` (jusqu’à ${max})` : ''}</p>
            {decision.context ? <p className="mt-1 text-xs text-ink-faint">{decision.context}</p> : null}
          </div>
          {decided ? <Badge tone="neutral"><Lock className="size-3" /> Enregistrée</Badge> : null}
        </div>
        <div role={decision.kind === 'single' ? 'radiogroup' : 'group'} aria-label={decision.title} className="mt-4 grid gap-2">
          {decision.options.map((o) => {
            const sel = decided ? record?.optionIds.includes(o.id) : picked.includes(o.id);
            const reveal = decided && training;
            return (
              <button
                key={o.id}
                role={decision.kind === 'single' ? 'radio' : 'checkbox'}
                aria-checked={Boolean(sel)}
                disabled={decided}
                onClick={() => toggle(o.id)}
                className={cn(
                  'flex min-h-[52px] items-start gap-3 rounded-xl border px-4 py-3 text-left text-[0.9375rem] transition-colors disabled:cursor-default',
                  sel ? 'border-accent/60 bg-accent/[0.08]' : 'border-line/[0.08] bg-surface-2/50',
                  !decided && !sel && 'hover:border-line/[0.16]',
                  reveal && sel && o.quality === 'risky' && 'border-danger/50 bg-danger/[0.06]',
                  reveal && sel && o.quality === 'best' && 'border-ok/50 bg-ok/[0.06]',
                  decided && !sel && 'opacity-50',
                )}
              >
                <span className={cn('mt-0.5 grid size-5 shrink-0 place-items-center border', decision.kind === 'single' ? 'rounded-full' : 'rounded', sel ? 'border-accent bg-accent text-accent-ink' : 'border-line/[0.25]')}>
                  {sel ? <Check className="size-3" /> : null}
                </span>
                <span className="flex-1">
                  {o.label}
                  {o.detail ? <span className="block text-xs text-ink-muted">{o.detail}</span> : null}
                </span>
                <span className="tabular shrink-0 font-mono text-xs text-ink-faint">{o.timeCost ? `${o.timeCost * (session.mode === 'express' ? 0.5 : 1)} min` : '—'}</span>
              </button>
            );
          })}
        </div>

        {!decided ? (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <Button variant="primary" disabled={picked.length === 0} onClick={() => dispatch({ type: 'DECIDE', decisionId: decision.id, eventId: event?.id, optionIds: picked, hintUsed: hint })}>
              Confirmer {cost ? `(−${cost} min)` : ''}
            </Button>
            {training ? (
              <Button variant="ghost" onClick={() => { if (!hint) dispatch({ type: 'USE_HINT' }); setHint(true); }}>
                <Lightbulb className="size-4" /> Indice
              </Button>
            ) : <span className="text-xs text-ink-faint">Décision irréversible · indices désactivés</span>}
          </div>
        ) : null}
        {hint && !decided ? <InlineFeedback tone="info" title="Indice" className="mt-3">{decision.hint}</InlineFeedback> : null}
        {decided && training ? (
          <div className="mt-4 space-y-2">
            {chosen.map((o) => (
              <InlineFeedback key={o.id} tone={o.quality === 'best' ? 'ok' : o.quality === 'ok' ? 'warn' : 'error'} title={o.quality === 'best' ? 'Bon choix' : o.quality === 'ok' ? 'Choix acceptable' : 'Choix risqué'}>
                {o.feedback}
              </InlineFeedback>
            ))}
            {chosen.map((o) => o.reaction).filter(Boolean).map((r) => (
              <p key={r!.text} className="text-sm text-ink-muted"><span className="font-medium text-ink">{TEAMMATES.find((t) => t.role === r!.role)?.name}</span> : « {r!.text} »</p>
            ))}
          </div>
        ) : null}
        {decided && !training ? <p className="mt-3 text-sm text-ink-muted">Décision enregistrée. Les explications seront données au débriefing.</p> : null}
      </div>
    </article>
  );
};

const Briefing = ({ session }: { session: SimSession }) => {
  const dispatch = useProgress((s) => s.dispatchSim);
  const scenario = getScenario(session.scenarioId)!;
  const role = ROLES[session.role];
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
      <section className="panel space-y-5 p-6">
        <div>
          <p className="eyebrow mb-2">Brief du jury · Scénario {scenario.letter}</p>
          <h2 className="text-2xl font-semibold tracking-tight">{scenario.title}</h2>
          <p className="mt-3 text-[0.9375rem] leading-relaxed text-ink/90">{scenario.brief}</p>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {[
            { title: 'Objectifs', items: scenario.objectives },
            { title: 'Contraintes', items: scenario.constraints },
            { title: 'Critères du jury', items: scenario.juryCriteria },
          ].map((b) => (
            <div key={b.title}>
              <SectionTitle>{b.title}</SectionTitle>
              <ul className="space-y-1.5 text-sm">{b.items.map((i) => <li key={i} className="flex gap-2"><span className="mt-2 size-1 shrink-0 rounded-full bg-accent" aria-hidden />{i}</li>)}</ul>
            </div>
          ))}
        </div>
        <InlineFeedback tone="info" title={`Mode ${MODE_LABEL[session.mode]} · ${session.mode === 'express' ? '15 min simulées' : `60 min simulées en ${session.realMinutes} min réelles`}`}>
          Le chronomètre démarre au clic. {session.mode === 'training' ? 'Tu peux mettre en pause.' : 'Pas de pause ; le chrono s’arrête seulement si tu quittes l’application.'} Chaque décision consomme aussi du temps simulé. Graine : <span className="font-mono">{session.seed}</span>.
        </InlineFeedback>
        <Button variant="primary" size="lg" onClick={() => dispatch({ type: 'BEGIN' })}><Play className="size-4" /> Démarrer le chronomètre</Button>
      </section>
      <aside className="space-y-4">
        <section className="panel p-5">
          <SectionTitle>Ton rôle</SectionTitle>
          <p className="font-semibold">{role.label}</p>
          <ul className="mt-2 space-y-1 text-sm text-ink-muted">{role.responsibilities.map((r) => <li key={r}>· {r}</li>)}</ul>
        </section>
        <TeamPanel session={session} />
      </aside>
    </div>
  );
};

const TeamPanel = ({ session }: { session: SimSession }) => (
  <section className="panel p-5">
    <SectionTitle aside={<SimulatedTag>Simulés</SimulatedTag>}>Équipe</SectionTitle>
    <ul className="space-y-3">
      {TEAMMATES.filter((t) => t.role !== session.role).map((t) => (
        <li key={t.role} className="text-sm">
          <p className="flex items-center gap-2 font-medium"><Users className="size-3.5 text-ink-faint" aria-hidden />{t.name} · <span className="font-normal text-ink-muted">{ROLES[t.role].label}</span></p>
          <p className="mt-0.5 text-xs leading-relaxed text-ink-muted">+ {t.strengths} · − {t.limits}</p>
        </li>
      ))}
    </ul>
    <p className="mt-4 text-xs leading-relaxed text-ink-faint">Profils fictifs générés par le simulateur. Aucun humain réel ne participe.</p>
  </section>
);

export const SessionPage = () => {
  const session = useProgress((s) => s.simActive);
  const dispatch = useProgress((s) => s.dispatchSim);
  const navigate = useNavigate();
  const [confirmFinish, setConfirmFinish] = useState(false);
  const topRef = useRef<HTMLDivElement>(null);
  const running = Boolean(session && isPlayable(session.phase) && !session.paused);
  useGameClock(running);

  const phase = session?.phase;
  useEffect(() => {
    topRef.current?.scrollIntoView({ block: 'start' });
  }, [phase]);

  if (!session) {
    return <EmptyState icon={<Timer className="size-5" />} title="Aucune simulation en cours" action={<ButtonLink to="/simulator" variant="primary">Configurer une simulation</ButtonLink>}>Choisis un scénario, un mode et un rôle pour commencer.</EmptyState>;
  }
  if (session.phase === 'completed') return <Navigate to={`/simulator/debrief/${session.id}`} replace />;

  const scenario = getScenario(session.scenarioId);
  if (!scenario) return <EmptyState title="Scénario introuvable">Cette session fait référence à un scénario inconnu.</EmptyState>;

  const actives = isPlayable(session.phase) ? decisionsForPhase(session, scenario, session.phase) : [];
  const pending = actives.filter((a) => !isDecided(session, a)).length;
  const lines = scenario.teammateLines[session.phase as SimPhase] ?? {};

  return (
    <div className="space-y-5" ref={topRef}>
      <header className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p className="eyebrow mb-1.5">Scénario {scenario.letter} · {MODE_LABEL[session.mode]} · {ROLES[session.role].label}</p>
          <h1 className="text-2xl font-semibold tracking-tight">{scenario.title}</h1>
        </div>
        <div className="flex items-center gap-2">
          <CountdownTimer session={session} />
          {session.mode === 'training' && isPlayable(session.phase) ? (
            <Button size="lg" onClick={() => dispatch({ type: session.paused ? 'RESUME' : 'PAUSE' })} aria-label={session.paused ? 'Reprendre' : 'Pause'} className="w-12 px-0">
              {session.paused ? <Play className="size-5" /> : <Pause className="size-5" />}
            </Button>
          ) : null}
        </div>
      </header>

      <SimulatorTimeline session={session} />

      {session.phase === 'intro' ? <Briefing session={session} /> : null}

      {session.paused ? (
        <InlineFeedback tone="warn" title="Pause (mode entraînement)">Le chronomètre est arrêté. Reprends quand tu veux.</InlineFeedback>
      ) : null}

      {isPlayable(session.phase) ? (
        <div className={cn('grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_320px]', session.paused && 'pointer-events-none opacity-40')}>
          <div className="space-y-4">
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="text-lg font-semibold">{PHASE_LABELS[session.phase]}</h2>
              <span className="text-xs text-ink-faint">Budget indicatif : {PHASE_BUDGET[session.mode === 'express' ? 'express' : 'full'][session.phase] ?? '—'} min simulées</span>
            </div>
            {session.phase === 'briefing' ? (
              <div className="panel p-5 text-sm leading-relaxed text-ink/90">
                <p>{scenario.brief}</p>
                <p className="mt-2 text-ink-muted">Objectifs : {scenario.objectives.join(' · ')}</p>
              </div>
            ) : null}
            {Object.entries(lines).map(([role, text]) => (
              <div key={role} className="flex gap-3 rounded-xl border border-line/[0.06] bg-surface-2/40 p-3.5 text-sm">
                <Users className="mt-0.5 size-4 shrink-0 text-ink-faint" aria-hidden />
                <p className="text-ink/90">{text} <SimulatedTag>coéquipier simulé</SimulatedTag></p>
              </div>
            ))}
            {actives.map((a) => <DecisionPanel key={`${a.event?.id ?? ''}${a.decision.id}`} active={a} session={session} />)}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line/[0.06] pt-4">
              <span className="text-sm text-ink-muted">{pending > 0 ? `${pending} décision(s) en attente` : 'Toutes les décisions de la phase sont prises.'}</span>
              <Button variant="primary" size="lg" disabled={pending > 0} onClick={() => dispatch({ type: 'ADVANCE' })}>
                {session.phase === 'demo' ? <><Flag className="size-4" /> Terminer la démo</> : <>Phase suivante</>}
              </Button>
            </div>
          </div>
          <aside className="space-y-4">
            <section className="panel p-5">
              <SectionTitle>Journal de session</SectionTitle>
              <ol className="max-h-72 space-y-2 overflow-y-auto text-xs" aria-live="polite">
                {[...session.log].reverse().map((l, i) => (
                  <li key={i} className="flex gap-2">
                    <span className="tabular shrink-0 font-mono text-ink-faint">T+{String(l.simMinute).padStart(2, '0')}</span>
                    <span className={cn(l.tone === 'warn' ? 'text-warn' : l.tone === 'danger' ? 'text-danger' : 'text-ink-muted')}>{l.text}</span>
                  </li>
                ))}
              </ol>
            </section>
            <TeamPanel session={session} />
          </aside>
        </div>
      ) : null}

      {session.phase === 'debrief' ? (
        <section className="panel space-y-4 p-6">
          {session.timedOut ? (
            <InlineFeedback tone="error" title="Temps écoulé">Les décisions restantes ont été enregistrées sans choix. C’est aussi une leçon : garder une marge.</InlineFeedback>
          ) : (
            <InlineFeedback tone="ok" title="Démo présentée">La session est terminée. Le débriefing détaille ton score et tes décisions.</InlineFeedback>
          )}
          <Button variant="primary" size="lg" onClick={() => setConfirmFinish(true)}><AlertOctagon className="size-4" /> Voir le débriefing</Button>
        </section>
      ) : null}

      <ConfirmDialog
        open={confirmFinish}
        title="Clore la session ?"
        confirmLabel="Voir le débriefing"
        onCancel={() => setConfirmFinish(false)}
        onConfirm={() => {
          setConfirmFinish(false);
          dispatch({ type: 'FINISH' });
          navigate(`/simulator/debrief/${session.id}`);
        }}
      >
        Le score sera calculé et enregistré dans ton historique.
      </ConfirmDialog>
    </div>
  );
};
