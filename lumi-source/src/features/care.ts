/**
 * Gentle gamification: a calm plant that grows with self-care.
 * It counts the total number of days you looked after yourself, so it only ever
 * grows. A missed day pauses it; nothing is ever taken away.
 */
import { useBody } from '@/store/body';
import { useHabits } from '@/store/habits';
import type { MoodEntry } from '@/store/types';
import { useWellbeing } from '@/store/wellbeing';
import { addDaysToKey, dateKey } from '@/utils/time';

export type PlantStage = { level: number; icon: string; key: string; next: number | null };

/** Care days needed for each stage. */
const STAGES: { min: number; icon: string; key: string }[] = [
  { min: 0, icon: 'seed-outline', key: 'seed' },
  { min: 1, icon: 'sprout-outline', key: 'sprout' },
  { min: 3, icon: 'sprout', key: 'seedling' },
  { min: 7, icon: 'flower-tulip-outline', key: 'bud' },
  { min: 14, icon: 'flower-tulip', key: 'flower' },
  { min: 30, icon: 'tree', key: 'tree' },
];

export function plantStage(careDays: number): PlantStage {
  let level = 0;
  STAGES.forEach((s, i) => {
    if (careDays >= s.min) level = i;
  });
  const next = level + 1 < STAGES.length ? STAGES[level + 1].min : null;
  return { level, icon: STAGES[level].icon, key: STAGES[level].key, next };
}

/** Every day with at least one act of self-care: a check-in, exercise, journal entry, eye or stretch break, or finished focus. */
export function careDays(): Set<string> {
  const days = new Set<string>();
  const w = useWellbeing.getState();
  w.moods.forEach((m) => days.add(dateKey(m.at)));
  w.exercises.forEach((e) => days.add(dateKey(e.at)));
  w.journal.forEach((j) => days.add(dateKey(j.at)));
  useBody.getState().days.forEach((d) => {
    if (d.eye > 0 || d.stretch > 0 || d.move > 0) days.add(d.date);
  });
  useHabits.getState().focusSessions.forEach((f) => {
    if (f.completed) days.add(dateKey(f.startedAt));
  });
  return days;
}

/** Days in a row with a mood check-in, ending today. */
export function checkinStreak(moods: MoodEntry[], today = dateKey()): number {
  const days = new Set(moods.filter((m) => m.context === 'general').map((m) => dateKey(m.at)));
  let n = 0;
  let d = today;
  while (days.has(d)) {
    n += 1;
    d = addDaysToKey(d, -1);
  }
  return n;
}
