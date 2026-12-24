// The one function the app will call to back up a child's progress.
// Nothing calls it yet. It does nothing until there is a server.

import type { Progress } from '../lesson/progress.ts';
import { createClient, type Client, type Reply } from './client.ts';
import { forServer, mergeProgress } from './merge.ts';

/** The client for this build. Off when the two values are missing, as they are today. */
export const clientFor = (token: () => Promise<string | null>): Client =>
  createClient({ url: process.env.EXPO_PUBLIC_SUPABASE_URL, anonKey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY, token });

/** Another phone would have to save in the same second, every time, to use these up. */
const TRIES = 3;

/**
 * Joins the phone's progress with the backup and saves the result to both.
 * `phone` is asked for again after every wait, so nothing done meanwhile is
 * lost. On 'ok', put the result on the phone by joining once more:
 *
 *   const r = await syncProgress(client, childId, getProgress);
 *   if (r.status === 'ok') updateProgress((now) => mergeProgress(now, r.value));
 *
 * Erasing progress on the phone must also withdraw consent for 'progress',
 * or the next sync brings it all back.
 */
export async function syncProgress(client: Client, childId: string, phone: () => Progress): Promise<Reply<Progress>> {
  const first = await client.loadProgress(childId);
  if (first.status !== 'ok') return first;
  let server = first.value;
  for (let i = 0; i < TRIES; i++) {
    const merged = mergeProgress(phone(), server.progress);
    const saved = await client.saveProgress(childId, { progress: forServer(merged), revision: server.revision });
    if (saved.status !== 'ok') return saved;
    if (!saved.value.newer) return { status: 'ok', value: merged };
    server = saved.value.newer;
  }
  return { status: 'offline' };
}
