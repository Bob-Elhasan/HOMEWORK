import { savedFile } from '../lib/saved';
import { parseChild, type Child } from './child';

const file = savedFile<Child | null>('child', null, parseChild);

export const loadChild = file.load;
export const getChild = file.get;
export const saveChild = (child: Child) => file.update(() => child);
export const updateChild = (change: (c: Child) => Child) => file.update((c) => c && change(c));
export const eraseChild = file.erase;
export const useChild = file.use;
