import { OWN_ADDRESS } from '../lib/build';
import { speaker as claude } from './speaker-claude';
import { speaker as page } from './speaker-page';

/** Inside Claude, Claude's voice. At the app's own web address, the device's own. */
export const speaker = OWN_ADDRESS ? page : claude;
