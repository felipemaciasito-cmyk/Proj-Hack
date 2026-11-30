import { Link } from 'react-router';
import { ArrowRight, ShieldCheck, ShieldX } from 'lucide-react';
import { CYBER_SCENARIOS } from '@/content/cyber/scenarios';
import { useShallowProgress } from '@/store/useShallowProgress';
import { Badge, PageHeader, SimulatedTag } from '@/components/ui/primitives';
import { InlineFeedback } from '@/components/feedback/feedback';

export const CyberPage = () => {
  const data = useShallowProgress();
  const blocked = CYBER_SCENARIOS.filter((s) => data.cyber[s.id]?.best.blocked).length;
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={`Cyber Range · ${blocked}/${CYBER_SCENARIOS.length} attaques contenues`}
        title="Laboratoire de sécurité LLM"
        description="Six attaques classiques contre un agent IA, rejouées sur un moteur local. Pour chacune : repérer, réagir, défendre — puis voir l’effet réel de tes défenses sur l’agent."
      />
      <InlineFeedback tone="info" title="Environnement strictement simulé">
        Aucun accès réseau, scan, exploit ou cible externe. Les secrets, fichiers, emails et clients sont fictifs ; les « envois » ne quittent jamais l’appareil.
      </InlineFeedback>
      <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {CYBER_SCENARIOS.map((s) => {
          const r = data.cyber[s.id];
          return (
            <li key={s.id}>
              <Link to={`/cyber/${s.id}`} className="group panel flex h-full flex-col gap-3 p-5 transition-colors hover:border-line/[0.16]">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs text-ink-faint">{s.code}</span>
                  {r ? (
                    r.best.blocked ? <Badge tone="ok"><ShieldCheck className="size-3" /> Contenue</Badge> : <Badge tone="warn"><ShieldX className="size-3" /> À reprendre</Badge>
                  ) : <SimulatedTag />}
                </div>
                <h2 className="text-lg font-semibold leading-snug">{s.title}</h2>
                <p className="text-sm leading-relaxed text-ink-muted"><span className="text-ink-faint">Objectif de l’attaquant :</span> {s.attackerGoal}</p>
                <div className="mt-auto flex items-center justify-between pt-1 text-xs text-ink-faint">
                  {r ? <span className="tabular">Détection {r.best.detection}/3 · Prévention {r.best.prevention}/3 · Impact contenu {r.best.impact}/3</span> : <span>Non joué</span>}
                  <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
};
