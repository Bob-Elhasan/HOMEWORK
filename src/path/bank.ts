import mathNumber from '../../content/placement/american-math-number.json';
import type { CheckItem } from './check.ts';

/** Questions for the starting-level check. Never used in lessons. */
export const CHECK_ITEMS = mathNumber.items as CheckItem[];
