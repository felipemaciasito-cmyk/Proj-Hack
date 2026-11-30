import type { MatrixConstraint, WrittenField } from '@/content/types';

const normalize = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

export type FieldCheck = { fieldId: string; ok: boolean; messages: string[] };

/** Vérification par règles d'une réponse rédigée : longueur et notions clés. Ne juge pas la qualité. */
export const checkWritten = (fields: WrittenField[], values: Record<string, string>): FieldCheck[] =>
  fields.map((f) => {
    const v = (values[f.id] ?? '').trim();
    const messages: string[] = [];
    if (v.length < f.minLength) messages.push(`Développe un peu (${v.length}/${f.minLength} caractères).`);
    for (const group of f.mustMention ?? []) {
      if (!group.any.some((w) => normalize(v).includes(normalize(w)))) messages.push(group.hint);
    }
    return { fieldId: f.id, ok: messages.length === 0, messages };
  });

export const checkMatrix = (constraints: MatrixConstraint[], grid: Record<string, boolean>) =>
  constraints.map((c) => ({ ...c, ok: Boolean(grid[`${c.row}:${c.col}`]) === c.must }));
