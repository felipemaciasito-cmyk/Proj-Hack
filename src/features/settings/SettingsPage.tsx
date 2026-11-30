import { useRef, useState } from 'react';
import { Download, RotateCcw, Upload } from 'lucide-react';
import { usePreferences, type EffectsPref, type MotionPref, type TextSize } from '@/store/preferences';
import { getProgressData, useProgress } from '@/store/progress';
import { usePersistStatus } from '@/lib/persistence/storage';
import { buildExport, parseImport } from '@/lib/persistence/exportImport';
import { Button, PageHeader, SectionTitle } from '@/components/ui/primitives';
import { ConfirmDialog, InlineFeedback, toast } from '@/components/feedback/feedback';
import { cn } from '@/lib/cn';
import { formatDate } from '@/lib/time';

const Segmented = <T extends string>({ label, value, options, onChange }: { label: string; value: T; options: { id: T; label: string }[]; onChange: (v: T) => void }) => (
  <div>
    <p className="mb-2 text-sm font-medium">{label}</p>
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-1 rounded-xl border border-line/[0.08] bg-surface-2/50 p-1">
      {options.map((o) => (
        <button key={o.id} role="radio" aria-checked={value === o.id} onClick={() => onChange(o.id)} className={cn('h-10 flex-1 rounded-lg px-3 text-sm transition-colors', value === o.id ? 'bg-surface-3 text-ink' : 'text-ink-muted hover:text-ink')}>
          {o.label}
        </button>
      ))}
    </div>
  </div>
);

export const SettingsPage = () => {
  const prefs = usePreferences();
  const { mode, error, lastSavedAt } = usePersistStatus();
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetText, setResetText] = useState('');
  const [pendingImport, setPendingImport] = useState<ReturnType<typeof parseImport> | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const exportData = () => {
    const file = buildExport(getProgressData(), { motion: prefs.motion, effects: prefs.effects, textSize: prefs.textSize });
    const blob = new Blob([JSON.stringify(file, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `proj-hack-progression-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast('ok', 'Export téléchargé');
  };

  const onFile = async (f: File | undefined) => {
    if (!f) return;
    if (f.size > 5_000_000) {
      setPendingImport({ ok: false, error: 'Fichier trop volumineux (5 Mo max).' });
      return;
    }
    setPendingImport(parseImport(await f.text()));
    if (fileRef.current) fileRef.current.value = '';
  };

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Paramètres" title="Affichage et données" description="Tout est stocké dans ce navigateur. Aucun compte, aucun serveur, aucune clé API." />

      <section className="panel space-y-5 p-5 sm:p-6" aria-labelledby="display">
        <h2 id="display" className="font-semibold">Affichage</h2>
        <Segmented<MotionPref> label="Animations" value={prefs.motion} onChange={(v) => prefs.set({ motion: v })} options={[{ id: 'system', label: 'Selon le système' }, { id: 'reduced', label: 'Réduites' }, { id: 'full', label: 'Complètes' }]} />
        <Segmented<EffectsPref> label="Effets 3D (Tour de contrôle)" value={prefs.effects} onChange={(v) => prefs.set({ effects: v })} options={[{ id: 'auto', label: 'Auto' }, { id: 'full', label: 'Complets' }, { id: 'low', label: 'Légers' }, { id: 'off', label: 'Plan 2D' }]} />
        <Segmented<TextSize> label="Taille du texte" value={prefs.textSize} onChange={(v) => prefs.set({ textSize: v })} options={[{ id: 'normal', label: 'Normale' }, { id: 'large', label: 'Grande' }]} />
        <p className="text-xs text-ink-faint">« Auto » passe en mode léger sur les appareils modestes ou en mode économie de données. Le plan 2D est aussi utilisé quand WebGL est indisponible.</p>
      </section>

      <section className="panel space-y-4 p-5 sm:p-6" aria-labelledby="data">
        <h2 id="data" className="font-semibold">Données locales</h2>
        <InlineFeedback tone={mode === 'indexeddb' ? 'ok' : 'warn'} title={mode === 'indexeddb' ? 'Sauvegarde automatique active (IndexedDB)' : mode === 'localstorage' ? 'Sauvegarde réduite (localStorage)' : 'Sauvegarde indisponible (mémoire seulement)'}>
          {error ?? 'Progression, réponses, scores et sessions sont enregistrés après chaque action importante.'} {lastSavedAt ? `Dernier enregistrement : ${formatDate(lastSavedAt)}.` : ''}
          {mode !== 'indexeddb' ? ' Exporte régulièrement ta progression.' : ''}
        </InlineFeedback>
        <p className="text-sm text-ink-muted">Sur iPad, Safari peut effacer les données d’un site non visité pendant plusieurs semaines. L’export JSON est ta copie de sécurité.</p>
        <div className="flex flex-wrap gap-2">
          <Button onClick={exportData}><Download className="size-4" /> Exporter (JSON)</Button>
          <Button onClick={() => fileRef.current?.click()}><Upload className="size-4" /> Importer…</Button>
          <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
        </div>
        {pendingImport && !pendingImport.ok ? <InlineFeedback tone="error" title="Import refusé">{pendingImport.error}</InlineFeedback> : null}
      </section>

      <section className="panel space-y-3 border-danger/20 p-5 sm:p-6" aria-labelledby="reset">
        <SectionTitle>Zone sensible</SectionTitle>
        <h2 id="reset" className="font-semibold">Remise à zéro</h2>
        <p className="text-sm text-ink-muted">Efface toute la progression, les réponses, les agents sauvegardés et l’historique des simulations de ce navigateur. Les préférences d’affichage sont conservées.</p>
        <Button variant="danger" onClick={() => setConfirmReset(true)}><RotateCcw className="size-4" /> Tout réinitialiser…</Button>
      </section>

      <ConfirmDialog
        open={Boolean(pendingImport?.ok)}
        title="Remplacer ta progression ?"
        confirmLabel="Importer"
        onCancel={() => setPendingImport(null)}
        onConfirm={() => {
          if (pendingImport?.ok) {
            useProgress.getState().replaceAll(pendingImport.file.data);
            toast('ok', 'Progression importée');
          }
          setPendingImport(null);
        }}
      >
        {pendingImport?.ok ? `Sauvegarde du ${formatDate(pendingImport.file.exportedAt)}. La progression actuelle de ce navigateur sera remplacée.` : null}
      </ConfirmDialog>

      <ConfirmDialog
        open={confirmReset}
        title="Effacer toute la progression ?"
        danger
        confirmLabel="Effacer définitivement"
        onCancel={() => { setConfirmReset(false); setResetText(''); }}
        onConfirm={() => {
          if (resetText.trim().toUpperCase() !== 'EFFACER') {
            toast('warn', 'Tape EFFACER pour confirmer');
            return;
          }
          useProgress.getState().resetAll();
          setConfirmReset(false);
          setResetText('');
          toast('ok', 'Progression réinitialisée');
        }}
      >
        <span className="block">Action irréversible. Pense à exporter d’abord. Tape <span className="font-mono text-ink">EFFACER</span> pour confirmer :</span>
        <input value={resetText} onChange={(e) => setResetText(e.target.value)} aria-label="Confirmation" autoCapitalize="characters" className="mt-3 h-11 w-full rounded-lg border border-line/[0.12] bg-surface-2 px-3 font-mono text-ink outline-none focus:border-danger/50" />
      </ConfirmDialog>
    </div>
  );
};
