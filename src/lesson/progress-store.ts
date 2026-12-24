import { useSyncExternalStore } from 'react';
import { savedFile } from '../lib/saved';
import { EMPTY, parseProgress } from './progress';

const file = savedFile('progress', EMPTY, parseProgress);

export const loadProgress = file.load;
export const getProgress = file.get;
export const updateProgress = file.update;
export const eraseProgress = file.erase;
export const useProgress = file.use;

let daysAhead = 0;
const listeners = new Set<() => void>();
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};

/** For trying out reviews without waiting. Forgotten when the app closes. */
export function skipDays(n: number): void {
  daysAhead += n;
  listeners.forEach((l) => l());
}

export const useToday = () => useSyncExternalStore(subscribe, today, today);

/** Today on this phone, as YYYY-MM-DD. */
export function today(): string {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
}
