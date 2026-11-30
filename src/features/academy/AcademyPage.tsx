import { Link } from 'react-router';
import { ArrowRight, CheckCircle2, Circle, CircleDot, Clock } from 'lucide-react';
import { CURRICULUM } from '@/content/curriculum';
import { DOMAINS } from '@/content/types';
import { dayProgress, DAY_STATUS_LABEL, overallProgress } from '@/store/selectors';
import { useShallowProgress } from '@/store/useShallowProgress';
import { Badge, Meter, PageHeader } from '@/components/ui/primitives';
import { cn } from '@/lib/cn';

export const AcademyPage = () => {
  const data = useShallowProgress();
  const overall = overallProgress(data);
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Academy · 12 journées"
        title="Programme de préparation"
        description="75 à 100 minutes par jour. Si le temps manque : le cours essentiel et l’exercice principal d’abord. Tu peux suivre l’ordre ou reprendre n’importe quelle journée."
        actions={
          <div className="panel-inset min-w-[220px] p-3">
            <div className="mb-2 flex justify-between text-sm">
              <span className="text-ink-muted">Critères validés</span>
              <span className="tabular font-medium">{overall.done}/{overall.total}</span>
            </div>
            <Meter value={overall.ratio} label="Progression du programme" />
          </div>
        }
      />
      <ol className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {CURRICULUM.map((day) => {
          const p = dayProgress(day, data);
          const current = data.activeDayId === day.id;
          const Icon = p.status === 'mastered' || p.status === 'masteredAssisted' ? CheckCircle2 : p.status === 'inProgress' ? CircleDot : Circle;
          return (
            <li key={day.id}>
              <Link
                to={`/academy/${day.id}`}
                className={cn('group panel flex h-full flex-col gap-4 p-5 transition-colors hover:border-line/[0.16]', current && 'border-accent/30')}
              >
                <div className="flex items-start gap-4">
                  <div className="tabular grid size-12 shrink-0 place-items-center rounded-xl border border-line/[0.08] bg-surface-2 font-mono text-sm text-ink-muted">
                    {String(day.number).padStart(2, '0')}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h2 className="font-semibold leading-snug">{day.title}</h2>
                    <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-ink-muted">{day.objective}</p>
                  </div>
                  <ArrowRight className="mt-1 size-4 shrink-0 text-ink-faint transition-transform group-hover:translate-x-0.5" aria-hidden />
                </div>
                <div className="mt-auto flex flex-wrap items-center gap-2">
                  <span className={cn('flex items-center gap-1.5 text-xs', p.status === 'notStarted' ? 'text-ink-faint' : p.status === 'inProgress' ? 'text-accent' : 'text-ok')}>
                    <Icon className="size-3.5" aria-hidden />
                    {DAY_STATUS_LABEL[p.status]} · {p.done}/3
                  </span>
                  <span className="flex items-center gap-1 text-xs text-ink-faint">
                    <Clock className="size-3" aria-hidden /> {day.minutes[0]}–{day.minutes[1]} min
                  </span>
                  <span className="ml-auto flex gap-1">
                    {day.domains.slice(0, 3).map((d) => <Badge key={d}>{DOMAINS[d].short}</Badge>)}
                  </span>
                </div>
              </Link>
            </li>
          );
        })}
      </ol>
    </div>
  );
};
