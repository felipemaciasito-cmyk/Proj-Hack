import { useParams } from 'react-router';
import { ArrowDownRight, ArrowRight, ArrowUpRight, Check, Minus, RotateCcw, ShieldAlert, ShieldCheck, X } from 'lucide-react';
import { getScenario } from '@/content/simulator/scenarios';
import { getDay } from '@/content/curriculum';
import { ROLES } from '@/content/simulator/shared';
import { buildDebrief, createSession, MVP_CAP_WITHOUT_DEMO, PENALTIES } from '@/engine/simulator/engine';
import { CATEGORY_LABELS, CATEGORY_WEIGHTS, PHASE_LABELS, type ScoreCategory } from '@/engine/simulator/types';
import { useProgress } from '@/store/progress';
import { useShallowProgress } from '@/store/useShallowProgress';
import { ProgressRing } from '@/components/ui/ProgressRing';
import { Badge, Button, ButtonLink, Meter, PageHeader, SectionTitle } from '@/components/ui/primitives';
import { EmptyState, InlineFeedback } from '@/components/feedback/feedback';
import { cn } from '@/lib/cn';
import { formatDate } from '@/lib/time';
import { useNavigate } from 'react-router';
import { MODE_LABEL } from './SimulatorPage';

const QUALITY = {
  best: { label: 'Optimal', tone: 'ok' as const, icon: Check },
  ok: { label: 'Acceptable', tone: 'warn' as const, icon: Minus },
  risky: { label: 'Risqué', tone: 'danger' as const, icon: X },
  none: { label: 'Non décidé', tone: 'neutral' as const, icon: Minus },
};

