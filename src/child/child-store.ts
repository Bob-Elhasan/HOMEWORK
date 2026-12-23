import { savedFile } from '../lib/saved';
import { mic } from '../voice/mic';
import { parseChild, type Child } from './child';

const file = savedFile<Child | null>('child', null, parseChild);

// The microphone follows the parent's choice. No child, no microphone.
const setMic = () => {
  const voice = file.get()?.voice;
  if (mic.get().allowed !== voice) mic.setAllowed(voice);
};

export const loadChild = () => file.load().then(setMic);
export const getChild = file.get;
export const updateChild = (change: (c: Child) => Child) => {
  file.update((c) => c && change(c));
  setMic();
};
export const saveChild = (child: Child) => {
  file.update(() => child);
  setMic();
};
export const eraseChild = () => {
  file.erase();
  setMic();
};
export const useChild = file.use;
