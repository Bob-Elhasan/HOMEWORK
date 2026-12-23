import { useSyncExternalStore } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

/** One small file kept on the phone. `parse` must turn anything, even a damaged file, into a usable value. */
export function savedFile<T>(key: string, empty: T, parse: (text: string | null) => T) {
  let value = empty;
  let canSave = false;
  let writes: Promise<unknown> = Promise.resolve();
  const listeners = new Set<() => void>();

  const get = () => value;
  const subscribe = (l: () => void) => {
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  };
  const update = (change: (v: T) => T) => {
    const next = change(value);
    if (next === value) return;
    value = next;
    listeners.forEach((l) => l());
    if (!canSave) return;
    // One write at a time, so an older save never lands last. A failed write is
    // made good by the next one.
    writes = writes.then(() => AsyncStorage.setItem(key, JSON.stringify(next))).catch(() => {});
  };

  return {
    get,
    update,
    use: () => useSyncExternalStore(subscribe, get, get),
    /** Reads the file once, before any screen shows. */
    load: async () => {
      try {
        value = parse(await AsyncStorage.getItem(key));
        canSave = true;
      } catch {
        // Storage can't be read. The app still works, but we don't write over a
        // file we couldn't see.
      }
    },
    /** Removes the file itself, even if it could not be read. */
    erase: () => {
      update(() => empty);
      writes = writes.then(() => AsyncStorage.removeItem(key)).catch(() => {});
    },
  };
}
