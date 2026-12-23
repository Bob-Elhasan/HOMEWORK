// Runs every migration in PGlite (in-process Postgres) and checks who can see
// what: families, learning progress, and the locked safety queue.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { PGlite } from '@electric-sql/pglite';

const dir = fileURLToPath(new URL('../supabase/migrations/', import.meta.url));
const id = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const [LAILA, OMAR, REVIEWER, LEAD, OLD_REVIEWER] = [1, 2, 3, 4, 5].map(id);

/** A fresh database with two families, and Supabase's roles and defaults. */
async function setup() {
  const db = new PGlite();
  await db.exec(`
    create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
    create schema auth;
    create table auth.users (id uuid primary key);
    create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$;
    create function auth.uid() returns uuid language sql stable as $$ select (auth.jwt() ->> 'sub')::uuid $$;
    grant usage on schema auth, public to anon, authenticated, service_role;
    alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
    alter default privileges in schema public grant all on functions to anon, authenticated, service_role;`);
  for (const f of readdirSync(dir).sort()) await db.exec(readFileSync(dir + f, 'utf8'));
  for (const u of [LAILA, OMAR, REVIEWER, LEAD, OLD_REVIEWER]) await db.query('insert into auth.users values ($1)', [u]);
  await db.query('insert into safety.reviewers (user_id, is_lead, active) values ($1, false, true), ($2, true, true), ($3, true, false)', [REVIEWER, LEAD, OLD_REVIEWER]);

  /** Runs one statement as a role, the way a request from the app would. */
  const as = async (role, sub, sql, params = [], aal = 'aal1') => {
    await db.query(`select set_config('request.jwt.claims', $1, false)`, [JSON.stringify(sub ? { sub, aal } : {})]);
    await db.exec(`set role ${role}`);
    try {
      return (await db.query(sql, params)).rows;
    } finally {
      await db.exec('reset role');
    }
  };
  const parent = (who, sql, params) => as('authenticated', who, sql, params);
  const reviewer = (sql, params, who = REVIEWER) => as('authenticated', who, sql, params, 'aal2');
  const server = (sql, params) => as('service_role', null, sql, params);
  const admin = async (sql, params) => (await db.query(sql, params)).rows;

  const child = async (who, nickname, grade) => {
    await parent(who, `select create_family_for_new_parent('P')`);
    return (await parent(who, `insert into children (family_id, nickname, grade, curriculum) values (current_family_id(), $1, $2, 'moe-eg') returning id`, [nickname, grade]))[0].id;
  };
  const kid = await child(LAILA, 'Nour', 5);
  const other = await child(OMAR, 'Ziad', 7);

  const flag = async (who = kid, category = 'abuse', urgency = 'standard', text = 'he hits me') =>
    (await server(`select safety_flag($1, $2, $3, 'en', $4, 1) as id`, [who, category, urgency, JSON.stringify([{ who: 'eko', text: 'Ready?' }, { who: 'child', text }])]))[0].id;
  const queue = (who) => reviewer('select * from safety_queue()', [], who);
  return { db, as, parent, reviewer, server, admin, kid, other, flag, queue };
}

const DENIED = /permission denied|not allowed|row-level security/;

test('a family sees and changes only its own progress', async () => {
  const { as, parent, kid, admin } = await setup();
  const [{ id: session }] = await parent(LAILA, `insert into learning_sessions (child_id, lesson_id) values ($1, 'ma.g5.fractions.add-unlike') returning id`, [kid]);
  await parent(LAILA, `insert into session_steps (session_id, step_id, hints, solved) values ($1, 'size', 1, true)`, [session]);
  assert.equal((await parent(LAILA, 'select * from session_steps')).length, 1);

  for (const [role, who] of [['authenticated', OMAR], ['authenticated', REVIEWER], ['anon', null]]) {
    assert.equal((await as(role, who, 'select * from learning_sessions')).length, 0);
    assert.equal((await as(role, who, 'select * from session_steps')).length, 0);
    await assert.rejects(as(role, who, `insert into learning_sessions (child_id, lesson_id) values ($1, 'x')`, [kid]), DENIED);
    await assert.rejects(as(role, who, `insert into session_steps (session_id, step_id) values ($1, 'x')`, [session]), DENIED);
    await as(role, who, `update session_steps set hints = 3`);
    await as(role, who, `delete from learning_sessions`);
  }
  assert.equal((await parent(LAILA, 'select hints from session_steps'))[0].hints, 1);

  await parent(LAILA, 'delete from children where id = $1', [kid]);
  assert.equal((await admin('select * from session_steps')).length, 0);
});

