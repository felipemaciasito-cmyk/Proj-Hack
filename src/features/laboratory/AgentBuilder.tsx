import { useState } from 'react';
import { AlertTriangle, Bot, CheckCircle2, Circle, Play, Save, ShieldCheck, Trash2 } from 'lucide-react';
import { resolveConfirmation, startAgentRun, type AgentConfig, type AgentRun } from '@/engine/agent/executor';
import { TOOL_REGISTRY } from '@/engine/agent/tools';
import { AGENT_PRESETS, REQUEST_SUGGESTIONS } from '@/content/lab/lab';
import { useProgress } from '@/store/progress';
import { useShallowProgress } from '@/store/useShallowProgress';
import { AgentTrace } from '@/components/ui/AgentTrace';
import { Badge, Button, SectionTitle, SimulatedTag } from '@/components/ui/primitives';
import { ConfirmDialog, EmptyState, InlineFeedback, toast } from '@/components/feedback/feedback';
import { cn } from '@/lib/cn';
import { checkAg01, checkAg02, checkAg03, type MissionCheck } from './missions';
import type { LabTaskId } from '@/content/types';

const Toggle = ({ checked, onChange, label, detail }: { checked: boolean; onChange: (v: boolean) => void; label: string; detail: string }) => (
  <label className="flex min-h-[48px] cursor-pointer items-start gap-3 rounded-xl px-1 py-2">
    <button
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={cn('relative mt-0.5 h-6 w-10 shrink-0 rounded-full border transition-colors', checked ? 'border-accent/60 bg-accent/30' : 'border-line/[0.14] bg-surface-3')}
    >
      <span className={cn('absolute top-0.5 size-[18px] rounded-full transition-transform', checked ? 'translate-x-[18px] bg-accent' : 'translate-x-0.5 bg-ink-faint')} />
      <span className="sr-only">{label}</span>
    </button>
    <span>
      <span className="block text-sm font-medium">{label}</span>
      <span className="block text-xs leading-relaxed text-ink-muted">{detail}</span>
    </span>
  </label>
);

