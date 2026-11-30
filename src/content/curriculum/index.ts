import type { Day, Exercise } from '../types';
import { DAY_01, DAY_02, DAY_03, DAY_04 } from './days-01-04';
import { DAY_05, DAY_06, DAY_07, DAY_08 } from './days-05-08';
import { DAY_09, DAY_10, DAY_11, DAY_12 } from './days-09-12';

export const CURRICULUM: Day[] = [DAY_01, DAY_02, DAY_03, DAY_04, DAY_05, DAY_06, DAY_07, DAY_08, DAY_09, DAY_10, DAY_11, DAY_12];

export const getDay = (id: string): Day | undefined => CURRICULUM.find((d) => d.id === id);

/** Seuil de réussite du quiz de fin de journée. */
export const QUIZ_PASS_RATIO = 0.7;

export const dayExercises = (day: Day): Exercise[] => [day.guided, day.autonomous];

export const ALL_EXERCISES: { day: Day; exercise: Exercise }[] = CURRICULUM.flatMap((day) =>
  dayExercises(day).map((exercise) => ({ day, exercise })),
);
