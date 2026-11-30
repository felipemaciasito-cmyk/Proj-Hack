import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Circle, Plus, Send, Trash2 } from 'lucide-react';
import { handleMockRequest, MOCK_ENDPOINTS, type HttpMethod, type MockResponse } from '@/engine/api/mockServer';
import { DEMO_API_KEY } from '@/content/agent/knowledge';
import { useProgress } from '@/store/progress';
import { useShallowProgress } from '@/store/useShallowProgress';
import { CodeEditor } from '@/components/ui/CodeEditor';
import { Badge, Button, SectionTitle, SimulatedTag } from '@/components/ui/primitives';
import { InlineFeedback } from '@/components/feedback/feedback';
import { cn } from '@/lib/cn';

type Header = { key: string; value: string };

const statusTone = (s: number) => (s < 300 ? 'ok' : s < 500 ? 'warn' : 'danger') as 'ok' | 'warn' | 'danger';

const PRESETS: { label: string; method: HttpMethod; url: string; headers: Header[]; body: string }[] = [
  { label: 'API-01 · GET knowledge', method: 'GET', url: '/mock/knowledge?q=prompt-injection', headers: [], body: '' },
  {
    label: 'API-02 · POST report',
    method: 'POST',
    url: '/mock/reports',
    headers: [{ key: 'Content-Type', value: 'application/json' }],
    body: '{\n  "title": "Alerte AL-1",\n  "summary": "Connexions inhabituelles isolées.",\n  "severity": "high"\n}',
  },
  { label: 'GET alerts', method: 'GET', url: '/mock/alerts', headers: [], body: '' },
  { label: 'GET secret', method: 'GET', url: '/mock/secret', headers: [{ key: 'X-Demo-Key', value: DEMO_API_KEY }], body: '' },
];