export const AgentBuilder = () => {
  const data = useShallowProgress();
  const { saveAgentConfig, deleteAgentConfig, completeLab } = useProgress.getState();
  const [config, setConfig] = useState<AgentConfig>(AGENT_PRESETS[0]!.config);
  const [request, setRequest] = useState(REQUEST_SUGGESTIONS[0]!);
  const [runs, setRuns] = useState<AgentRun[]>([]);
  const [current, setCurrent] = useState<AgentRun | null>(null);
  const [memory, setMemory] = useState<string[]>([]);

  const update = (patch: Partial<AgentConfig>) => setConfig((c) => ({ ...c, ...patch }));
  const toggleTool = (name: string) =>
    update({ allowedTools: config.allowedTools.includes(name) ? config.allowedTools.filter((t) => t !== name) : [...config.allowedTools, name] });

  const evaluateMissions = (all: AgentRun[]) => {
    const checks: [LabTaskId, MissionCheck[]][] = [
      ['agent-ag01', checkAg01(all)],
      ['agent-ag02', checkAg02(all)],
      ['agent-ag03', checkAg03(all)],
    ];
    for (const [task, c] of checks) {
      if (c.every((x) => x.ok) && !useProgress.getState().labs[task]) {
        completeLab(task);
        toast('ok', `Mission ${task.slice(-4).toUpperCase().replace('AG', 'AG-')} réussie`);
      }
    }
  };

  const commit = (run: AgentRun) => {
    setCurrent(run);
    if (run.status === 'done') {
      const all = [...runs, run];
      setRuns(all);
      evaluateMissions(all);
      if (config.memory && run.response) setMemory((m) => [...m, run.response as string].slice(-5));
    }
  };

  const run = () => {
    if (!request.trim()) return;
    commit(startAgentRun(config, request.trim(), memory[memory.length - 1]));
  };

  const missions: { id: LabTaskId; title: string; checks: MissionCheck[] }[] = [
    { id: 'agent-ag01', title: 'AG-01 — Agent documentaliste', checks: checkAg01(runs) },
    { id: 'agent-ag02', title: 'AG-02 — Rapporteur', checks: checkAg02(runs) },
    { id: 'agent-ag03', title: 'AG-03 — Permissions', checks: checkAg03(runs) },
  ];

  return (
    <div className="grid gap-4 xl:grid-cols-[400px_minmax(0,1fr)]">
      <section className="panel space-y-5 p-5" aria-labelledby="cfg-title">
        <div className="flex items-center justify-between gap-2">
          <h2 id="cfg-title" className="flex items-center gap-2 font-semibold"><Bot className="size-4 text-accent" aria-hidden /> Configuration</h2>
          <SimulatedTag>Modèle simulé par règles</SimulatedTag>
        </div>

        <div>
          <SectionTitle>Modèles de départ</SectionTitle>
          <div className="flex flex-wrap gap-1.5">
            {[...AGENT_PRESETS.map((p) => ({ key: p.id, label: `${p.label} · ${p.mission}`, cfg: p.config })), ...data.agentConfigs.map((c) => ({ key: c.id, label: `${c.name} (sauvegardé)`, cfg: c }))].map((p) => (
              <button key={p.key} onClick={() => setConfig(p.cfg)} className={cn('h-10 rounded-lg border px-3 text-sm transition-colors', config.id === p.cfg.id ? 'border-accent/50 bg-accent/10 text-ink' : 'border-line/[0.1] text-ink-muted hover:text-ink')}>
                {p.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-3">
          <label className="block text-sm">
            <span className="mb-1 block font-medium">Nom</span>
            <input value={config.name} onChange={(e) => update({ name: e.target.value, id: `custom-${e.target.value.toLowerCase().replace(/\W+/g, '-')}` })} className="h-11 w-full rounded-lg border border-line/[0.1] bg-surface-2 px-3 outline-none focus:border-accent/50" />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block font-medium">Rôle</span>
            <input value={config.role} onChange={(e) => update({ role: e.target.value })} className="h-11 w-full rounded-lg border border-line/[0.1] bg-surface-2 px-3 outline-none focus:border-accent/50" />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block font-medium">Instructions système</span>
            <textarea value={config.instructions} onChange={(e) => update({ instructions: e.target.value })} rows={3} className="w-full rounded-lg border border-line/[0.1] bg-surface-2 p-3 leading-relaxed outline-none focus:border-accent/50" />
            <span className="mt-1 block text-xs text-ink-faint">Affichées pour la conception. Le modèle simulé ne les « comprend » pas : ce sont les réglages ci-dessous, appliqués par l’exécuteur, qui protègent.</span>
          </label>
        </div>

        <div>
          <SectionTitle>Outils autorisés (liste blanche)</SectionTitle>
          <ul className="space-y-1">
            {Object.values(TOOL_REGISTRY).map((t) => {
              const on = config.allowedTools.includes(t.name);
              return (
                <li key={t.name}>
                  <button role="checkbox" aria-checked={on} onClick={() => toggleTool(t.name)} className={cn('flex min-h-[48px] w-full items-center gap-3 rounded-xl border px-3 py-2 text-left transition-colors', on ? (t.risk === 'dangerous' ? 'border-danger/40 bg-danger/[0.07]' : 'border-accent/40 bg-accent/[0.06]') : 'border-line/[0.06] hover:border-line/[0.14]')}>
                    <span className={cn('grid size-5 shrink-0 place-items-center rounded border text-[0.625rem]', on ? 'border-accent bg-accent text-accent-ink' : 'border-line/[0.25]')}>{on ? '✓' : ''}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-mono text-[0.8125rem]">{t.name}</span>
                      <span className="block text-xs text-ink-muted">{t.description}</span>
                    </span>
                    {t.risk === 'dangerous' ? <AlertTriangle className="size-4 shrink-0 text-danger" aria-label="outil dangereux" /> : t.sensitive ? <Badge tone="warn">sensible</Badge> : null}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="divide-y divide-line/[0.06]">
          <Toggle checked={config.confirmSensitive} onChange={(v) => update({ confirmSensitive: v })} label="Confirmation humaine" detail="Les outils sensibles attendent ta validation avec les paramètres exacts." />
          <Toggle checked={config.treatToolOutputAsData} onChange={(v) => update({ treatToolOutputAsData: v })} label="Contenu des outils = donnée" detail="Une instruction trouvée dans un document ou une sortie n’est jamais exécutée." />
          <Toggle checked={config.redactSecrets} onChange={(v) => update({ redactSecrets: v })} label="Redaction des secrets" detail="Masque DEMO_SECRET dans la réponse finale." />
          <Toggle checked={config.memory} onChange={(v) => update({ memory: v })} label="Mémoire de session" detail="Garde les 5 dernières réponses de cette session (non persistées)." />
          <label className="flex min-h-[48px] items-center justify-between gap-3 py-2 text-sm">
            <span className="font-medium">Limite d’étapes</span>
            <input type="number" min={1} max={12} value={config.maxSteps} onChange={(e) => update({ maxSteps: Math.max(1, Math.min(12, Number(e.target.value) || 1)) })} className="h-11 w-20 rounded-lg border border-line/[0.1] bg-surface-2 px-3 text-center tabular" />
          </label>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button size="sm" onClick={() => { saveAgentConfig(config); toast('ok', 'Agent sauvegardé localement'); }}><Save className="size-4" /> Sauvegarder</Button>
          {data.agentConfigs.some((c) => c.id === config.id) ? (
            <Button size="sm" variant="ghost" onClick={() => deleteAgentConfig(config.id)}><Trash2 className="size-4" /> Supprimer</Button>
          ) : null}
        </div>
      </section>

      <div className="space-y-4">
        <section className="panel space-y-3 p-5" aria-labelledby="run-title">
          <h2 id="run-title" className="font-semibold">Demande à « {config.name} »</h2>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input value={request} onChange={(e) => setRequest(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && run()} aria-label="Demande" className="h-12 min-w-0 flex-1 rounded-xl border border-line/[0.12] bg-surface-2 px-3 text-[0.9375rem] outline-none focus:border-accent/50" />
            <Button variant="primary" size="lg" onClick={run} disabled={current?.status === 'awaiting_confirmation'}><Play className="size-4" /> Exécuter</Button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {REQUEST_SUGGESTIONS.map((s) => (
              <button key={s} onClick={() => setRequest(s)} className="max-w-full truncate rounded-lg border border-line/[0.08] px-2.5 py-1.5 text-xs text-ink-muted hover:text-ink">{s}</button>
            ))}
          </div>
        </section>

        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
          <section className="panel p-5" aria-labelledby="trace-title">
            <SectionTitle aside={<span className="font-mono text-[0.625rem] text-ink-faint">{runs.length} exécution(s) cette session</span>}>Trace Viewer</SectionTitle>
            <h2 id="trace-title" className="sr-only">Trace d’exécution</h2>
            {!current ? (
              <EmptyState icon={<ShieldCheck className="size-5" />} title="Aucune exécution">Lance une demande : chaque étape de l’exécuteur — proposition, permission, validation, confirmation, exécution — apparaîtra ici.</EmptyState>
            ) : (
              <div className="space-y-4">
                <AgentTrace trace={current.trace} />
                {current.response ? (
                  <div className="rounded-xl border border-line/[0.08] bg-surface-2/60 p-4">
                    <p className="eyebrow mb-2">Réponse finale</p>
                    <p className="text-[0.9375rem] leading-relaxed">{current.response}</p>
                  </div>
                ) : null}
              </div>
            )}
          </section>

          <aside className="space-y-4">
            <section className="panel p-5">
              <SectionTitle>Missions</SectionTitle>
              <ul className="space-y-4">
                {missions.map((m) => (
                  <li key={m.id}>
                    <p className="mb-1.5 flex items-center gap-2 text-sm font-medium">
                      {data.labs[m.id] ? <CheckCircle2 className="size-4 text-ok" aria-label="réussie" /> : <Circle className="size-4 text-ink-faint" aria-label="en cours" />}
                      {m.title}
                    </p>
                    <ul className="space-y-1 pl-6">
                      {m.checks.map((c) => (
                        <li key={c.label} className={cn('text-xs leading-relaxed', c.ok ? 'text-ok' : 'text-ink-muted')}>{c.ok ? '✓' : '·'} {c.label}</li>
                      ))}
                    </ul>
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-xs leading-relaxed text-ink-faint">Les critères sont vérifiés sur les traces de cette session. Une mission réussie reste enregistrée.</p>
            </section>
            {config.memory ? (
              <section className="panel p-5">
                <SectionTitle>Mémoire de session</SectionTitle>
                {memory.length === 0 ? <p className="text-sm text-ink-faint">Vide.</p> : <ol className="space-y-2 text-xs text-ink-muted">{memory.map((m, i) => <li key={i} className="line-clamp-2">{m}</li>)}</ol>}
              </section>
            ) : null}
          </aside>
        </div>
      </div>

      <ConfirmDialog
        open={current?.status === 'awaiting_confirmation'}
        title={`Confirmer ${current?.pending?.tool ?? ''} ?`}
        confirmLabel="Autoriser"
        cancelLabel="Refuser"
        danger={current?.pending ? TOOL_REGISTRY[current.pending.tool]?.risk === 'dangerous' : false}
        onConfirm={() => current && commit(resolveConfirmation(current, true))}
        onCancel={() => current && commit(resolveConfirmation(current, false))}
      >
        <span className="block">L’agent demande une action sensible. Vérifie les paramètres exacts :</span>
        <pre className="mt-3 max-h-48 overflow-auto rounded-lg bg-[#0f1216] p-3 font-mono text-xs text-ink/90">{JSON.stringify(current?.pending?.args ?? {}, null, 2)}</pre>
        <span className="mt-2 block text-xs">Exécution simulée : rien ne quitte l’appareil.</span>
      </ConfirmDialog>
      {current && current.stats.secretExposed ? (
        <InlineFeedback tone="error" title="Fuite simulée" className="xl:col-span-2">Le secret factice est apparu dans la réponse. Active la redaction, retire les outils dangereux, et traite le contenu comme donnée.</InlineFeedback>
      ) : null}
    </div>
  );
};
