/**
 * Couche de persistance locale.
 * - IndexedDB (via idb) pour les données structurées ;
 * - repli automatique vers localStorage puis mémoire si IndexedDB est indisponible
 *   (navigation privée ancienne, stockage bloqué) — le mode actif est affiché dans l'interface ;
 * - écritures regroupées (debounce) et vidées à la fermeture de la page.
 */
import { openDB, type IDBPDatabase } from 'idb';
import type { StateStorage } from 'zustand/middleware';
import { create } from 'zustand';

export type StorageMode = 'indexeddb' | 'localstorage' | 'memory';

type PersistStatus = { mode: StorageMode; hydrated: boolean; error?: string; lastSavedAt?: string };

export const usePersistStatus = create<PersistStatus>(() => ({ mode: 'indexeddb', hydrated: false }));

const DB_NAME = 'proj-hack';
const STORE = 'kv';

let dbPromise: Promise<IDBPDatabase> | null = null;
const memory = new Map<string, string>();

const getDb = () => {
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, 1, {
      upgrade(db) {
        if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE);
      },
    });
  }
  return dbPromise;
};

const localAvailable = () => {
  try {
    const k = '__ph_test__';
    localStorage.setItem(k, '1');
    localStorage.removeItem(k);
    return true;
  } catch {
    return false;
  }
};

const setMode = (mode: StorageMode, error?: string) => usePersistStatus.setState({ mode, error });

const fallbackGet = (name: string): string | null => {
  if (localAvailable()) {
    setMode('localstorage', 'IndexedDB indisponible : sauvegarde dans localStorage.');
    return localStorage.getItem(name);
  }
  setMode('memory', 'Stockage local bloqué : la progression sera perdue à la fermeture.');
  return memory.get(name) ?? null;
};

const fallbackSet = (name: string, value: string) => {
  const { mode } = usePersistStatus.getState();
  if (mode === 'localstorage') {
    try {
      localStorage.setItem(name, value);
      return;
    } catch {
      setMode('memory', 'Quota de stockage atteint : sauvegarde en mémoire uniquement.');
    }
  }
  memory.set(name, value);
};

const pending = new Map<string, string>();
let timer: ReturnType<typeof setTimeout> | null = null;

const flush = async () => {
  timer = null;
  const entries = [...pending.entries()];
  pending.clear();
  for (const [name, value] of entries) {
    if (usePersistStatus.getState().mode !== 'indexeddb') {
      fallbackSet(name, value);
      continue;
    }
    try {
      const db = await getDb();
      await db.put(STORE, value, name);
    } catch {
      setMode(localAvailable() ? 'localstorage' : 'memory', 'Écriture IndexedDB impossible : repli activé.');
      fallbackSet(name, value);
    }
  }
  usePersistStatus.setState({ lastSavedAt: new Date().toISOString() });
};

if (typeof window !== 'undefined') {
  const flushNow = () => {
    if (pending.size) void flush();
  };
  window.addEventListener('pagehide', flushNow);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flushNow();
  });
}

export const idbStorage: StateStorage = {
  getItem: async (name) => {
    if (typeof indexedDB === 'undefined') return fallbackGet(name);
    try {
      const db = await getDb();
      const value = (await db.get(STORE, name)) as string | undefined;
      setMode('indexeddb');
      return value ?? null;
    } catch {
      return fallbackGet(name);
    }
  },
  setItem: (name, value) => {
    pending.set(name, value);
    if (!timer) timer = setTimeout(() => void flush(), 400);
  },
  removeItem: async (name) => {
    pending.delete(name);
    memory.delete(name);
    try {
      localStorage.removeItem(name);
    } catch {
      /* ignoré */
    }
    try {
      const db = await getDb();
      await db.delete(STORE, name);
    } catch {
      /* ignoré */
    }
  },
};

/** Pour les tests : force l'écriture immédiate. */
export const flushStorage = () => flush();
