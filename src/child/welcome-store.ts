import { savedFile } from '../lib/saved';

// Whether Eko's introduction has been heard on this device. It says nothing
// about anyone: it only keeps the introduction from coming back by itself.
const file = savedFile<boolean>('welcomed', false, (text) => text === 'true');

export const loadWelcomed = file.load;
export const useWelcomed = file.use;
export const setWelcomed = () => file.update(() => true);
