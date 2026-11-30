import { Link } from 'react-router';
import { AlertCircle, ArrowRight, Check, CircleHelp } from 'lucide-react';
import { CURRICULUM } from '@/content/curriculum';
import { DOMAINS, type DomainId } from '@/content/types';
import { SCENARIOS } from '@/content/simulator/scenarios';
import { ROLES } from '@/content/simulator/shared';
import { CYBER_SCENARIOS } from '@/content/cyber/scenarios';
import { useProgress } from '@/store/progress';
import { domainAssessment, exerciseStatus, overallProgress, recommendedRole } from '@/store/selectors';
import type { Exercise } from '@/content/types';
import { useShallowProgress } from '@/store/useShallowProgress';
import { ProgressRing } from '@/components/ui/ProgressRing';
import { Badge, Meter, PageHeader, SectionTitle } from '@/components/ui/primitives';
import { cn } from '@/lib/cn';
import { computeBadges } from '@/store/badges';
import { Award } from 'lucide-react';
import { formatDate } from '@/lib/time';

const LEVEL_TONE = {
  'Découverte': 'neutral',
  'En cours': 'warn',
  'Opérationnel avec assistance': 'accent',
  'Opérationnel sur les tâches testées': 'ok',
} as const;

const CONFIDENCE = ['Pas du tout', 'Peu', 'Moyennement', 'Assez', 'Très'];

