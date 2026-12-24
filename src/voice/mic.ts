import { useSyncExternalStore } from 'react';
import { createMic } from './mic-core';
import { recognizer } from './recognizer';

/**
 * The app's only microphone. The parent's yes or no is saved with the child
 * (src/child/child-store.ts), which switches this on and off.
 */
export const mic = createMic(recognizer);

export const useMic = () => useSyncExternalStore(mic.watch, mic.get, mic.get);
