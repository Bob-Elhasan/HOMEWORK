// A small client for our own server (Supabase), using plain fetch.
//
// Off unless the app is built with EXPO_PUBLIC_SUPABASE_URL and
// EXPO_PUBLIC_SUPABASE_ANON_KEY. While it is off, or nobody is signed in, no
// call leaves the phone. No screen uses this yet (docs/backend/README.md).

import type { Child } from '../child/child.ts';
import { parseProgress, type Progress } from '../lesson/progress.ts';
import type { GuidedLesson, System } from '../lesson/types.ts';
import { isReligion } from '../catalog/catalog.ts';

export type Reply<T> =
  | { status: 'ok'; value: T }
  /** This build has no server. */
  | { status: 'off' }
  | { status: 'signed_out' }
  /** No connection, or the server did not answer in time. Safe to try again. */
  | { status: 'offline' }
  /** The server said no. `reason` is for us, never for a screen: 'no consent: progress', for example. */
  | { status: 'refused'; reason: string };

export type Purpose = 'account' | 'progress' | 'voice';

export interface Backup {
  /** Send it back with the next save. */
  revision: number;
  progress: Progress;
}

export interface Settings {
  url?: string;
  anonKey?: string;
  /** The signed-in parent's access token, or null. */
  token: () => Promise<string | null>;
  fetch?: typeof fetch;
  timeoutMs?: number;
}

type ChildProfile = Pick<Child, 'name' | 'system' | 'grade' | 'subjects' | 'lang'>;

/** A profile as the server keeps it. Religion is left out, because it would tell the server the child's faith. */
export const childRow = (c: ChildProfile) => ({
  nickname: c.name,
  curriculum: c.system,
  grade: c.grade,
  subjects: c.subjects.filter((s) => !isReligion(s)),
  app_language: c.lang,
});

const seg = encodeURIComponent;

export function createClient({ url, anonKey, token, fetch: send = fetch, timeoutMs = 15_000 }: Settings) {
  const base = url?.replace(/\/+$/, '');
  const on = !!base && !!anonKey && base.startsWith('https://');

  async function call<T>(method: string, path: string, body?: unknown, prefer?: string): Promise<Reply<T>> {
    if (!on) return { status: 'off' };
    const stop = new AbortController();
    const timer = setTimeout(() => stop.abort(), timeoutMs);
    try {
      const jwt = await token();
      if (!jwt) return { status: 'signed_out' };
      const res = await send(`${base}/rest/v1/${path}`, {
        method,
        headers: { apikey: anonKey!, Authorization: `Bearer ${jwt}`, 'Content-Type': 'application/json', ...(prefer && { Prefer: prefer }) },
        ...(body !== undefined && { body: JSON.stringify(body) }),
        signal: stop.signal,
      });
      const text = await res.text();
      if (res.ok) return { status: 'ok', value: (text ? JSON.parse(text) : null) as T };
      if (res.status === 401) return { status: 'signed_out' };
      if (res.status >= 500 || res.status === 429) return { status: 'offline' };
      let reason = `error ${res.status}`;
      try {
        reason = String(JSON.parse(text).message ?? reason);
      } catch {
        // Not JSON. The number is enough.
      }
      return { status: 'refused', reason };
    } catch {
      return { status: 'offline' };
    } finally {
      clearTimeout(timer);
    }
  }
  const rpc = <T>(name: string, args: object) => call<T>('POST', `rpc/${name}`, args);
  const readBackup = (v: { revision: number; progress: unknown }): Backup => ({ revision: v.revision, progress: parseProgress(JSON.stringify(v.progress)) });

  return {
    on,

    /** The first step after a parent signs in. Returns the family's id. */
    startFamily: (parentName: string | null) => rpc<string>('create_family_for_new_parent', { p_display_name: parentName }),
    /** `child` is left out for the account, and needed for the other two. */
    giveConsent: (purpose: Purpose, notice: string, child: string | null = null) => rpc<string>('give_consent', { p_purpose: purpose, p_notice: notice, p_child: child }),
    /** Also removes what was stored because of it: 'account' erases every child. */
    withdrawConsent: (purpose: Purpose, child: string | null = null) => rpc<null>('withdraw_consent', { p_purpose: purpose, p_child: child }),

    /** Needs consent for the account first. Returns the child's id. */
    async addChild(family: string, child: ChildProfile): Promise<Reply<string>> {
      const r = await call<{ id: string }[]>('POST', 'children?select=id', { ...childRow(child), family_id: family }, 'return=representation');
      return r.status === 'ok' ? { status: 'ok', value: r.value[0].id } : r;
    },
    /** `voice` can only be true after consent for it. */
    updateChild: (id: string, child: ChildProfile & Pick<Child, 'voice'>) =>
      call<null>('PATCH', `children?id=eq.${seg(id)}`, { ...childRow(child), voice_enabled: child.voice }, 'return=minimal'),
    /** Everything held about the child, for the parent to keep. */
    exportChild: (child: string) => rpc<Record<string, unknown>>('export_child', { p_child: child }),
    /** False if there was nothing left to erase. */
    eraseChild: (child: string) => rpc<boolean>('erase_child', { p_child: child }),

    async loadProgress(child: string): Promise<Reply<Backup>> {
      const r = await rpc<{ revision: number; progress: unknown }>('load_progress', { p_child: child });
      return r.status === 'ok' ? { status: 'ok', value: readBackup(r.value) } : r;
    },
    /** `newer` comes back, and nothing is saved, if another phone saved in between. */
    async saveProgress(child: string, { progress, revision }: Backup): Promise<Reply<{ newer?: Backup }>> {
      const r = await rpc<{ saved: boolean; revision: number; progress?: unknown }>('save_progress', { p_child: child, p_progress: progress, p_revision: revision });
      if (r.status !== 'ok') return r;
      return { status: 'ok', value: r.value.saved ? {} : { newer: readBackup({ revision: r.value.revision, progress: r.value.progress }) } };
    },

    /** Signed-off lessons for one class. The server only ever sends published ones. */
    async lessons(system: System, grade: number): Promise<Reply<GuidedLesson[]>> {
      const r = await call<{ body: GuidedLesson }[]>('GET', `lessons?select=body&status=eq.published&grade=eq.${grade}&systems=cs.${seg(JSON.stringify([system]))}&order=id`);
      if (r.status !== 'ok') return r;
      // Just as they were signed. Leaving anything out would change the fingerprint and cancel the signature.
      return { status: 'ok', value: r.value.map(({ body }) => body) };
    },
  };
}

export type Client = ReturnType<typeof createClient>;