export const DebriefPage = () => {
  const { sessionId = '' } = useParams();
  const data = useShallowProgress();
  const navigate = useNavigate();
  const result = data.simHistory.find((r) => r.sessionId === sessionId);
  const session = data.simArchive.find((s) => s.id === sessionId) ?? (data.simActive?.id === sessionId ? data.simActive : undefined);

  if (!result) {
    return <EmptyState title="Débriefing introuvable" action={<ButtonLink to="/simulator" variant="primary">Retour au simulateur</ButtonLink>}>Cette session n’est pas (ou plus) dans l’historique local.</EmptyState>;
  }
  const scenario = getScenario(result.scenarioId);
  const debrief = session ? buildDebrief(session, result) : null;
  const previous = [...data.simHistory].filter((r) => r.scenarioId === result.scenarioId && r.endedAt < result.endedAt).pop();
  const delta = previous ? result.total - previous.total : null;

  const replay = (sameSeed: boolean) => {
    useProgress.getState().startSimulation(
      createSession({ scenarioId: result.scenarioId, mode: result.mode, role: result.role, realMinutes: session?.realMinutes ?? 30, seed: sameSeed ? result.seed : (Date.now() >>> 0) }),
    );
    navigate('/simulator/session');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={`Débriefing · Scénario ${scenario?.letter} · ${MODE_LABEL[result.mode]} · ${ROLES[result.role].label}`}
        title={scenario?.title ?? 'Simulation'}
        description={`Terminée le ${formatDate(result.endedAt)}. Graine ${result.seed}. ${result.ranked ? 'Score classant.' : 'Mode entraînement : score non classant.'}`}
        actions={
          <>
            <Button onClick={() => replay(true)}><RotateCcw className="size-4" /> Rejouer la même graine</Button>
            <ButtonLink to="/simulator" variant="primary">Nouvelle simulation <ArrowRight className="size-4" /></ButtonLink>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <section className="panel flex flex-col items-center justify-center gap-4 p-6 lg:col-span-4" aria-label="Score total">
          <ProgressRing value={result.total / 100} size={168} stroke={8} sublabel="score / 100" label="Score total" tone={result.total >= 70 ? 'ok' : 'accent'} />
          {delta !== null ? (
            <p className={cn('flex items-center gap-1.5 text-sm', delta > 0 ? 'text-ok' : delta < 0 ? 'text-danger' : 'text-ink-muted')}>
              {delta > 0 ? <ArrowUpRight className="size-4" aria-hidden /> : delta < 0 ? <ArrowDownRight className="size-4" aria-hidden /> : <Minus className="size-4" aria-hidden />}
              {delta > 0 ? '+' : ''}{delta} pts par rapport à la tentative précédente ({previous?.total}/100)
            </p>
          ) : <p className="text-sm text-ink-muted">Première tentative sur ce scénario.</p>}
          <p className="text-center text-xs leading-relaxed text-ink-faint">Indicateur pédagogique calculé à partir de tes décisions documentées. Ce n’est pas une prédiction de résultat réel.</p>
        </section>

        <section className="panel p-5 lg:col-span-8" aria-labelledby="breakdown">
          <SectionTitle>Détail du barème (100 points)</SectionTitle>
          <h2 id="breakdown" className="sr-only">Détail du score</h2>
          <ul className="space-y-3.5">
            {result.categories.map((c) => (
              <li key={c.category}>
                <div className="mb-1.5 flex items-baseline justify-between gap-3 text-sm">
                  <span>{CATEGORY_LABELS[c.category]}</span>
                  <span className="tabular font-medium">{c.score}<span className="text-ink-faint"> / {c.weight}</span></span>
                </div>
                <Meter value={c.score / c.weight} tone={c.score / c.weight >= 0.75 ? 'ok' : c.score / c.weight >= 0.4 ? 'accent' : 'warn'} label={CATEGORY_LABELS[c.category]} />
                {c.notes.length ? <p className="mt-1 text-xs text-ink-muted">{c.notes.join(' ')}</p> : null}
              </li>
            ))}
          </ul>
          {result.penalties.length ? (
            <div className="mt-5 space-y-1.5 border-t border-line/[0.06] pt-4">
              {result.penalties.map((p) => (
                <p key={p.label} className="flex justify-between text-sm text-danger"><span>Pénalité — {p.label}</span><span className="tabular font-medium">{p.points}</span></p>
              ))}
            </div>
          ) : <p className="mt-5 border-t border-line/[0.06] pt-4 text-sm text-ok">Aucune pénalité.</p>}
        </section>
      </div>

      {debrief ? (
        <>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <section className="panel p-5">
              <SectionTitle>Points forts</SectionTitle>
              {debrief.strengths.length ? (
                <ul className="space-y-1.5 text-sm">{debrief.strengths.map((s) => <li key={s} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-ok" aria-hidden />{CATEGORY_LABELS[s as ScoreCategory]}</li>)}</ul>
              ) : <p className="text-sm text-ink-muted">Aucune catégorie au-dessus de 75 % cette fois.</p>}
            </section>
            <section className="panel p-5">
              <SectionTitle>Incidents</SectionTitle>
              <ul className="space-y-2 text-sm">
                {debrief.incidents.map((i) => (
                  <li key={i.title} className="flex gap-2">
                    {i.detected ? <ShieldCheck className="mt-0.5 size-4 shrink-0 text-ok" aria-label="traité" /> : <ShieldAlert className="mt-0.5 size-4 shrink-0 text-danger" aria-label="manqué" />}
                    <span><span className="font-medium">{i.title}</span> — {i.detected ? 'traité' : 'manqué'}</span>
                  </li>
                ))}
              </ul>
            </section>
            <section className="panel p-5">
              <SectionTitle>Actions risquées</SectionTitle>
              {debrief.riskyActions.length ? (
                <ul className="space-y-1.5 text-sm">{debrief.riskyActions.map((r) => <li key={r.decision.id + (r.event?.id ?? '')} className="flex gap-2"><X className="mt-0.5 size-4 shrink-0 text-danger" aria-hidden />{r.chosen.map((o) => o.label).join(' + ')}</li>)}</ul>
              ) : <p className="text-sm text-ok">Aucune action risquée.</p>}
            </section>
          </div>

          <section className="panel p-5" aria-labelledby="improve">
            <SectionTitle>Trois améliorations prioritaires</SectionTitle>
            <h2 id="improve" className="sr-only">Améliorations</h2>
            {debrief.improvements.length === 0 ? <InlineFeedback tone="ok" title="Toutes tes décisions étaient optimales">Essaie le mode compétition ou un autre rôle.</InlineFeedback> : (
              <ol className="grid grid-cols-1 gap-3 md:grid-cols-3">
                {debrief.improvements.map((imp, i) => (
                  <li key={imp.title + i} className="panel-inset flex flex-col gap-2 p-4">
                    <span className="tabular font-mono text-xs text-ink-faint">{String(i + 1).padStart(2, '0')} · {imp.title}</span>
                    <p className="text-sm leading-relaxed">{imp.advice}</p>
                    <ButtonLink to={`/academy/${imp.lessonDayId}`} variant="ghost" size="sm" className="-ml-3 mt-auto self-start">Leçon : jour {imp.lessonDayId.slice(1)} <ArrowRight className="size-3.5" /></ButtonLink>
                  </li>
                ))}
              </ol>
            )}
          </section>

          <section className="panel p-5" aria-labelledby="timeline">
            <SectionTitle>Timeline des décisions</SectionTitle>
            <h2 id="timeline" className="sr-only">Timeline</h2>
            <ol className="space-y-3">
              {debrief.timeline.map((t) => {
                const q = QUALITY[t.quality];
                return (
                  <li key={t.decision.id + (t.event?.id ?? '')} className="grid grid-cols-1 gap-2 border-b border-line/[0.04] pb-3 last:border-0 sm:grid-cols-[88px_minmax(0,1fr)_auto]">
                    <span className="tabular font-mono text-xs text-ink-faint">T+{String(t.simMinute).padStart(2, '0')} · {PHASE_LABELS[t.decision.phase].split(' ')[0]}</span>
                    <div className="min-w-0">
                      <p className="text-sm font-medium">{t.event ? `${t.event.title} — ` : ''}{t.decision.title}</p>
                      <p className="text-sm text-ink-muted">{t.chosen.length ? t.chosen.map((o) => o.label).join(' + ') : 'Aucune décision (temps écoulé)'}</p>
                      {t.chosen[0] ? <p className="mt-1 text-xs leading-relaxed text-ink-faint">{t.chosen.map((o) => o.feedback).join(' ')}</p> : null}
                    </div>
                    <Badge tone={q.tone} className="self-start"><q.icon className="size-3" />{q.label}</Badge>
                  </li>
                );
              })}
            </ol>
          </section>

          <section className="panel p-5">
            <SectionTitle>Compétences à réviser</SectionTitle>
            {debrief.lessons.length ? (
              <ul className="flex flex-wrap gap-2">
                {debrief.lessons.map((id) => {
                  const day = getDay(id);
                  return <li key={id}><ButtonLink to={`/academy/${id}`} variant="secondary" size="sm">Jour {id.slice(1)} — {day?.title}</ButtonLink></li>;
                })}
              </ul>
            ) : <p className="text-sm text-ok">Rien de prioritaire.</p>}
          </section>
        </>
      ) : (
        <InlineFeedback tone="info" title="Détail des décisions indisponible">Seules les 12 dernières sessions sont archivées en détail. Le score et le barème restent disponibles.</InlineFeedback>
      )}

      <section className="panel p-5" aria-labelledby="rules">
        <SectionTitle>Comment le score est calculé</SectionTitle>
        <h2 id="rules" className="sr-only">Barème</h2>
        <div className="grid grid-cols-1 gap-4 text-sm leading-relaxed text-ink-muted md:grid-cols-2">
          <div>
            <p>Chaque option de décision rapporte des points dans une ou plusieurs catégories. Ton score dans une catégorie = points obtenus ÷ points du meilleur choix possible, multiplié par le poids de la catégorie :</p>
            <ul className="mt-2 space-y-0.5">{(Object.keys(CATEGORY_WEIGHTS) as ScoreCategory[]).map((c) => <li key={c}>· {CATEGORY_LABELS[c]} : {CATEGORY_WEIGHTS[c]}</li>)}</ul>
          </div>
          <div>
            <p>La gestion du temps combine la marge restante à la fin (60 %, marge visée : 10 % du temps) et tes choix de priorisation (40 %).</p>
            <p className="mt-2">Pénalités : {PENALTIES.map((p) => `${p.label.toLowerCase()} (${p.points})`).join(' ; ')}. Sans démo fonctionnelle, le MVP est plafonné à {MVP_CAP_WITHOUT_DEMO}/25.</p>
            <p className="mt-2">Un choix défensif justifié rapporte plus qu’un choix basé sur un simple mot-clé.</p>
          </div>
        </div>
      </section>
    </div>
  );
};
