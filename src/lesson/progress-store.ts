import { useSyncExternalStore } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { EMPTY, parseProgress, type Progress } from './progress';

const KEY = 'progress';

let progress = EMPTY;
let canSave = false;
let writes: Promise<unknown> = Promise.resolve();
const listeners = new Set<() => void>();

/** Reads the saved file once, before any screen shows. */
export async function loadProgress(): Promise<void> {
  try {
    progress = parseProgress(await AsyncStorage.getItem(KEY));
    canSave = true;
  } catch {
    // Storage can't be read. The app still works, but we don't write over a
    // file we couldn't see.
  }
}

export const getProgress = () => progress;

export function updateProgress(change: (p: Progress) => Progress): void {
  const next = change(progress);
  if (next === progress) return;
  progress = next;
  listeners.forEach((l) => l());
  if (!canSave) return;
  // One write at a time, so an older save never lands last. A failed write is
  // made good by the next one.
  writes = writes.then(() => AsyncStorage.setItem(KEY, JSON.stringify(next))).catch(() => {});
}

/** Removes the file itself, even if it could not be read. */
export function eraseProgress(): void {
  updateProgress(() => EMPTY);
  writes = writes.then(() => AsyncStorage.removeItem(KEY)).catch(() => {});
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};

export const useProgress = () => useSyncExternalStore(subscribe, getProgress, getProgress);

let daysAhead = 0;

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
