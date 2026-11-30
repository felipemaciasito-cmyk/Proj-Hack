import { SCHEMA_VERSION, type ProgressData } from '@/store/progress';

export const EXPORT_APP_ID = 'proj-hack';

export type ExportFile = {
  app: typeof EXPORT_APP_ID;
  schemaVersion: number;
  exportedAt: string;
  data: ProgressData;
  preferences?: Record<string, unknown>;
};

export const buildExport = (data: ProgressData, preferences?: Record<string, unknown>): ExportFile => ({
  app: EXPORT_APP_ID,
  schemaVersion: SCHEMA_VERSION,
  exportedAt: new Date().toISOString(),
  data,
  preferences,
});

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/** Valide un fichier importé avant de remplacer la progression locale. */
export const parseImport = (text: string): { ok: true; file: ExportFile } | { ok: false; error: string } => {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, error: 'Le fichier n’est pas un JSON valide.' };
  }
  if (!isRecord(raw) || raw.app !== EXPORT_APP_ID) return { ok: false, error: 'Ce fichier ne provient pas de PROJ HACK.' };
  if (typeof raw.schemaVersion !== 'number' || raw.schemaVersion > SCHEMA_VERSION) {
    return { ok: false, error: 'Version de sauvegarde plus récente que cette application : mets l’application à jour.' };
  }
  const d = raw.data;
  if (!isRecord(d)) return { ok: false, error: 'Données manquantes dans le fichier.' };
  const shape: [string, (v: unknown) => boolean][] = [
    ['exercises', isRecord],
    ['quizzes', isRecord],
    ['labs', isRecord],
    ['cyber', isRecord],
    ['lessonsRead', isRecord],
    ['simHistory', Array.isArray],
  ];
  for (const [key, check] of shape) {
    if (d[key] !== undefined && !check(d[key])) return { ok: false, error: `Champ « ${key} » invalide.` };
  }
  return { ok: true, file: raw as unknown as ExportFile };
};
