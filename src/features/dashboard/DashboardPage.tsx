import { Link } from 'react-router';
import { ArrowRight, CheckCircle2, Circle, CircleDot, Clock, PlayCircle, RotateCcw, Timer } from 'lucide-react';
import { useProgress } from '@/store/progress';
import { dayProgress, domainAssessment, nextStep, overallProgress, DAY_STATUS_LABEL } from '@/store/selectors';
import { CURRICULUM } from '@/content/curriculum';
import { DOMAINS, type DomainId } from '@/content/types';
import { SCENARIOS } from '@/content/simulator/scenarios';
import { HubView } from '@/scenes/hub/HubView';
import { ProgressRing } from '@/components/ui/ProgressRing';
import { Badge, ButtonLink, Meter, PageHeader, SectionTitle } from '@/components/ui/primitives';
import { cn } from '@/lib/cn';
import { formatDate } from '@/lib/time';
import { useShallowProgress } from '@/store/useShallowProgress';

const TARGET_LABEL: Record<string, string> = { guided: 'Exercice guidé', autonomous: 'Exercice autonome', quiz: 'Quiz' };

const StatusIcon = ({ status }: { status: string }) => {
  if (status === 'mastered' || status === 'masteredAssisted') return <CheckCircle2 className="size-4 text-ok" aria-hidden />;
  if (status === 'inProgress') return <CircleDot className="size-4 text-accent" aria-hidden />;
  return <Circle className="size-4 text-ink-faint" aria-hidden />;
};

