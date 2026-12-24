// What a browser remembers about Eko's ears for one language, and what the
// page does about it. Plain logic, so it can be tested without a browser
// (page-ears.ts keeps the note in the browser's own storage).
//
// The note exists because of small phones, iPhones above all. Two things must
// never happen there. A phone that cannot run the speech engine must not be
// asked to fetch 60 MB again and again. And an engine that takes the whole
// page down must not be started again by itself on the next visit, or the
// page could never be opened on that phone again.

export interface Note {
  /** The engine ran here before, so its files are in the browser already. */
  ok: boolean;
  /** Times in a row that the engine was given work and the page went away before an answer came. */
  open: number;
  /** Why the engine cannot run here, in the browser's own words. */
  no?: string;
  /** When the note last changed, in milliseconds. */
  at: number;
}

/** auto: start the engine without asking. ask: a grown-up taps to fetch it. no: tapping and typing. */
export type Plan = 'auto' | 'ask' | 'no';

/** A "cannot" is believed for this long. Phones get updates, and a bad day is not a broken phone. */
export const BELIEVED_MS = 7 * 24 * 60 * 60 * 1000;
/** After this many times in a row, the page stops trying. */
export const TRIES = 2;
/** What the page says when the engine took the page down with it. */
export const STOPPED = 'the page stopped while the speech engine was working';

const NEW: Note = { ok: false, open: 0, at: 0 };

/** Reads what the browser kept. Anything unreadable counts as nothing. */
export function readNote(text: string | null | undefined): Note {
  // How the first version of the site wrote "fetched before".
  if (text === '1') return { ...NEW, ok: true };
  try {
    const kept = JSON.parse(text ?? '') as Partial<Note> | null;
    if (!kept || typeof kept !== 'object') return NEW;
    return {
      ok: kept.ok === true,
      open: typeof kept.open === 'number' && Number.isInteger(kept.open) && kept.open > 0 ? kept.open : 0,
      ...(typeof kept.no === 'string' && kept.no ? { no: kept.no } : {}),
      at: typeof kept.at === 'number' && Number.isFinite(kept.at) ? kept.at : 0,
    };
  } catch {
    return NEW;
  }
}

export const writeNote = (note: Note) => JSON.stringify(note);

/** The note as it counts today. An old "cannot" is dropped, and one more try is allowed. */
function today(note: Note, now: number): Note {
  if (now - note.at < BELIEVED_MS) return note;
  return { ok: note.ok, open: Math.min(note.open, TRIES - 1), at: note.at };
}

export function planFor(note: Note, now: number): { plan: Plan; why?: string } {
  const n = today(note, now);
  if (n.no) return { plan: 'no', why: n.no };
  if (n.open >= TRIES) return { plan: 'no', why: STOPPED };
  return { plan: n.ok ? 'auto' : 'ask' };
}

/** The engine is being given work: fetching and starting, or turning sound into words. */
export function begun(note: Note, now: number): Note {
  const n = today(note, now);
  return { ok: n.ok, open: n.open + 1, at: now };
}

/** The engine answered. */
export const worked = (now: number): Note => ({ ok: true, open: 0, at: now });

/** The person left the page while the engine was busy. That is not the engine's doing. */
export function left(note: Note): Note {
  return { ...note, open: Math.max(0, note.open - 1) };
}

/** A device that cannot give the engine the room it needs says so in words like these. */
const NO_ROOM = /out of memory|could not allocate|failed to allocate|bad_alloc|bad allocation|no_engine_room/i;
/** A connection that dropped. Another try may well work, so it is never held against the device. */
const CONNECTION = /failed to fetch|networkerror|load failed|network|offline|could not locate file|status code|\b(404|408|429|5\d\d)\b|timed? ?out/i;

/** True if the failure says that this device has no room for the engine. */
export const noRoom = (why: string) => NO_ROOM.test(why);

const cannot = (note: Note, why: string, now: number): Note => ({ ok: note.ok, open: 0, no: why.slice(0, 160), at: now });

/** The engine said that it could not start, and why. */
export function failed(note: Note, why: string, now: number): Note {
  // Checked first: an engine that reports no room may also name the file it was loading.
  if (noRoom(why)) return cannot(note, why, now);
  if (CONNECTION.test(why)) return left(note);
  // Anything else is counted like a start that never came back, so that it cannot go round for ever.
  return note.open >= TRIES ? cannot(note, why, now) : { ...note, at: now };
}
