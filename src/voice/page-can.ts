// What a browser must have before a page can listen by itself, at the app's
// own web address. Each missing thing has a name, so that the voice check in
// a test build can say which one it is.

/**
 * A program of 31 bytes that only a browser with the speech engine's kind of
 * arithmetic accepts. iPhones and iPads have it from iOS 16.4. An older one
 * would fetch the whole speech pack and then fail to start it.
 */
const ENGINE_MATHS = new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 10, 1, 8, 0, 65, 0, 253, 15, 253, 98, 11]);

/** What this browser lacks for listening inside the page, in a few plain words. Undefined if it lacks nothing. */
export function lacks(): string | undefined {
  if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) return 'this browser gives a web page no microphone';
  if (typeof Worker === 'undefined' || typeof AudioContext === 'undefined' || typeof WebAssembly === 'undefined') return 'this browser is missing a part the page needs';
  try {
    if (!WebAssembly.validate(ENGINE_MATHS)) return 'this browser is too old for the speech engine';
  } catch {
    return 'this browser is too old for the speech engine';
  }
  return undefined;
}
