import { setAppLanguage } from '../lib/i18n';
import { savedFile } from '../lib/saved';
import { mic } from '../voice/mic';
import { parseChild, type Child } from './child';

const file = savedFile<Child | null>('child', null, parseChild);

// The microphone follows the parent's choice. No child, no microphone. The app's
// language follows too, and stays as it was once a child is erased.
const follow = () => {
  const child = file.get();
  if (mic.get().allowed !== child?.voice) mic.setAllowed(child?.voice);
  if (child) setAppLanguage(child.lang);
};

export const loadChild = () => file.load().then(follow);
export const getChild = file.get;
export const updateChild = (change: (c: Child) => Child) => {
  file.update((c) => c && change(c));
  follow();
};
export const saveChild = (child: Child) => {
  file.update(() => child);
  follow();
};
export const eraseChild = () => {
  file.erase();
  follow();
};
export const useChild = file.use;