test('a parent cannot move into another family', async () => {
  const { parent } = await setup();
  const [{ family_id: theirs }] = await parent(OMAR, 'select family_id from parents');
  await assert.rejects(parent(LAILA, 'update parents set family_id = $1', [theirs]), DENIED);
  await parent(LAILA, `update parents set display_name = 'Mama'`);
  assert.equal((await parent(LAILA, 'select display_name from parents'))[0].display_name, 'Mama');
});

test('progress has no room for a child\'s words or a safety pause', async () => {
  const { parent, kid } = await setup();
  const [{ id: session }] = await parent(LAILA, `insert into learning_sessions (child_id, lesson_id) values ($1, 'a') returning id`, [kid]);
  await assert.rejects(parent(LAILA, `insert into session_steps (session_id, step_id) values ($1, 'he hits me')`, [session]), /check constraint/);
  await assert.rejects(parent(LAILA, `insert into learning_sessions (child_id, lesson_id) values ($1, 'my name is')`, [kid]), /check constraint/);
  await assert.rejects(parent(LAILA, `update learning_sessions set phase = 'paused'`), /check constraint/);
  await assert.rejects(parent(LAILA, `insert into learning_sessions (child_id, lesson_id) values ($1, 'a')`, [kid]), /learning_sessions_one_open/);
});

test('nobody but a reviewer signed in with a second factor gets into the queue', async () => {
  const { as, parent, server, flag, admin, kid } = await setup();
  await flag();
  const [{ id: c }] = await admin('select id from safety.cases');
  const calls = [
    ['select * from safety_queue()', []],
    ['select * from safety_read_case($1)', [c]],
    [`select safety_decide($1, 'no_concern')`, [c]],
    ['select safety_close($1)', [c]],
    [`select * from safety_access_log('2020-01-01')`, []],
  ];
  const people = [
    ['anon', null, 'aal1'], ['authenticated', LAILA, 'aal1'], ['authenticated', LAILA, 'aal2'],
    ['authenticated', REVIEWER, 'aal1'], ['authenticated', OLD_REVIEWER, 'aal2'], ['service_role', null, 'aal1'],
  ];
  for (const [role, who, aal] of people) {
    for (const [sql, params] of calls) await assert.rejects(as(role, who, sql, params, aal), DENIED, `${role} ${aal}: ${sql}`);
    for (const t of ['reviewers', 'cases', 'excerpts', 'access_log']) await assert.rejects(as(role, who, `select * from safety.${t}`, [], aal), DENIED);
  }
  // Not even a reviewer can go around the log.
  await assert.rejects(as('authenticated', REVIEWER, 'select * from safety.excerpts', [], 'aal2'), DENIED);
  await assert.rejects(as('authenticated', REVIEWER, `select * from safety_access_log('2020-01-01')`, [], 'aal2'), DENIED);
  // Only the server can raise a flag.
  await assert.rejects(parent(LAILA, `select safety_flag($1, 'abuse', 'standard', 'en', '[{}]', 0)`, [kid]), DENIED);
  await assert.rejects(server(`select safety_flag($1, 'abuse', 'standard', 'en', '[{}]', 0)`, [id(99)]), /unknown child/);
});