export const DashboardPage = () => {
  const data = useShallowProgress();
  const setActiveDay = useProgress((s) => s.setActiveDay);
  const overall = overallProgress(data);
  const next = nextStep(data);
  const activeDay = CURRICULUM.find((d) => d.id === data.activeDayId) ?? CURRICULUM[0]!;
  const activeProgress = dayProgress(activeDay, data);
  const daysElapsed = Math.floor((Date.now() - new Date(data.createdAt).getTime()) / 86_400_000) + 1;
  const daysLeft = Math.max(0, 12 - daysElapsed + 1);
  const lastSim = data.simHistory[data.simHistory.length - 1];
  const domains = (Object.keys(DOMAINS) as DomainId[]).map((d) => domainAssessment(d, data));

  const recent = [
    ...Object.values(data.quizzes).map((q) => ({ at: q.updatedAt, label: `Quiz jour ${q.dayId.slice(1)}`, value: `${q.correct}/${q.total}`, ok: q.passed })),
    ...Object.values(data.exercises).filter((e) => e.status !== 'attempted').map((e) => ({ at: e.updatedAt, label: CURRICULUM.flatMap((d) => [d.guided, d.autonomous]).find((x) => x.id === e.exerciseId)?.title ?? e.exerciseId, value: e.status === 'solved' ? 'Réussi' : e.status === 'solvedWithHint' ? 'Avec indice' : 'Après correction', ok: true })),
    ...data.simHistory.map((r) => ({ at: r.endedAt, label: `Simulation ${SCENARIOS.find((s) => s.id === r.scenarioId)?.letter ?? ''}`, value: `${r.total}/100`, ok: r.total >= 60 })),
  ]
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, 5);

  const resumeTo = data.simActive && data.simActive.phase !== 'completed' ? '/simulator/session' : data.lastLocation?.path ?? (next ? `/academy/${next.day.id}` : '/academy');
  const resumeLabel = data.simActive && data.simActive.phase !== 'completed' ? 'Simulation en cours' : data.lastLocation?.label ?? (next ? `Jour ${String(next.day.number).padStart(2, '0')}` : 'Academy');

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={`Jour ${String(activeDay.number).padStart(2, '0')} / 12 · ${daysLeft > 0 ? `J-${daysLeft} sur le calendrier` : 'programme calendaire terminé'}`}
        title="Tour de contrôle"
        description="Ton poste d’orientation : où tu en es, quoi faire maintenant, et l’accès direct aux quatre espaces du laboratoire."
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <HubView />
        </div>

        <div className="flex flex-col gap-4 lg:col-span-4">
          <section className="panel p-5" aria-labelledby="resume-title">
            <SectionTitle>Reprendre</SectionTitle>
            <h2 id="resume-title" className="text-lg font-semibold leading-snug">{next ? next.day.title : 'Programme terminé'}</h2>
            <p className="mt-1 text-sm text-ink-muted">
              {next ? <>Prochaine étape : {TARGET_LABEL[next.target]} · jour {String(next.day.number).padStart(2, '0')}</> : 'Toutes les journées sont validées. Rejoue une simulation ou révise tes points faibles.'}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {next ? (
                <ButtonLink to={`/academy/${next.day.id}?tab=${next.target === 'quiz' ? 'quiz' : 'exercises'}`} variant="primary" onClick={() => setActiveDay(next.day.id)}>
                  Continuer <ArrowRight className="size-4" />
                </ButtonLink>
              ) : null}
              <ButtonLink to={resumeTo} variant="secondary">
                <RotateCcw className="size-4" /> {resumeLabel}
              </ButtonLink>
            </div>
          </section>

          <section className="panel relative overflow-hidden p-5" aria-labelledby="sim-title">
            <div className="pointer-events-none absolute -right-8 -top-8 size-32 rounded-full border border-accent/10" aria-hidden />
            <div className="pointer-events-none absolute -right-2 -top-2 size-20 rounded-full border border-accent/15" aria-hidden />
            <SectionTitle>Simulateur</SectionTitle>
            <h2 id="sim-title" className="text-lg font-semibold">Lancer une simulation</h2>
            <p className="mt-1 text-sm text-ink-muted">
              {lastSim ? <>Dernier score : <span className="tabular font-medium text-ink">{lastSim.total}/100</span> · {formatDate(lastSim.endedAt)}</> : 'Quatre scénarios, coéquipiers simulés, incidents et débriefing.'}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <ButtonLink to="/simulator" variant="secondary">
                <Timer className="size-4" /> Choisir un scénario
              </ButtonLink>
              <ButtonLink to="/simulator?mode=express" variant="ghost">
                <PlayCircle className="size-4" /> Express 15 min
              </ButtonLink>
            </div>
          </section>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <section className="panel p-5 lg:col-span-4" aria-labelledby="progress-title">
          <SectionTitle aside={<Link to="/progress" className="-my-3 inline-flex min-h-[44px] items-center px-1 text-xs text-ink-muted hover:text-ink">Détail →</Link>}>Progression mesurée</SectionTitle>
          <h2 id="progress-title" className="sr-only">Progression</h2>
          <div className="flex items-center gap-5">
            <ProgressRing value={overall.ratio} size={112} sublabel={`${overall.mastered}/12 j`} label="Progression totale" />
            <ul className="flex-1 space-y-2.5">
              {domains.map((d) => (
                <li key={d.domain}>
                  <div className="mb-1 flex justify-between text-xs">
                    <span className="text-ink-muted">{DOMAINS[d.domain].short}</span>
                    <span className="tabular text-ink-faint">{Math.round(d.ratio * 100)} %</span>
                  </div>
                  <Meter value={d.ratio} label={d.label} />
                </li>
              ))}
            </ul>
          </div>
          <p className="mt-4 text-xs leading-relaxed text-ink-faint">Calculé uniquement à partir des exercices et quiz réellement validés.</p>
        </section>

        <section className="panel p-5 lg:col-span-4" aria-labelledby="today-title">
          <SectionTitle aside={<span className="flex items-center gap-1 text-xs text-ink-faint"><Clock className="size-3" aria-hidden /> {activeDay.minutes[0]}–{activeDay.minutes[1]} min</span>}>
            Objectifs du jour {String(activeDay.number).padStart(2, '0')}
          </SectionTitle>
          <h2 id="today-title" className="font-semibold leading-snug">{activeDay.objective}</h2>
          <ul className="mt-3 space-y-1">
            {[
              { label: `Cours · ${activeProgress.sectionsRead}/${activeProgress.sectionsTotal} sections`, done: activeProgress.sectionsRead >= activeProgress.sectionsTotal, tab: 'course' },
              { label: activeDay.guided.title, done: Boolean(activeProgress.guided && activeProgress.guided !== 'attempted'), tab: 'exercises' },
              { label: activeDay.autonomous.title, done: Boolean(activeProgress.autonomous && activeProgress.autonomous !== 'attempted'), tab: 'exercises' },
              { label: 'Quiz de compréhension', done: Boolean(activeProgress.quiz?.passed), tab: 'quiz' },
            ].map((o) => (
              <li key={o.label}>
                <Link to={`/academy/${activeDay.id}?tab=${o.tab}`} className="-mx-2 flex min-h-[44px] items-center gap-3 rounded-lg px-2 text-sm hover:bg-surface-2">
                  {o.done ? <CheckCircle2 className="size-4 shrink-0 text-ok" aria-label="fait" /> : <Circle className="size-4 shrink-0 text-ink-faint" aria-label="à faire" />}
                  <span className={cn('truncate', o.done ? 'text-ink-muted' : 'text-ink')}>{o.label}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section className="panel p-5 lg:col-span-4" aria-labelledby="recent-title">
          <SectionTitle>Derniers résultats</SectionTitle>
          <h2 id="recent-title" className="sr-only">Derniers résultats</h2>
          {recent.length === 0 ? (
            <p className="text-sm leading-relaxed text-ink-muted">Rien pour l’instant. Tes exercices, quiz et simulations apparaîtront ici dès ta première réponse.</p>
          ) : (
            <ul className="divide-y divide-line/[0.06]">
              {recent.map((r) => (
                <li key={`${r.label}-${r.at}`} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <span className="min-w-0 truncate text-ink/90">{r.label}</span>
                  <Badge tone={r.ok ? 'ok' : 'warn'}>{r.value}</Badge>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section aria-labelledby="program-title" className="panel p-5">
        <SectionTitle aside={<Link to="/academy" className="-my-3 inline-flex min-h-[44px] items-center px-1 text-xs text-ink-muted hover:text-ink">Programme complet →</Link>}>Aperçu du programme</SectionTitle>
        <h2 id="program-title" className="sr-only">Aperçu du programme</h2>
        <ol className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
          {CURRICULUM.map((d) => {
            const p = dayProgress(d, data);
            const current = d.id === data.activeDayId;
            return (
              <li key={d.id}>
                <Link
                  to={`/academy/${d.id}`}
                  onClick={() => setActiveDay(d.id)}
                  className={cn('flex h-full min-h-[96px] flex-col justify-between rounded-xl border p-3 transition-colors', current ? 'border-accent/40 bg-accent/[0.05]' : 'border-line/[0.06] bg-surface-2/50 hover:border-line/[0.14]')}
                >
                  <div className="flex items-center justify-between">
                    <span className="tabular font-mono text-xs text-ink-faint">J{String(d.number).padStart(2, '0')}</span>
                    <StatusIcon status={p.status} />
                  </div>
                  <div>
                    <p className="line-clamp-2 text-[0.8125rem] font-medium leading-snug">{d.title}</p>
                    <p className="mt-1 text-[0.6875rem] text-ink-faint">{DAY_STATUS_LABEL[p.status]}</p>
                  </div>
                </Link>
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
};
