// A short code for exactly what a lesson says. Change one word and the code
// changes, so a signature or a lifted hold only counts for the version that was
// read. It notices changes. It is not a lock against someone who wants to cheat.

/** What says who read the lesson is not part of what was read. */
const NOT_CONTENT = new Set(['status', 'teacher_review']);

/** JSON with every key in a fixed order, so spacing and the order of keys don't matter. The order of a list does. */
function plain(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(plain).join(',')}]`;
  if (typeof v !== 'object' || v === null) return JSON.stringify(v) ?? 'null';
  const o = v as Record<string, unknown>;
  const keys = Object.keys(o).filter((k) => o[k] !== undefined).sort();
  return `{${keys.map((k) => `${JSON.stringify(k)}:${plain(o[k])}`).join(',')}}`;
}

/** Two 32-bit sums that stir each letter in a different way, as 16 letters and digits. */
function hash(text: string): string {
  let a = 0xdeadbeef;
  let b = 0x41c6ce57;
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    a = Math.imul(a ^ c, 2654435761);
    b = Math.imul(b ^ c, 1597334677);
  }
  const mix = (x: number, y: number) => Math.imul(x ^ (x >>> 16), 2246822507) ^ Math.imul(y ^ (y >>> 13), 3266489909);
  const [x, y] = [mix(a, b), mix(b, a)];
  return [x, y].map((n) => (n >>> 0).toString(16).padStart(8, '0')).join('');
}

/** The same on a computer and on a phone, for the same content. */
export function fingerprint(lesson: object): string {
  return hash(plain(Object.fromEntries(Object.entries(lesson).filter(([k]) => !NOT_CONTENT.has(k)))));
}

const known = new WeakMap<object, string>();
/** The same, worked out once. For the app's own lessons, which never change while it runs. */
export function knownFingerprint(lesson: object): string {
  let is = known.get(lesson);
  if (is === undefined) known.set(lesson, (is = fingerprint(lesson)));
  return is;
}
