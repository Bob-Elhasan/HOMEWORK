import { OWN_ADDRESS } from '../lib/build';
import { recognizer as claude } from './recognizer-claude';
import { recognizer as page } from './recognizer-page';

/** Inside Claude, Claude's dictation. At the app's own web address, the page listens by itself. */
export const recognizer = OWN_ADDRESS ? page : claude;
