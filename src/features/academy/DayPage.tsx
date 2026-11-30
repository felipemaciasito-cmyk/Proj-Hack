import { Fragment, useEffect, type ReactNode } from 'react';
import { Link, useParams, useSearchParams } from 'react-router';
import { AlertTriangle, ArrowLeft, ArrowRight, BookOpen, Check, CheckCircle2, Clock, Info, Timer } from 'lucide-react';
import { CURRICULUM, getDay, QUIZ_PASS_RATIO } from '@/content/curriculum';
import { DOMAINS, type Block } from '@/content/types';
import { getScenario } from '@/content/simulator/scenarios';
import { useProgress } from '@/store/progress';
import { dayProgress, DAY_STATUS_LABEL } from '@/store/selectors';
import { useShallowProgress } from '@/store/useShallowProgress';
import { Badge, Button, ButtonLink, Meter, PageHeader, SectionTitle } from '@/components/ui/primitives';
import { EmptyState } from '@/components/feedback/feedback';
import { cn } from '@/lib/cn';
import { ExercisePanel } from './ExercisePanel';
import { QuizRunner } from './QuizRunner';

/** Rendu de texte avec `code` en ligne — sans HTML injecté. */
export const RichText = ({ text }: { text: string }) => (
  <>
    {text.split(/(`[^`]+`)/g).map((part, i) =>
      part.startsWith('`') && part.endsWith('`') && part.length > 2 ? (
        <code key={i} className="inline-code">{part.slice(1, -1)}</code>
      ) : (
        <Fragment key={i}>{part}</Fragment>
      ),
    )}
  </>
);

const BlockView = ({ block }: { block: Block }) => {
  switch (block.kind) {
    case 'p':
      return <p><RichText text={block.text} /></p>;
    case 'list':
      return (
        <ul className="space-y-1.5">
          {block.items.map((item) => (
            <li key={item} className="flex gap-2.5 leading-relaxed text-ink/90">
              <span className="mt-[0.6rem] size-1 shrink-0 rounded-full bg-accent" aria-hidden />
              <span><RichText text={item} /></span>
            </li>
          ))}
        </ul>
      );
    case 'code':
      return (
        <figure>
          <pre className="overflow-x-auto rounded-xl border border-line/[0.06] bg-[#0f1216] p-4 font-mono text-[0.8125rem] leading-relaxed text-ink/90">{block.code}</pre>
          {block.caption ? <figcaption className="mt-2 text-sm text-ink-muted">{block.caption}</figcaption> : null}
        </figure>
      );
    case 'note':
      return (
        <div className={cn('flex gap-3 rounded-xl border p-3.5 text-sm leading-relaxed', block.tone === 'warn' ? 'border-warn/25 bg-warn/[0.05]' : 'border-accent/20 bg-accent/[0.04]')}>
          {block.tone === 'warn' ? <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warn" aria-hidden /> : <Info className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden />}
          <p className="text-ink/90"><RichText text={block.text} /></p>
        </div>
      );
  }
};

const TABS = [
  { id: 'course', label: 'Cours' },
  { id: 'exercises', label: 'Exercices' },
  { id: 'quiz', label: 'Quiz' },
  { id: 'memo', label: 'Fiche mémo' },
] as const;

type TabId = (typeof TABS)[number]['id'];

const Panel = ({ title, children, className }: { title: string; children: ReactNode; className?: string }) => (
  <section className={cn('panel p-5 sm:p-6', className)}>
    <SectionTitle>{title}</SectionTitle>
    {children}
  </section>
);

export const DayPage = () => {
  const { dayId = '' } = useParams();
  const [params, setParams] = useSearchParams();
  const day = getDay(dayId);
  const data = useShallowProgress();
  const { setActiveDay, markSectionRead, recordQuiz } = useProgress.getState();

  useEffect(() => {
    if (day) setActiveDay(day.id);
  }, [day, setActiveDay]);

  if (!day) {
    return (
      <EmptyState icon={<BookOpen className="size-5" />} title="Journée introuvable" action={<ButtonLink to="/academy" variant="primary">Voir le programme</ButtonLink>}>
        Cette journée n’existe pas dans le programme de 12 jours.
      </EmptyState>
    );
  }

  const tab = (TABS.some((t) => t.id === params.get('tab')) ? params.get('tab') : 'course') as TabId;
  const progress = dayProgress(day, data);
  const read = data.lessonsRead[day.id] ?? [];
  const index = CURRICULUM.findIndex((d) => d.id === day.id);
  const prev = CURRICULUM[index - 1];
  const next = CURRICULUM[index + 1];
  const scenario = day.transfer.scenarioId ? getScenario(day.transfer.scenarioId) : undefined;
  const quiz = data.quizzes[day.id];

  return (
    <div className="space-y-6">
      <Link to="/academy" className="inline-flex min-h-[44px] items-center gap-1.5 text-sm text-ink-muted hover:text-ink">
        <ArrowLeft className="size-4" /> Programme
      </Link>
      <PageHeader
        eyebrow={`Jour ${String(day.number).padStart(2, '0')} / 12 · ${day.domains.map((d) => DOMAINS[d].short).join(' · ')}`}
        title={day.title}
        description={<><span className="font-medium text-ink">Objectif :</span> {day.objective}</>}
        actions={<Badge tone={progress.status === 'mastered' ? 'ok' : progress.status === 'masteredAssisted' ? 'accent' : progress.status === 'inProgress' ? 'warn' : 'neutral'}>{DAY_STATUS_LABEL[progress.status]}</Badge>}
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="panel-inset flex items-center gap-3 p-3.5 text-sm">
          <Clock className="size-4 text-ink-faint" aria-hidden />
          <span className="text-ink-muted">Durée indicative</span>
          <span className="tabular ml-auto font-medium">{day.minutes[0]}–{day.minutes[1]} min</span>
        </div>
        <div className="panel-inset p-3.5 text-sm sm:col-span-2">
          <div className="mb-2 flex justify-between">
            <span className="text-ink-muted">Critères essentiels validés</span>
            <span className="tabular font-medium">{progress.done}/3</span>
          </div>
          <Meter value={progress.ratio} tone={progress.done === 3 ? 'ok' : 'accent'} label="Critères essentiels" />
        </div>
      </div>

      <div role="tablist" aria-label="Contenu de la journée" className="sticky top-[calc(3.5rem+env(safe-area-inset-top))] z-20 -mx-4 flex gap-1 overflow-x-auto border-b border-line/[0.06] bg-bg/90 px-4 backdrop-blur-xl sm:-mx-6 sm:px-6 lg:top-0 lg:mx-0 lg:px-0">
        {TABS.map((t) => {
          const done = t.id === 'quiz' ? quiz?.passed : t.id === 'course' ? read.length >= day.sections.length : t.id === 'exercises' ? progress.guided && progress.autonomous && progress.guided !== 'attempted' && progress.autonomous !== 'attempted' : false;
          return (
            <button
              key={t.id}
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setParams({ tab: t.id }, { replace: true })}
              className={cn('relative flex h-12 shrink-0 items-center gap-1.5 px-3 text-[0.9375rem] transition-colors', tab === t.id ? 'text-ink' : 'text-ink-muted hover:text-ink')}
            >
              {t.label}
              {done ? <CheckCircle2 className="size-3.5 text-ok" aria-label="terminé" /> : null}
              {tab === t.id ? <span className="absolute inset-x-2 bottom-0 h-0.5 rounded-full bg-accent" aria-hidden /> : null}
            </button>
          );
        })}
      </div>

      <div role="tabpanel" className="animate-fade">
        {tab === 'course' ? (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
            <div className="space-y-4">
              {day.prerequisites.length ? (
                <p className="text-sm text-ink-muted"><span className="text-ink-faint">Prérequis :</span> {day.prerequisites.join(' ')}</p>
              ) : null}
              {day.sections.map((s, i) => {
                const isRead = read.includes(s.id);
                return (
                  <section key={s.id} className="panel p-5 sm:p-6" aria-labelledby={`sec-${s.id}`}>
                    <div className="mb-3 flex items-start justify-between gap-3">
                      <h2 id={`sec-${s.id}`} className="text-lg font-semibold leading-snug">
                        <span className="tabular mr-2 font-mono text-sm text-ink-faint">{String(i + 1).padStart(2, '0')}</span>
                        {s.title}
                      </h2>
                    </div>
                    <div className="prose-lesson space-y-3 text-[0.9375rem]">
                      {s.blocks.map((b, j) => <BlockView key={j} block={b} />)}
                    </div>
                    <div className="mt-4 flex justify-end">
                      <Button size="sm" variant={isRead ? 'ghost' : 'secondary'} disabled={isRead} onClick={() => markSectionRead(day.id, s.id)}>
                        <Check className="size-4" /> {isRead ? 'Lu' : 'J’ai lu cette section'}
                      </Button>
                    </div>
                  </section>
                );
              })}
              <Panel title="Exemple commenté">
                <h3 className="mb-3 font-semibold">{day.example.title}</h3>
                {day.example.code ? <pre className="overflow-x-auto rounded-xl border border-line/[0.06] bg-[#0f1216] p-4 font-mono text-[0.8125rem] leading-relaxed text-ink/90">{day.example.code}</pre> : null}
                <ul className="mt-3 space-y-1.5 text-[0.9375rem] text-ink/90">
                  {day.example.notes.map((n) => <li key={n} className="flex gap-2.5"><span className="mt-[0.6rem] size-1 shrink-0 rounded-full bg-accent" aria-hidden />{n}</li>)}
                </ul>
              </Panel>
              <div className="flex justify-end">
                <Button variant="primary" onClick={() => setParams({ tab: 'exercises' })}>
                  Passer aux exercices <ArrowRight className="size-4" />
                </Button>
              </div>
            </div>
            <aside className="lg:sticky lg:top-20 lg:self-start">
              <Panel title="Vocabulaire">
                <dl className="space-y-3">
                  {day.vocabulary.map((v) => (
                    <div key={v.term}>
                      <dt className="text-sm font-medium">
                        {v.term}
                        {v.en ? <span className="ml-1.5 font-mono text-xs font-normal text-ink-faint">({v.en})</span> : null}
                      </dt>
                      <dd className="mt-0.5 text-sm leading-relaxed text-ink-muted">{v.definition}</dd>
                    </div>
                  ))}
                </dl>
              </Panel>
            </aside>
          </div>
        ) : null}

        {tab === 'exercises' ? (
          <div className="space-y-4">
            <ExercisePanel day={day} exercise={day.guided} label="Exercice guidé" />
            <ExercisePanel day={day} exercise={day.autonomous} label="Exercice autonome" />
          </div>
        ) : null}

        {tab === 'quiz' ? (
          <Panel title={`Quiz de compréhension · réussite à ${Math.round(QUIZ_PASS_RATIO * 100)} %`}>
            {quiz ? (
              <p className="mb-4 text-sm text-ink-muted">
                Meilleur résultat enregistré : <span className="tabular font-medium text-ink">{quiz.correct}/{quiz.total}</span> {quiz.passed ? '· validé' : '· non validé'} · {quiz.attempts} tentative(s)
              </p>
            ) : null}
            <QuizRunner questions={day.quiz} passRatio={QUIZ_PASS_RATIO} onSubmit={(r) => recordQuiz(day.id, r.correct, r.total, r.passed)} />
          </Panel>
        ) : null}

        {tab === 'memo' ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Panel title="Fiche mémo">
              <ul className="space-y-2.5">
                {day.memo.map((m) => (
                  <li key={m} className="flex gap-3 text-[0.9375rem] leading-relaxed">
                    <Check className="mt-1 size-4 shrink-0 text-accent" aria-hidden />
                    <span><RichText text={m} /></span>
                  </li>
                ))}
              </ul>
            </Panel>
            <div className="space-y-4">
              <Panel title="Critère de validation">
                <p className="text-[0.9375rem] leading-relaxed">{day.validation}</p>
                <p className="mt-3 text-sm leading-relaxed text-ink-muted">
                  Dans l’application, la journée est « maîtrisée » quand l’exercice guidé, l’exercice autonome et le quiz sont réussis — pas simplement ouverts.
                </p>
              </Panel>
              <Panel title="Transfert vers le simulateur">
                <p className="text-[0.9375rem] leading-relaxed">{day.transfer.text}</p>
                {scenario ? (
                  <ButtonLink to={`/simulator?scenario=${scenario.id}`} className="mt-4" variant="secondary">
                    <Timer className="size-4" /> Scénario {scenario.letter} — {scenario.title}
                  </ButtonLink>
                ) : null}
              </Panel>
            </div>
          </div>
        ) : null}
      </div>

      <nav aria-label="Journées" className="flex justify-between gap-3 border-t border-line/[0.06] pt-5">
        {prev ? (
          <ButtonLink to={`/academy/${prev.id}`} variant="ghost">
            <ArrowLeft className="size-4" /> Jour {String(prev.number).padStart(2, '0')}
          </ButtonLink>
        ) : <span />}
        {next ? (
          <ButtonLink to={`/academy/${next.id}`} variant="ghost">
            Jour {String(next.number).padStart(2, '0')} <ArrowRight className="size-4" />
          </ButtonLink>
        ) : null}
      </nav>
    </div>
  );
};
