import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

/** Préférences simples : localStorage (cf. plan technique). */
export type MotionPref = 'system' | 'reduced' | 'full';
export type EffectsPref = 'auto' | 'full' | 'low' | 'off';
export type TextSize = 'normal' | 'large';

type Preferences = {
  motion: MotionPref;
  effects: EffectsPref;
  textSize: TextSize;
  set: (p: Partial<Pick<Preferences, 'motion' | 'effects' | 'textSize'>>) => void;
};

const safeLocal = createJSONStorage(() => {
  try {
    localStorage.setItem('__ph__', '1');
    localStorage.removeItem('__ph__');
    return localStorage;
  } catch {
    const m = new Map<string, string>();
    return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) };
  }
});

export const usePreferences = create<Preferences>()(
  persist(
    (set) => ({ motion: 'system', effects: 'auto', textSize: 'normal', set: (p) => set(p) }),
    { name: 'proj-hack-preferences', version: 1, storage: safeLocal, partialize: ({ motion, effects, textSize }) => ({ motion, effects, textSize }) },
  ),
);

export const prefersReducedMotion = (pref: MotionPref): boolean => {
  if (pref === 'reduced') return true;
  if (pref === 'full') return false;
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
};