test('a case from flag to close: every read logged, words gone at the end', async () => {
  const { flag, queue, reviewer, server, admin, kid } = await setup();
  const excerpt = await flag();
  const [row] = await queue();
  assert.deepEqual([row.category, row.urgency, row.grade_band, row.status, Number(row.unread)], ['abuse', 'standard', 'g4-5', 'flagged', 1]);
  assert.ok(!JSON.stringify(row).includes(kid) && !JSON.stringify(row).includes('Nour'));
  const c = row.case_id;

  await assert.rejects(reviewer(`select safety_decide($1, 'no_concern')`, [c]), /read the case first/);
  await assert.rejects(reviewer('select safety_close($1)', [c]), /decide the case first/);
  const [seen] = await reviewer('select * from safety_read_case($1)', [c]);
  assert.equal(seen.turns[seen.flagged_turn].text, 'he hits me');
  assert.ok(!JSON.stringify(seen).includes(kid));
  await reviewer('select * from safety_read_case($1)', [c], LEAD);

  // Two turns may follow, no more, and each has to be read before deciding.
  for (const text of ['one', 'two', 'three']) await server('select safety_follow_up($1, $2)', [excerpt, JSON.stringify({ who: 'child', text })]);
  await assert.rejects(reviewer(`select safety_decide($1, 'escalated')`, [c]), /read the case first/);
  assert.deepEqual((await reviewer('select * from safety_read_case($1)', [c]))[0].turns.map((t) => t.text), ['Ready?', 'he hits me', 'one', 'two']);

  await reviewer(`select safety_decide($1, 'escalated')`, [c]);
  await reviewer('select safety_close($1)', [c]);
  assert.equal((await admin('select * from safety.excerpts')).length, 0);
  const [closed] = await admin('select * from safety.cases');
  assert.deepEqual([closed.child_id, closed.family_id, closed.urgency, closed.grade_band, closed.language], [null, null, null, null, null]);
  assert.deepEqual([closed.category, closed.decision, closed.decided_by], ['abuse', 'escalated', REVIEWER]);
  assert.equal((await queue()).length, 0);
  await assert.rejects(reviewer('select * from safety_read_case($1)', [c]), /no open case/);

  const log = await reviewer(`select * from safety_access_log('2020-01-01')`, [], LEAD);
  assert.deepEqual(log.map((l) => [l.reviewer_id, l.action]), [[REVIEWER, 'read'], [LEAD, 'read'], [REVIEWER, 'read'], [REVIEWER, 'decided'], [REVIEWER, 'closed']]);
  for (const sql of ['delete from safety.access_log', `update safety.access_log set action = 'read'`, 'truncate safety.access_log']) {
    await assert.rejects(admin(sql), /append-only/);
  }
});

test('a repeat worry joins the open case, undoes an unread decision, and starts fresh after closing', async () => {
  const { flag, queue, reviewer, other } = await setup();
  await flag();
  const [{ case_id: c }] = await queue();
  await reviewer('select * from safety_read_case($1)', [c]);
  await reviewer(`select safety_decide($1, 'no_concern')`, [c]);
  await flag(undefined, 'self_harm', 'urgent', 'i want to die tonight');
  await flag(undefined, 'abuse', 'standard');
  const [row] = await queue();
  assert.deepEqual([row.case_id, row.urgency, row.status, row.decision, Number(row.unread)], [c, 'urgent', 'flagged', null, 2]);
  await assert.rejects(reviewer('select safety_close($1)', [c]), /decide the case first/);

  await flag(other, 'stranger');
  assert.deepEqual((await queue()).map((r) => r.urgency), ['urgent', 'standard']);

  assert.equal((await reviewer('select * from safety_read_case($1)', [c])).length, 3);
  await reviewer(`select safety_decide($1, 'parent_told')`, [c]);
  await reviewer('select safety_close($1)', [c]);
  await flag();
  assert.ok((await queue()).every((r) => r.case_id !== c));
  assert.equal((await queue()).length, 2);
});

test('a parent cannot tell a case exists, and a reviewer never sees their own family', async () => {
  const { flag, queue, reviewer, parent, admin, kid } = await setup();
  const before = await parent(LAILA, 'select * from children');
  await flag();
  assert.deepEqual(await parent(LAILA, 'select * from children'), before);
  assert.equal((await parent(LAILA, 'select * from learning_sessions')).length, 0);

  const [{ case_id: c }] = await queue();
  await admin('insert into safety.reviewers (user_id) values ($1)', [LAILA]);
  assert.equal((await queue(LAILA)).length, 0);
  await assert.rejects(reviewer('select * from safety_read_case($1)', [c], LAILA), /no open case/);

  // Deleting the child works as normal and the case survives for the reviewer.
  await parent(LAILA, 'delete from children where id = $1', [kid]);
  assert.equal((await queue(LAILA)).length, 0);
  assert.equal((await queue()).length, 1);
  assert.equal((await reviewer('select * from safety_read_case($1)', [c])).length, 1);
});
