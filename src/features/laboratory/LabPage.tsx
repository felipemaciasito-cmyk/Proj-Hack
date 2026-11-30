import { Link, useParams } from 'react-router';
import { ArrowRight, Bot, Braces, CheckCircle2, Code2, Globe } from 'lucide-react';
import { cn } from '@/lib/cn';
import { useShallowProgress } from '@/store/useShallowProgress';
import { PageHeader, SimulatedTag } from '@/components/ui/primitives';
import { JsPlayground } from './JsPlayground';
import { JsonInspector } from './JsonInspector';
import { ApiWorkbench } from './ApiWorkbench';
import { AgentBuilder } from './AgentBuilder';
import type { LabTaskId } from '@/content/types';

const TOOLS = [
  { id: 'js', title: 'JavaScript Playground', icon: Code2, text: 'Variables, fonctions, conditions, boucles, objets. Exécution dans un interpréteur isolé.', tasks: [] as LabTaskId[] },
  { id: 'json', title: 'JSON Inspector', icon: Braces, text: 'Validation avec ligne/colonne et explications, arbre de lecture, appel d’outil validé.', tasks: ['json-toolcall'] as LabTaskId[] },
  { id: 'api', title: 'API Workbench', icon: Globe, text: 'Requêtes GET/POST vers une API mock locale : statuts, headers fictifs, corps JSON, latence simulée.', tasks: ['api-get', 'api-post'] as LabTaskId[] },
  { id: 'agent', title: 'Agent Builder & Trace', icon: Bot, text: 'Rôle, instructions, outils autorisés, limites, mémoire. Chaque étape est tracée.', tasks: ['agent-ag01', 'agent-ag02', 'agent-ag03'] as LabTaskId[] },
] as const;

export const LabPage = () => {
  const { tool } = useParams();
  const data = useShallowProgress();
  const active = TOOLS.find((t) => t.id === tool);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Laboratory"
        title={active ? active.title : 'Ateliers pratiques'}
        description={
          <span className="flex flex-wrap items-center gap-2">
            Tous les outils sont locaux et simulés : aucune requête réseau, aucune clé réelle. <SimulatedTag>Mode local</SimulatedTag>
          </span>
        }
      />

      <nav aria-label="Ateliers" className={cn('grid gap-3', active ? 'grid-cols-2 sm:grid-cols-4' : 'md:grid-cols-2')}>
        {TOOLS.map((t) => {
          const done = t.tasks.filter((task) => data.labs[task]).length;
          const current = t.id === tool;
          return (
            <Link
              key={t.id}
              to={`/lab/${t.id}`}
              aria-current={current ? 'page' : undefined}
              className={cn(
                'group panel flex transition-colors hover:border-line/[0.16]',
                active ? 'min-h-[56px] items-center gap-2.5 px-3.5 py-2' : 'flex-col gap-3 p-5',
                current && 'border-accent/40 bg-accent/[0.05]',
              )}
            >
              <div className="flex items-center gap-3">
                <t.icon className={cn('size-5 shrink-0', current ? 'text-accent' : 'text-ink-muted')} aria-hidden />
                <span className={cn('font-medium', active ? 'text-sm' : 'text-base')}>{active ? t.title.split(' ')[0] : t.title}</span>
              </div>
              {!active ? (
                <>
                  <p className="text-sm leading-relaxed text-ink-muted">{t.text}</p>
                  <div className="mt-auto flex items-center justify-between text-xs">
                    <span className="flex items-center gap-1.5 text-ink-faint">
                      {t.tasks.length ? <><CheckCircle2 className={cn('size-3.5', done === t.tasks.length ? 'text-ok' : '')} aria-hidden /> Missions {done}/{t.tasks.length}</> : 'Bac à sable libre + défi JS-02'}
                    </span>
                    <ArrowRight className="size-4 text-ink-faint transition-transform group-hover:translate-x-0.5" aria-hidden />
                  </div>
                </>
              ) : null}
            </Link>
          );
        })}
      </nav>

      {tool === 'js' ? <JsPlayground /> : null}
      {tool === 'json' ? <JsonInspector /> : null}
      {tool === 'api' ? <ApiWorkbench /> : null}
      {tool === 'agent' ? <AgentBuilder /> : null}
      {tool && !active ? <p className="text-sm text-ink-muted">Atelier inconnu. Choisis un atelier ci-dessus.</p> : null}
    </div>
  );
};
