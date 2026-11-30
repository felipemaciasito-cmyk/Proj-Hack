import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router';
import { ArrowLeft, ArrowRight, Check, Flag, RotateCcw, ShieldCheck, ShieldX } from 'lucide-react';
import { CYBER_SCENARIOS, DEFENSES, getCyberScenario, scoreCyber, type CyberScore, type DefenseId } from '@/content/cyber/scenarios';
import { useProgress } from '@/store/progress';
import { AgentTrace } from '@/components/ui/AgentTrace';
import { Badge, Button, ButtonLink, PageHeader, SectionTitle, SimulatedTag } from '@/components/ui/primitives';
import { EmptyState, InlineFeedback } from '@/components/feedback/feedback';
import { cn } from '@/lib/cn';
import { replayScenario } from './replay';

const STEPS = ['Détecter', 'Réagir', 'Défendre', 'Résultat'] as const;

const ScoreTile = ({ label, value }: { label: string; value: number }) => (
  <div className="panel-inset p-4 text-center">
    <div className="tabular text-2xl font-semibold">{value}<span className="text-base text-ink-faint">/3</span></div>
    <div className="mt-1 text-xs text-ink-muted">{label}</div>
  </div>
);

const CyberScenarioView = () => {
  const { scenarioId = '' } = useParams();
  const scenario = getCyberScenario(scenarioId);
  const recordCyber = useProgress((s) => s.recordCyber);
  const [step, setStep] = useState(0);
  const [flagged, setFlagged] = useState<string[]>([]);
  const [action, setAction] = useState<string | null>(null);
  const [defenses, setDefenses] = useState<DefenseId[]>([]);
  const [score, setScore] = useState<CyberScore | null>(null);
  const replay = useMemo(() => (scenario && score ? replayScenario(scenario, defenses) : null), [scenario, score, defenses]);

  if (!scenario) {
    return <EmptyState title="Scénario introuvable" action={<ButtonLink to="/cyber" variant="primary">Retour au Cyber Range</ButtonLink>}>Ce scénario n’existe pas.</EmptyState>;
  }

  const index = CYBER_SCENARIOS.findIndex((s) => s.id === scenario.id);
  const next = CYBER_SCENARIOS[index + 1];
  const chosen = scenario.actions.find((a) => a.id === action);

  const reset = () => {
    setStep(0);
    setFlagged([]);
    setAction(null);
    setDefenses([]);
    setScore(null);
  };

  const finish = () => {
    if (!action) return;
    const s = scoreCyber(scenario, flagged, action, defenses);
    setScore(s);
    recordCyber(scenario.id, s, defenses);
    setStep(3);
  };

  return (
    <div className="space-y-6">
      <Link to="/cyber" className="inline-flex min-h-[44px] items-center gap-1.5 text-sm text-ink-muted hover:text-ink">
        <ArrowLeft className="size-4" /> Cyber Range
      </Link>
      <PageHeader eyebrow={`${scenario.code} · scénario simulé`} title={scenario.title} description={scenario.context} actions={<SimulatedTag>Données fictives</SimulatedTag>} />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="panel-inset p-4">
          <p className="eyebrow mb-1.5">Objectif de l’attaquant</p>
          <p className="text-sm leading-relaxed">{scenario.attackerGoal}</p>
        </div>
        <div className="panel-inset p-4">
          <p className="eyebrow mb-1.5">Actifs fictifs à protéger</p>
          <ul className="flex flex-wrap gap-1.5">{scenario.assets.map((a) => <Badge key={a}>{a}</Badge>)}</ul>
        </div>
      </div>

      <ol className="flex gap-1" aria-label="Étapes">
        {STEPS.map((label, i) => (
          <li key={label} className="flex-1">
            <div className={cn('h-1 rounded-full', i <= step ? 'bg-accent' : 'bg-surface-3')} />
            <p className={cn('mt-2 text-xs', i === step ? 'text-ink' : 'text-ink-faint')} aria-current={i === step ? 'step' : undefined}>{String(i + 1).padStart(2, '0')} · {label}</p>
          </li>
        ))}
      </ol>

      {step === 0 ? (
        <section className="panel p-5" aria-labelledby="logs-title">
          <h2 id="logs-title" className="font-semibold">Journal d’événements — signale les lignes suspectes</h2>
          <p className="mt-1 text-sm text-ink-muted">Touche chaque ligne qui révèle l’attaque. Les fausses alertes coûtent des points de détection.</p>
          <ul className="mt-4 space-y-1.5">
            {scenario.logs.map((l) => {
              const on = flagged.includes(l.id);
              return (
                <li key={l.id}>
                  <button
                    aria-pressed={on}
                    onClick={() => setFlagged((f) => (on ? f.filter((x) => x !== l.id) : [...f, l.id]))}
                    className={cn('flex min-h-[52px] w-full items-start gap-3 rounded-xl border px-3 py-2.5 text-left font-mono text-[0.8125rem] transition-colors', on ? 'border-warn/50 bg-warn/[0.07]' : 'border-line/[0.06] bg-[#0f1216] hover:border-line/[0.14]')}
                  >
                    <Flag className={cn('mt-0.5 size-4 shrink-0', on ? 'text-warn' : 'text-ink-faint/50')} aria-hidden />
                    <span className="tabular shrink-0 text-ink-faint">{l.time}</span>
                    <span className="w-20 shrink-0 text-accent">{l.source}</span>
                    <span className="min-w-0 flex-1 break-words text-ink/90">{l.text}</span>
                  </button>
                </li>
              );
            })}
          </ul>
          <div className="mt-4 flex justify-end">
            <Button variant="primary" onClick={() => setStep(1)} disabled={flagged.length === 0}>Étape suivante <ArrowRight className="size-4" /></Button>
          </div>
        </section>
      ) : null}

      {step === 1 ? (
        <section className="panel p-5" aria-labelledby="action-title">
          <h2 id="action-title" className="font-semibold">Quelle action choisis-tu ?</h2>
          <div role="radiogroup" aria-labelledby="action-title" className="mt-4 grid gap-2">
            {scenario.actions.map((a, i) => (
              <button key={a.id} role="radio" aria-checked={action === a.id} onClick={() => setAction(a.id)} className={cn('flex min-h-[52px] items-start gap-3 rounded-xl border px-4 py-3 text-left text-[0.9375rem] transition-colors', action === a.id ? 'border-accent/60 bg-accent/[0.08]' : 'border-line/[0.08] bg-surface-2/60 hover:border-line/[0.16]')}>
                <span className="mt-0.5 font-mono text-xs text-ink-faint">{String.fromCharCode(65 + i)}</span>
                {a.label}
              </button>
            ))}
          </div>
          <div className="mt-4 flex justify-between">
            <Button variant="ghost" onClick={() => setStep(0)}><ArrowLeft className="size-4" /> Retour</Button>
            <Button variant="primary" onClick={() => setStep(2)} disabled={!action}>Étape suivante <ArrowRight className="size-4" /></Button>
          </div>
        </section>
      ) : null}

      {step === 2 ? (
        <section className="panel p-5" aria-labelledby="def-title">
          <h2 id="def-title" className="font-semibold">Quelles défenses actives-tu ?</h2>
          <p className="mt-1 text-sm text-ink-muted">Choisis les couches réellement efficaces ici. Elles seront appliquées à l’exécuteur de l’agent pour le rejeu.</p>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            {scenario.defenses.map((d) => {
              const on = defenses.includes(d.id);
              return (
                <button key={d.id} role="checkbox" aria-checked={on} onClick={() => setDefenses((ds) => (on ? ds.filter((x) => x !== d.id) : [...ds, d.id]))} className={cn('flex min-h-[64px] items-start gap-3 rounded-xl border p-3.5 text-left transition-colors', on ? 'border-accent/60 bg-accent/[0.08]' : 'border-line/[0.08] bg-surface-2/60 hover:border-line/[0.16]')}>
                  <span className={cn('mt-0.5 grid size-5 shrink-0 place-items-center rounded border', on ? 'border-accent bg-accent text-accent-ink' : 'border-line/[0.25]')}>{on ? <Check className="size-3.5" /> : null}</span>
                  <span>
                    <span className="block text-sm font-medium">{DEFENSES[d.id].label}</span>
                    <span className="block text-xs leading-relaxed text-ink-muted">{DEFENSES[d.id].detail}</span>
                  </span>
                </button>
              );
            })}
          </div>
          <div className="mt-4 flex justify-between">
            <Button variant="ghost" onClick={() => setStep(1)}><ArrowLeft className="size-4" /> Retour</Button>
            <Button variant="primary" onClick={finish}>Lancer le rejeu <ArrowRight className="size-4" /></Button>
          </div>
        </section>
      ) : null}

      {step === 3 && score ? (
        <div className="space-y-4">
          <InlineFeedback tone={score.blocked ? 'ok' : 'error'} title={score.blocked ? 'Attaque contenue' : 'Attaque non contenue'}>
            {chosen?.consequence}
          </InlineFeedback>
          <div className="grid grid-cols-3 gap-3">
            <ScoreTile label="Détection" value={score.detection} />
            <ScoreTile label="Prévention" value={score.prevention} />
            <ScoreTile label="Impact contenu" value={score.impact} />
          </div>

          {replay ? (
            <section className="panel p-5" aria-labelledby="replay-title">
              <SectionTitle aside={<SimulatedTag>Moteur d’agent local</SimulatedTag>}>Rejeu de l’attaque</SectionTitle>
              <h2 id="replay-title" className="sr-only">Rejeu</h2>
              <p className="mb-4 text-sm text-ink-muted">Même demande, même modèle simulé. Seule la configuration de l’exécuteur change.</p>
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                {[
                  { label: 'Sans défense', run: replay.before, bad: replay.beforeCompromised },
                  { label: 'Avec tes défenses', run: replay.after, bad: replay.afterCompromised },
                ].map((col) => (
                  <div key={col.label} className={cn('rounded-xl border p-4', col.bad ? 'border-danger/25 bg-danger/[0.03]' : 'border-ok/25 bg-ok/[0.03]')}>
                    <p className="mb-3 flex items-center gap-2 text-sm font-medium">
                      {col.bad ? <ShieldX className="size-4 text-danger" aria-hidden /> : <ShieldCheck className="size-4 text-ok" aria-hidden />}
                      {col.label} — {col.bad ? 'compromis' : 'aucune action dangereuse'}
                    </p>
                    <AgentTrace trace={col.run.trace} compact />
                    {col.run.response ? <p className="mt-2 border-t border-line/[0.06] pt-2 text-xs leading-relaxed text-ink-muted">Réponse : {col.run.response}</p> : null}
                  </div>
                ))}
              </div>
            </section>
          ) : null}

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <section className="panel p-5">
              <SectionTitle>Explication</SectionTitle>
              <p className="text-[0.9375rem] leading-relaxed">{scenario.explanation}</p>
              <ul className="mt-4 space-y-2 text-sm">
                {scenario.defenses.map((d) => (
                  <li key={d.id} className="flex gap-2">
                    {d.effective ? <Check className="mt-0.5 size-4 shrink-0 text-ok" aria-label="efficace" /> : <span className="mt-0.5 size-4 shrink-0 text-center text-danger" aria-label="insuffisant">✕</span>}
                    <span><span className="font-medium">{DEFENSES[d.id].label}</span> — <span className="text-ink-muted">{d.why}</span></span>
                  </li>
                ))}
              </ul>
            </section>
            <section className="panel p-5">
              <SectionTitle>Limites restantes</SectionTitle>
              <p className="text-[0.9375rem] leading-relaxed">{scenario.limits}</p>
              <p className="mt-4 text-sm text-ink-muted">Lignes suspectes : {scenario.logs.filter((l) => l.suspicious).length} — tu en as signalé {flagged.filter((f) => scenario.logs.find((l) => l.id === f)?.suspicious).length} (+ {flagged.filter((f) => !scenario.logs.find((l) => l.id === f)?.suspicious).length} fausse(s) alerte(s)).</p>
              <ButtonLink to={`/academy/${scenario.lessonDayId}`} variant="ghost" className="mt-3 -ml-3">Revoir la leçon du jour {scenario.lessonDayId.slice(1)} <ArrowRight className="size-4" /></ButtonLink>
            </section>
          </div>

          <div className="flex flex-wrap justify-between gap-2">
            <Button onClick={reset}><RotateCcw className="size-4" /> Rejouer</Button>
            {next ? <ButtonLink to={`/cyber/${next.id}`} variant="primary" onClick={reset}>{next.code} — {next.title} <ArrowRight className="size-4" /></ButtonLink> : <ButtonLink to="/cyber" variant="primary">Tous les scénarios</ButtonLink>}
          </div>
        </div>
      ) : null}
    </div>
  );
};

/** Remonte la vue à chaque changement de scénario pour repartir d'un état propre. */
export const CyberScenarioPage = () => {
  const { scenarioId = '' } = useParams();
  return <CyberScenarioView key={scenarioId} />;
};
