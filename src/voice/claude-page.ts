// The web version only runs as a private preview page for grown-ups, inside
// Claude. The page can lend it a voice and dictation. Never used on a phone.

export interface PageSpeech {
  speak(text: string, options?: { voice?: string; rate?: number; language?: string }): Promise<void>;
  stop(): Promise<void> | void;
}

export interface PageDictation {
  start(options?: { language?: string }): Promise<void>;
  stop(): Promise<void>;
  onFinal(handler: (e: { text: string }) => void): () => void;
  onState(handler: (e: { state: 'idle' | 'starting' | 'listening' | 'finishing'; reason?: string }) => void): () => void;
}

export async function borrow<T>(name: 'tts' | 'dictation'): Promise<T | null> {
  try {
    const claude = (globalThis as { claude?: { use?: (name: string) => Promise<unknown> } }).claude;
    return ((await claude?.use?.(name)) as T | null | undefined) ?? null;
  } catch {
    return null;
  }
}