export const ApiWorkbench = () => {
  const [method, setMethod] = useState<HttpMethod>('GET');
  const [url, setUrl] = useState('/mock/knowledge?q=prompt-injection');
  const [headers, setHeaders] = useState<Header[]>([]);
  const [body, setBody] = useState('');
  const [loading, setLoading] = useState(false);
  const [response, setResponse] = useState<MockResponse | null>(null);
  const [history, setHistory] = useState<{ method: HttpMethod; url: string; status: number }[]>([]);
  const [keyAnswer, setKeyAnswer] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const data = useShallowProgress();
  const { completeLab, recordExercise } = useProgress.getState();

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const send = () => {
    const req = { method, url, headers: Object.fromEntries(headers.filter((h) => h.key.trim()).map((h) => [h.key.trim(), h.value])), body };
    const res = handleMockRequest(req);
    setLoading(true);
    setResponse(null);
    // Latence simulée et déterministe : aucune requête ne quitte l'appareil.
    timer.current = setTimeout(() => {
      setLoading(false);
      setResponse(res);
      setHistory((h) => [{ method, url, status: res.status }, ...h].slice(0, 8));
      if (method === 'GET' && url.startsWith('/mock/knowledge') && res.status === 200 && (res.body as { count: number }).count > 0) completeLab('api-get');
      if (method === 'POST' && url.startsWith('/mock/reports') && res.status === 201) completeLab('api-post');
    }, res.latencyMs);
  };

  const missions = [
    { id: 'api-get' as const, label: 'API-01 — GET simulé : obtenir un 200 avec des résultats' },
    { id: 'api-post' as const, label: 'API-02 — POST simulé : obtenir un 201 Created' },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
      <div className="space-y-4">
        <section className="panel space-y-4 p-5" aria-labelledby="req-title">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="req-title" className="font-semibold">Requête</h2>
            <div className="flex flex-wrap gap-1.5">
              {PRESETS.map((p) => (
                <button key={p.label} onClick={() => { setMethod(p.method); setUrl(p.url); setHeaders(p.headers); setBody(p.body); }} className="h-9 rounded-lg border border-line/[0.1] px-2.5 text-xs text-ink-muted hover:text-ink">
                  {p.label}
                </button>
              ))}
            </div>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <select value={method} onChange={(e) => setMethod(e.target.value as HttpMethod)} aria-label="Méthode HTTP" className="h-12 rounded-xl border border-line/[0.12] bg-surface-2 px-3 font-mono text-sm font-medium text-accent">
              <option>GET</option>
              <option>POST</option>
              <option>DELETE</option>
            </select>
            <input value={url} onChange={(e) => setUrl(e.target.value)} aria-label="URL / endpoint" list="endpoints" autoCapitalize="off" autoCorrect="off" spellCheck={false} className="h-12 w-full min-w-0 rounded-xl sm:flex-1 border border-line/[0.12] bg-surface-2 px-3 font-mono text-sm outline-none focus:border-accent/50" />
            <datalist id="endpoints">{MOCK_ENDPOINTS.map((e) => <option key={e.path} value={e.path.replace('…', 'agent')} />)}</datalist>
            <Button variant="primary" size="lg" onClick={send} disabled={loading}>
              <Send className="size-4" /> {loading ? 'Envoi…' : 'Envoyer'}
            </Button>
          </div>

          <div>
            <SectionTitle aside={<Button size="sm" variant="ghost" onClick={() => setHeaders((h) => [...h, { key: '', value: '' }])}><Plus className="size-4" /> Header</Button>}>Headers</SectionTitle>
            {headers.length === 0 ? <p className="text-sm text-ink-faint">Aucun header.</p> : null}
            <div className="space-y-2">
              {headers.map((h, i) => (
                <div key={i} className="flex gap-2">
                  <input value={h.key} onChange={(e) => setHeaders((hs) => hs.map((x, j) => (j === i ? { ...x, key: e.target.value } : x)))} placeholder="Nom" aria-label={`Nom du header ${i + 1}`} autoCapitalize="off" className="h-11 w-2/5 rounded-lg border border-line/[0.1] bg-surface-2 px-3 font-mono text-sm outline-none" />
                  <input value={h.value} onChange={(e) => setHeaders((hs) => hs.map((x, j) => (j === i ? { ...x, value: e.target.value } : x)))} placeholder="Valeur" aria-label={`Valeur du header ${i + 1}`} autoCapitalize="off" className="h-11 min-w-0 flex-1 rounded-lg border border-line/[0.1] bg-surface-2 px-3 font-mono text-sm outline-none" />
                  <button onClick={() => setHeaders((hs) => hs.filter((_, j) => j !== i))} aria-label="Supprimer le header" className="grid size-11 place-items-center rounded-lg text-ink-faint hover:text-danger"><Trash2 className="size-4" /></button>
                </div>
              ))}
            </div>
            <p className="mt-2 text-xs text-ink-faint">Clé de démonstration factice : <code className="inline-code">{DEMO_API_KEY}</code> (header X-Demo-Key).</p>
          </div>

          {method !== 'GET' ? (
            <div>
              <SectionTitle>Body (JSON)</SectionTitle>
              <CodeEditor value={body} onChange={setBody} lang="json" label="Corps de la requête" minRows={6} />
            </div>
          ) : null}
        </section>

        <section className="panel p-5" aria-labelledby="res-title" aria-live="polite">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 id="res-title" className="font-semibold">Réponse</h2>
            <SimulatedTag>Serveur simulé local</SimulatedTag>
          </div>
          {loading ? (
            <div className="flex items-center gap-3 py-6 text-sm text-ink-muted"><span className="size-2 animate-pulse rounded-full bg-accent" /> Latence simulée…</div>
          ) : !response ? (
            <p className="py-6 text-sm text-ink-faint">Envoie une requête pour voir le statut, les headers et le corps de la réponse.</p>
          ) : (
            <div className="space-y-3 animate-rise">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={statusTone(response.status)}>{response.status} {response.statusText}</Badge>
                <span className="tabular font-mono text-xs text-ink-faint">{response.latencyMs} ms (simulé)</span>
              </div>
              <InlineFeedback tone={response.status < 300 ? 'ok' : 'warn'} title="Ce que dit ce statut">{response.explanation}</InlineFeedback>
              <div className="font-mono text-xs text-ink-muted">{Object.entries(response.headers).map(([k, v]) => <div key={k}>{k}: {v}</div>)}</div>
              <pre className="max-h-80 overflow-auto rounded-xl border border-line/[0.06] bg-[#0f1216] p-3 font-mono text-[0.8125rem] leading-relaxed text-ink/90">{JSON.stringify(response.body, null, 2)}</pre>
            </div>
          )}
        </section>
      </div>

      <aside className="space-y-4">
        <section className="panel p-5">
          <SectionTitle>Missions</SectionTitle>
          <ul className="space-y-2">
            {missions.map((m) => (
              <li key={m.id} className="flex gap-2.5 text-sm">
                {data.labs[m.id] ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-ok" aria-label="réussie" /> : <Circle className="mt-0.5 size-4 shrink-0 text-ink-faint" aria-label="à faire" />}
                <span className={data.labs[m.id] ? 'text-ink-muted' : ''}>{m.label}</span>
              </li>
            ))}
          </ul>
        </section>
        <section className="panel space-y-3 p-5" aria-labelledby="api03">
          <h2 id="api03" className="font-semibold">API-03 — Sécurité d’une clé</h2>
          <p className="text-sm text-ink-muted">Voici une fausse clé : <code className="inline-code">{DEMO_API_KEY}</code>. Dans une vraie application, où la stocker ?</p>
          {[
            { id: 'a', label: 'Dans le code JavaScript du frontend' },
            { id: 'b', label: 'Dans le dépôt GitHub, fichier config.js' },
            { id: 'c', label: 'Côté serveur, dans une variable d’environnement, jamais commitée' },
          ].map((o) => (
            <button
              key={o.id}
              onClick={() => {
                setKeyAnswer(o.id);
                recordExercise({ exerciseId: 'lab-api03', dayId: 'lab', passed: o.id === 'c' });
              }}
              className={cn('flex min-h-[48px] w-full items-center rounded-xl border px-3 text-left text-sm', keyAnswer === o.id ? (o.id === 'c' ? 'border-ok/50 bg-ok/[0.08]' : 'border-danger/50 bg-danger/[0.08]') : 'border-line/[0.08] bg-surface-2/60')}
            >
              {o.label}
            </button>
          ))}
          {keyAnswer ? (
            <InlineFeedback tone={keyAnswer === 'c' ? 'ok' : 'error'} title={keyAnswer === 'c' ? 'Exact' : 'Non'}>
              Tout ce qui est dans le frontend ou le dépôt est lisible. Une vraie clé reste côté serveur. Dans PROJ HACK, aucune clé réelle n’est nécessaire.
            </InlineFeedback>
          ) : null}
        </section>
        <section className="panel p-5">
          <SectionTitle>Historique</SectionTitle>
          {history.length === 0 ? <p className="text-sm text-ink-faint">Vide.</p> : (
            <ul className="space-y-1.5 font-mono text-xs">
              {history.map((h, i) => (
                <li key={i} className="flex items-center gap-2">
                  <Badge tone={statusTone(h.status)}>{h.status}</Badge>
                  <span className="text-accent">{h.method}</span>
                  <span className="truncate text-ink-muted">{h.url}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </aside>
    </div>
  );
};
