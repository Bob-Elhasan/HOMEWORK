import { useSyncExternalStore } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createMic } from './mic-core';
import { recognizer } from './recognizer';

const KEY = 'voice-allowed';

/** The app's only microphone. `mic.setAllowed(yes)` is the parent's switch. */
export const mic = createMic(recognizer, (allowed) => {
  AsyncStorage.setItem(KEY, allowed ? 'yes' : 'no').catch(() => {});
});

/** Reads the parent's choice, before any screen shows. Unreadable means off. */
export async function loadMic(): Promise<void> {
  const saved = await AsyncStorage.getItem(KEY).catch(() => null);
  mic.restore(saved === null ? undefined : saved === 'yes');
  void mic.checkSupport();
}

export const useMic = () => useSyncExternalStore(mic.watch, mic.get, mic.get);
