// The one microphone in the app, as plain logic that can be tested without a
// phone. Rules it keeps:
//  - Off until a parent allows it, and switching it off closes it at once.
//  - One listener at a time.
//  - `listening` is true only while the microphone is really open. Eko's teal
//    ears follow it and nothing else.
//  - No sound is kept. Words go to whoever asked, once, and are not stored here.

/** ready: can be opened. off: a parent has not allowed it. unavailable: this phone can't do it privately. opening: busy, with the microphone closed. */
export type MicStatus = 'off' | 'unavailable' | 'ready' | 'opening' | 'listening';

export type Support = 'yes' | 'needs_download' | 'no';
export type EndReason = 'done' | 'denied' | 'failed';

/**
 * Where the voice is turned into words, so people can be told the truth.
 * phone: by the phone itself. claude: by Claude's dictation, on a preview page
 * inside Claude, where the sound leaves the device. page: by the web page
 * itself, on the device, at the app's own web address.
 */
export type Where = 'phone' | 'claude' | 'page';

/** Turns speech into words. One for phones, two for the web. */
export interface Recognizer {
  /** True if it may open by itself once Eko stops talking. */
  handsFree: boolean;
  where: Where;
  support(): Promise<Support>;
  /** Fetches the speech pack, where it has to be fetched. `onProgress` gets 0 to 100, where that is known. */
  download(onProgress?: (percent: number) => void): Promise<void>;
  /**
   * `onEnd` is called exactly once. `text` is empty if nothing was said.
   * `onClose`: the microphone is closed again while the words are still being
   * worked out. Only a recognizer with that gap calls it.
   */
  start(hints: string[], on: { onOpen: () => void; onClose: () => void; onEnd: (text: string, why: EndReason) => void }): void;
  /** Stop and use what was said. */
  finish(): void;
  /** Stop and throw it away. */
  cancel(): void;
  /** Why the last try went wrong, in the phone's own word. Only for the voice check in a test build. */
  problem(): string | undefined;
}

export interface MicSnapshot {
  /** undefined: nobody has been asked yet. */
  allowed: boolean | undefined;
  support: Support | undefined;
  status: MicStatus;
}

export interface Listener {
  /** Words that help the phone hear this answer, such as "eleven twelfths". */
  hints?: string[];
  onHeard: (text: string) => void;
  /** Nobody spoke, or it didn't work. Never a wrong answer. */
  onNothing: () => void;
}

export function createMic(recognizer: Recognizer) {
  let snap: MicSnapshot = { allowed: undefined, support: undefined, status: 'off' };
  let live: 'idle' | 'opening' | 'listening' = 'idle';
  let session = 0;
  const watchers = new Set<() => void>();

  const publish = (change: Partial<MicSnapshot> = {}) => {
    const next = { ...snap, ...change };
    const status: MicStatus = !next.allowed ? 'off' : next.support !== 'yes' ? 'unavailable' : live === 'idle' ? 'ready' : live;
    snap = { ...next, status };
    watchers.forEach((w) => w());
  };

  const cancel = () => {
    if (live === 'idle') return;
    session += 1;
    live = 'idle';
    recognizer.cancel();
    publish();
  };

  const checkSupport = async () => {
    try {
      publish({ support: await recognizer.support() });
    } catch {
      publish({ support: 'no' });
    }
  };

  return {
    handsFree: recognizer.handsFree,
    where: recognizer.where,
    get: () => snap,
    watch(w: () => void) {
      watchers.add(w);
      return () => {
        watchers.delete(w);
      };
    },
    checkSupport,
    /** The parent's yes or no. */
    setAllowed(allowed: boolean | undefined) {
      if (!allowed) cancel();
      publish({ allowed });
    },
    async download(onProgress?: (percent: number) => void) {
      await recognizer.download(onProgress).catch(() => {});
      await checkSupport();
    },
    /** Opens the microphone. Returns false if it may not or cannot open. */
    listen({ hints = [], onHeard, onNothing }: Listener): boolean {
      if (snap.status !== 'ready') return false;
      const mine = ++session;
      live = 'opening';
      publish();
      recognizer.start(hints, {
        onOpen: () => {
          if (mine !== session) return;
          live = 'listening';
          publish();
        },
        // Closed, with the words still on their way: no longer listening.
        onClose: () => {
          if (mine !== session || live !== 'listening') return;
          live = 'opening';
          publish();
        },
        onEnd: (text, why) => {
          if (mine !== session) return;
          session += 1;
          live = 'idle';
          // The phone itself said no, so go to tapping instead of asking again.
          publish(why === 'denied' ? { support: 'no' } : {});
          if (text.trim()) onHeard(text.trim());
          else onNothing();
        },
      });
      return true;
    },
    finish() {
      if (live !== 'idle') recognizer.finish();
    },
    cancel,
    /** Why the last try went wrong, in the phone's own word. Only the voice check shows it. */
    problem: () => recognizer.problem(),
  };
}

export type Mic = ReturnType<typeof createMic>;
