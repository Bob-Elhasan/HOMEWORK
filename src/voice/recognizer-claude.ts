import { borrow, type PageDictation } from './claude-page';
import { voiceLang } from './lang';
import type { EndReason, Recognizer } from './mic-core';

/** After a settled phrase, how long to wait for more. */
const PAUSE_MS = 1300;
/** Nothing said at all. */
const SILENCE_MS = 9000;

let dictation: PageDictation | null = null;
let text = '';
let timer: ReturnType<typeof setTimeout> | undefined;
let session: { onOpen: () => void; onEnd: (text: string, why: EndReason) => void } | null = null;
let problem: string | undefined;

const close = (why: EndReason) => {
  clearTimeout(timer);
  const s = session;
  session = null;
  s?.onEnd(text, why);
};
const stopIn = (ms: number) => {
  clearTimeout(timer);
  timer = setTimeout(() => dictation?.stop().catch(() => {}), ms);
};

/**
 * The preview page's dictation, for the page that lives inside Claude. The
 * browser's own speech recognition is left out on purpose, because it can send
 * sound to the browser's maker. At the app's own web address the page listens
 * by itself instead, see recognizer-page.ts.
 */
export const recognizer: Recognizer = {
  // The page only lets a tap open the microphone.
  handsFree: false,
  where: 'claude',

  async support() {
    // Asked again when the language changes. The page is only wired up once.
    if (dictation) return 'yes';
    dictation = await borrow<PageDictation>('dictation');
    if (!dictation) return 'no';
    dictation.onFinal((e) => {
      text += e.text;
      if (session) stopIn(PAUSE_MS);
    });
    dictation.onState(({ state, reason }) => {
      if (state === 'listening' && session) {
        session.onOpen();
        stopIn(SILENCE_MS);
      }
      if (state === 'idle') {
        if (reason) problem = reason;
        close(reason === 'not_granted' || reason === 'unavailable' ? 'denied' : 'done');
      }
    });
    return 'yes';
  },

  problem: () => problem,

  async download() {},

  start(_hints, on) {
    text = '';
    problem = undefined;
    session = on;
    dictation!.start({ language: voiceLang() }).catch((e: { code?: string }) => {
      problem = e?.code ?? 'failed';
      close(e?.code === 'not_granted' || e?.code === 'unavailable' ? 'denied' : 'failed');
    });
  },

  finish() {
    dictation?.stop().catch(() => {});
  },

  cancel() {
    clearTimeout(timer);
    session = null;
    dictation?.stop().catch(() => {});
  },
};