export const ProgressPage = () => {
  const data = useShallowProgress();
  const setConfidence = useProgress((s) => s.setConfidence);
  const overall = overallProgress(data);
  const domains = (Object.keys(DOMAINS) as DomainId[]).map((d) => domainAssessment(d, data));
  const role = recommendedRole(data);
  const toReview = CURRICULUM.flatMap((day) =>
    [day.guided, day.autonomous]
      .filter((e) => data.exercises[e.id]?.status === 'understood' || data.exercises[e.id]?.status === 'attempted')
      .map((e) => ({ day, exercise: e, status: data.exercises[e.id]!.status })),
  );
  const blocked = CYBER_SCENARIOS.filter((s) => data.cyber[s.id]?.best.blocked).length;
  const sims = [...data.simHistory].reverse();
  const badges = computeBadges(data);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Progression"
        title="Compétences et historique"
        description="Le niveau mesuré vient uniquement de tes exercices et quiz validés. Ta confiance déclarée est affichée à part. Aucun niveau « expert » n’est attribué par ce parcours de 12 jours."
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <section className="panel flex items-center gap-6 p-6 lg:col-span-5">
          <ProgressRing value={overall.ratio} size={132} sublabel={`${overall.done}/${overall.total} critères`} label="Progression totale" />
          <div className="space-y-2 text-sm">
            <p><span className="tabular font-semibold">{overall.mastered}</span><span className="text-ink-muted"> / 12 journées validées</span></p>
            <p><span className="tabular font-semibold">{blocked}</span><span className="text-ink-muted"> / {CYBER_SCENARIOS.length} attaques contenues</span></p>
            <p><span className="tabular font-semibold">{data.simHistory.length}</span><span className="text-ink-muted"> simulation(s) terminée(s)</span></p>
            <p className="text-ink-faint">Débuté le {formatDate(data.createdAt)}</p>
          </div>
        </section>
        <section className="panel p-6 lg:col-span-7">
          <SectionTitle>Rôle recommandé pour le hackathon</SectionTitle>
          <p className="text-xl font-semibold">{ROLES[role.role].label}</p>
          <p className="mt-1 text-sm text-ink-muted">{role.reason}</p>
          <p className="mt-3 text-sm leading-relaxed">{ROLES[role.role].focus}. Ce que tu peux annoncer à ton équipe : {ROLES[role.role].responsibilities.join(', ').toLowerCase()}.</p>
          <p className="mt-3 text-xs text-ink-faint">Suggestion calculée à partir de tes résultats par domaine. À toi de décider.</p>
        </section>
      </div>

      <section aria-labelledby="badges">
        <SectionTitle aside={<span className="text-xs text-ink-faint">{badges.filter((b) => b.earned).length}/{badges.length}</span>}>Badges — chacun prouve une action vérifiée</SectionTitle>
        <h2 id="badges" className="sr-only">Badges</h2>
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {badges.map((b) => (
            <li key={b.id} className={cn('panel flex gap-3 p-4', b.earned ? 'border-ok/25' : 'opacity-70')}>
              <Award className={cn('mt-0.5 size-5 shrink-0', b.earned ? 'text-ok' : 'text-ink-faint')} aria-hidden />
              <div className="min-w-0">
                <p className="font-medium">{b.title} <span className="sr-only">{b.earned ? '(obtenu)' : '(non obtenu)'}</span></p>
                <p className="mt-0.5 text-xs leading-relaxed text-ink-muted">{b.earned ? b.proof : b.how}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="skills">
        <SectionTitle>Compétences par domaine</SectionTitle>
        <h2 id="skills" className="sr-only">Compétences</h2>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {domains.map((d) => (
            <article key={d.domain} className="panel space-y-4 p-5">
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-semibold">{d.label}</h3>
                <Badge tone={LEVEL_TONE[d.level]}>{d.level}</Badge>
              </div>
              <Meter value={d.ratio} label={d.label} tone={d.ratio >= 0.8 ? 'ok' : 'accent'} />
              <dl className="grid grid-cols-3 gap-2 text-center text-xs">
                <div className="panel-inset p-2"><dt className="text-ink-faint">Démontrés</dt><dd className="tabular mt-0.5 text-base font-semibold text-ok">{d.demonstrated.length}</dd></div>
                <div className="panel-inset p-2"><dt className="text-ink-faint">Avec aide</dt><dd className="tabular mt-0.5 text-base font-semibold text-accent">{d.assisted.length}</dd></div>
                <div className="panel-inset p-2"><dt className="text-ink-faint">À faire</dt><dd className="tabular mt-0.5 text-base font-semibold text-ink-muted">{d.missing.length}</dd></div>
              </dl>
              <div>
                <p className="mb-1.5 text-xs text-ink-muted">Confiance déclarée (séparée du niveau mesuré)</p>
                <div role="radiogroup" aria-label={`Confiance en ${d.label}`} className="flex gap-1">
                  {CONFIDENCE.map((label, i) => {
                    const v = i + 1;
                    const on = data.confidence[d.domain] === v;
                    return (
                      <button key={label} role="radio" aria-checked={on} aria-label={label} title={label} onClick={() => setConfidence(d.domain, v)} className={cn('h-10 flex-1 rounded-lg border text-xs tabular', on ? 'border-accent/60 bg-accent/15 text-ink' : 'border-line/[0.08] text-ink-faint')}>
                        {v}
                      </button>
                    );
                  })}
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className="panel p-5" aria-labelledby="review">
          <SectionTitle>À revoir en priorité</SectionTitle>
          <h2 id="review" className="sr-only">Exercices à revoir</h2>
          {toReview.length === 0 ? (
            <p className="text-sm text-ink-muted">Aucun exercice tenté sans succès ni validé après correction.</p>
          ) : (
            <ul className="divide-y divide-line/[0.06]">
              {toReview.map(({ day, exercise, status }) => (
                <li key={exercise.id}>
                  <Link to={`/academy/${day.id}?tab=exercises`} className="flex min-h-[52px] items-center gap-3 py-2 text-sm hover:text-accent">
                    {status === 'understood' ? <CircleHelp className="size-4 shrink-0 text-warn" aria-hidden /> : <AlertCircle className="size-4 shrink-0 text-danger" aria-hidden />}
                    <span className="min-w-0 flex-1 truncate">J{String(day.number).padStart(2, '0')} · {exercise.title}</span>
                    <span className="text-xs text-ink-faint">{status === 'understood' ? 'compris après correction' : 'non validé'}</span>
                    <ArrowRight className="size-4 shrink-0 text-ink-faint" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="panel p-5" aria-labelledby="hist">
          <SectionTitle>Historique des simulations</SectionTitle>
          <h2 id="hist" className="sr-only">Historique</h2>
          {sims.length === 0 ? <p className="text-sm text-ink-muted">Aucune simulation terminée.</p> : (
            <ul className="divide-y divide-line/[0.06]">
              {sims.slice(0, 10).map((r) => (
                <li key={r.sessionId}>
                  <Link to={`/simulator/debrief/${r.sessionId}`} className="flex min-h-[52px] items-center gap-3 py-2 text-sm hover:text-accent">
                    <span className="w-6 font-mono text-accent">{SCENARIOS.find((s) => s.id === r.scenarioId)?.letter}</span>
                    <span className="min-w-0 flex-1 truncate">{formatDate(r.endedAt)} · {ROLES[r.role].label}</span>
                    <Badge tone={r.total >= 70 ? 'ok' : r.total >= 45 ? 'warn' : 'danger'}>{r.total}</Badge>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="panel p-5" aria-labelledby="days">
        <SectionTitle>Validation par journée</SectionTitle>
        <h2 id="days" className="sr-only">Journées</h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-sm">
            <thead><tr className="text-left text-xs text-ink-faint"><th className="py-2 font-normal">Jour</th><th className="font-normal">Guidé</th><th className="font-normal">Autonome</th><th className="font-normal">Quiz</th></tr></thead>
            <tbody>
              {CURRICULUM.map((d) => {
                const cell = (ex: Exercise) => {
                  const st = exerciseStatus(ex, data);
                  return st === 'solved' ? <Check className="size-4 text-ok" aria-label="réussi seul" /> : st === 'solvedWithHint' ? <span className="text-xs text-accent">avec indice</span> : st === 'understood' ? <span className="text-xs text-warn">après correction</span> : <span className="text-ink-faint">—</span>;
                };
                const q = data.quizzes[d.id];
                return (
                  <tr key={d.id} className="border-t border-line/[0.05]">
                    <td className="py-2.5"><Link to={`/academy/${d.id}`} className="inline-flex min-h-[40px] items-center hover:text-accent">J{String(d.number).padStart(2, '0')} · {d.title}</Link></td>
                    <td>{cell(d.guided)}</td>
                    <td>{cell(d.autonomous)}</td>
                    <td className="tabular">{q ? <span className={q.passed ? 'text-ok' : 'text-warn'}>{q.correct}/{q.total}</span> : <span className="text-ink-faint">—</span>}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p className="mt-3 text-xs text-ink-faint">Les exercices réalisés dans le Laboratory, le Cyber Range ou le simulateur sont validés automatiquement et comptent dans les domaines.</p>
        </div>
      </section>
    </div>
  );
};
