// Runs every migration in PGlite (in-process Postgres) and checks who can see
// what: families, consent, the progress backup, reviewed lessons, a parent's
// rights, and the locked safety queue.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readdirSync, readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PGlite } from '@electric-sql/pglite';

const dir = fileURLToPath(new URL('../supabase/migrations/', import.meta.url));
const id = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const [LAILA, OMAR, REVIEWER, LEAD, OLD_REVIEWER, TEACHER, SHEIKH, PRIEST, OLD_TEACHER] = [1, 2, 3, 4, 5, 6, 7, 8, 9].map(id);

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
  for (const u of [LAILA, OMAR, REVIEWER, LEAD, OLD_REVIEWER, TEACHER, SHEIKH, PRIEST, OLD_TEACHER]) await db.query('insert into auth.users values ($1)', [u]);
  await db.query('insert into safety.reviewers (user_id, is_lead, active) values ($1, false, true), ($2, true, true), ($3, true, false)', [REVIEWER, LEAD, OLD_REVIEWER]);
  await db.query(`insert into lesson_reviewers (user_id, full_name, role, faith, active) values
    ($1, 'Test Teacher', 'teacher', null, true), ($2, 'Test Islamic Specialist', 'religion_specialist', 'islamic', true),
    ($3, 'Test Christian Specialist', 'religion_specialist', 'christian', true), ($4, 'Test Old Teacher', 'teacher', null, false)`, [TEACHER, SHEIKH, PRIEST, OLD_TEACHER]);
  await db.exec(`insert into consent_notices (version, wording, approved_by, approved_on) values ('test-1', '{"en": "Test wording"}', 'Test Lawyer', '2027-01-01')`);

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
    await parent(who, `select give_consent('account', 'test-1')`);
    return (await parent(who, `insert into children (family_id, nickname, grade, curriculum) values (current_family_id(), $1, $2, 'national') returning id`, [nickname, grade]))[0].id;
  };
  const kid = await child(LAILA, 'Nour', 5);
  const other = await child(OMAR, 'Ziad', 7);

  /** Consent to the backup, then a save with the revision the phone last saw. */
  const agree = (who, purpose, c = null, notice = 'test-1') => parent(who, 'select give_consent($1, $2, $3) as id', [purpose, notice, c]);
  const save = async (who, c, progress, revision = 0) =>
    (await parent(who, 'select save_progress($1, $2, $3) as r', [c, JSON.stringify(progress), revision]))[0].r;
  const load = async (who, c) => (await parent(who, 'select load_progress($1) as r', [c]))[0].r;

  const flag = async (who = kid, category = 'abuse', urgency = 'standard', text = 'he hits me') =>
    (await server(`select safety_flag($1, $2, $3, 'en', $4, 1) as id`, [who, category, urgency, JSON.stringify([{ who: 'eko', text: 'Ready?' }, { who: 'child', text }])]))[0].id;
  const queue = (who) => reviewer('select * from safety_queue()', [], who);
  return { db, as, parent, reviewer, server, admin, kid, other, agree, save, load, flag, queue };
}

const DENIED = /permission denied|not allowed|row-level security/;

const step = (id, more = {}) => ({ id, hints: 1, wrongTries: 2, askedForAnswer: 0, solved: true, ...more });
const LESSON = 'ma.g5.fractions.add-unlike';
/** One of everything the phone can hold. */
const PROGRESS = {
  version: 1,
  classLesson: 'sc.g2.intl.what-plants-need',
  lessons: {
    [LESSON]: {
      finished: [{ on: '2027-01-02', log: [step('size'), step('join', { spoken: true })] }, { on: '2027-01-02', log: [step('size'), step('join')] }],
      reviews: [{ on: '2027-01-09', log: [step('q2', { solved: false, hints: 3 })] }],
    },
    'sc.g2.intl.what-plants-need': {
      open: { on: '2027-01-10', log: [step('water'), step('light', { solved: false })], phase: 'question', index: 1, hintLevel: 2 },
      finished: [],
      reviews: [],
    },
  },
};

test('a family sees only its own progress, and nobody writes it except through save_progress', async () => {
  const { as, parent, server, kid, other, agree, save, load, admin } = await setup();
  await agree(LAILA, 'progress', kid);
  await save(LAILA, kid, PROGRESS);
  const [{ id: session }] = await parent(LAILA, `select id from learning_sessions where status = 'open'`);
  assert.equal((await parent(LAILA, 'select * from session_steps')).length, 7);
  assert.equal((await parent(LAILA, 'select * from progress_backups')).length, 1);

  for (const [role, who] of [['authenticated', OMAR], ['authenticated', REVIEWER], ['authenticated', TEACHER], ['anon', null]]) {
    for (const t of ['learning_sessions', 'session_steps', 'progress_backups', 'consents', 'children']) {
      const rows = await as(role, who, `select * from ${t}`, [], 'aal2').catch((e) => (assert.match(e.message, DENIED), []));
      assert.ok(!JSON.stringify(rows).includes(kid) && !JSON.stringify(rows).includes(session), `${role} reads ${t}`);
    }
    for (const sql of ['load_progress($1)', `save_progress($1, '${JSON.stringify(PROGRESS)}', 1)`, 'export_child($1)', `withdraw_consent('progress', $1)`, `give_consent('voice', 'test-1', $1)`]) {
      await assert.rejects(as(role, who, `select ${sql}`, [kid]), /no such child|not a parent|permission denied/, `${role}: ${sql}`);
    }
  }
  assert.equal((await parent(OMAR, 'select erase_child($1) as gone', [kid]))[0].gone, false);

  // Not even the child's own parent, or the server's key, can go around the function.
  for (const run of [(q, p) => parent(LAILA, q, p), server]) {
    await assert.rejects(run(`insert into learning_sessions (child_id, lesson_id) values ($1, 'x')`, [kid]), DENIED);
    await assert.rejects(run(`insert into session_steps (session_id, step_id) values ($1, 'x')`, [session]), DENIED);
    for (const t of ['learning_sessions', 'session_steps', 'progress_backups', 'consents']) await assert.rejects(run(`delete from ${t}`), DENIED);
    await assert.rejects(run('update session_steps set hints = 3'), DENIED);
    await assert.rejects(run('update progress_backups set revision = 99'), DENIED);
  }
  await assert.rejects(save(LAILA, other, PROGRESS), /no such child/);
  assert.deepEqual((await load(LAILA, kid)).progress, PROGRESS);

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

test('progress has no room for a child\'s words, a safety pause or a faith', async () => {
  const { kid, agree, save, load, admin } = await setup();
  await agree(LAILA, 'progress', kid);
  const with_ = (lesson, row) => ({ version: 1, lessons: { [lesson]: { finished: [], reviews: [], ...row } } });
  const run = (more = {}, s = step('size')) => ({ on: '2027-01-02', log: [s], ...more });
  const open = (more) => run({ phase: 'question', index: 0, hintLevel: 0, ...more });
  for (const bad of [
    with_('my name is', { finished: [run()] }),
    with_('a', { finished: [run({}, step('he hits me'))] }),
    with_('a', { open: open({ phase: 'paused' }) }),
    with_('a', { finished: [run({}, step('size', { hints: 4 }))] }),
    with_('a', { finished: [run({}, step('size', { wrongTries: 'he hits me' }))] }),
    with_('a', { finished: [run({ on: 'today' })] }),
    with_('a', { finished: [run({ log: [] })] }),
    with_('a', { finished: Array(21).fill(run()) }),
    with_('is.g4.nat.wudu', { finished: [run()] }),
    with_('ch.g4.nat.prayer', { open: open() }),
    { version: 1, lessons: {}, classLesson: 'is.g4.nat.wudu' },
    { version: 2, lessons: {} },
    { version: 1, lessons: ['x'] },
    'words',
  ]) await assert.rejects(save(LAILA, kid, bad), /check constraint|invalid input syntax|not a progress file/, JSON.stringify(bad));
  assert.deepEqual(await load(LAILA, kid), { revision: 0, progress: { version: 1, lessons: {} } });

  // Anything the function doesn't know is not kept.
  await save(LAILA, kid, { ...with_('a', { finished: [run({ said: 'he hits me' }, step('size', { said: 'he hits me' }))], said: 'he hits me' }), said: 'he hits me' });
  assert.ok(!JSON.stringify([await load(LAILA, kid), await admin('select * from learning_sessions'), await admin('select * from session_steps')]).includes('hits'));
  await assert.rejects(admin(`insert into learning_sessions (child_id, lesson_id) values ($1, 'b'), ($1, 'b')`, [kid]), /unique/);
});

test('saving is safe to repeat, and an old phone cannot overwrite a newer copy', async () => {
  const { kid, agree, save, load } = await setup();
  await agree(LAILA, 'progress', kid);
  assert.deepEqual(await save(LAILA, kid, PROGRESS, 0), { saved: true, revision: 1 });
  assert.deepEqual(await load(LAILA, kid), { revision: 1, progress: PROGRESS });
  // The answer got lost on the way, so the phone sends it again.
  assert.deepEqual(await save(LAILA, kid, PROGRESS, 0), { saved: true, revision: 1 });

  const empty = { version: 1, lessons: {} };
  assert.deepEqual(await save(LAILA, kid, empty, 0), { saved: false, revision: 1, progress: PROGRESS });
  assert.deepEqual((await load(LAILA, kid)).progress, PROGRESS);
  assert.deepEqual(await save(LAILA, kid, empty, null), { saved: false, revision: 1, progress: PROGRESS });

  const { classLesson: _, ...rest } = PROGRESS;
  assert.deepEqual(await save(LAILA, kid, rest, 1), { saved: true, revision: 2 });
  assert.deepEqual(await load(LAILA, kid), { revision: 2, progress: rest });
});

test('nothing about a child is stored without a current consent', async () => {
  const { parent, admin, server, kid, other, agree, save, load } = await setup();
  await assert.rejects(save(LAILA, kid, PROGRESS), /no consent: progress/);
  // One child's yes, or a yes to something else, doesn't cover it.
  await agree(OMAR, 'progress', other);
  await agree(LAILA, 'voice', kid);
  await assert.rejects(save(LAILA, kid, PROGRESS), /no consent: progress/);
  // The database itself refuses, whoever asks.
  await assert.rejects(admin(`insert into learning_sessions (child_id, lesson_id) values ($1, 'a')`, [kid]), /no consent: progress/);
  await assert.rejects(admin('insert into progress_backups (child_id) values ($1)', [kid]), /no consent: progress/);

  const [{ id: first }] = await agree(LAILA, 'progress', kid);
  assert.equal((await agree(LAILA, 'progress', kid))[0].id, first);
  await save(LAILA, kid, PROGRESS);
  await save(OMAR, other, PROGRESS);

  // New wording: parents are asked again. The old copy can be read, not added to.
  await admin(`insert into consent_notices (version, wording, approved_by, approved_on) values ('test-2', '{"en": "New"}', 'Test Lawyer', '2027-02-01')`);
  await admin(`update consent_notices set retired_at = now() where version = 'test-1'`);
  await assert.rejects(save(LAILA, kid, { version: 1, lessons: {} }, 1), /no consent: progress/);
  await assert.rejects(agree(LAILA, 'progress', kid), /no such notice/);
  assert.deepEqual((await load(LAILA, kid)).progress, PROGRESS);
  assert.notEqual((await agree(LAILA, 'progress', kid, 'test-2'))[0].id, first);
  assert.equal((await save(LAILA, kid, { version: 1, lessons: {} }, 1)).saved, true);
  await save(LAILA, kid, PROGRESS, 2);

  // Taking it back removes the copy of this child only, and is safe to repeat.
  for (let i = 0; i < 2; i++) await parent(LAILA, `select withdraw_consent('progress', $1)`, [kid]);
  assert.deepEqual((await admin('select distinct child_id from learning_sessions')).map((r) => r.child_id), [other]);
  assert.deepEqual((await admin('select child_id from progress_backups')).map((r) => r.child_id), [other]);
  await assert.rejects(save(LAILA, kid, PROGRESS), /no consent: progress/);
  assert.deepEqual((await parent(LAILA, `select ended_because from consents where purpose = 'progress' order by given_at, ended_at`)).map((r) => r.ended_because), ['renewed', 'withdrawn']);

  // Consent can't be faked or tidied away, and the wording a parent agreed to can't change.
  for (const run of [(q) => parent(LAILA, q), server]) {
    await assert.rejects(run(`insert into consents (family_id, purpose, notice_version) values ('${id(50)}', 'account', 'test-2')`), DENIED);
    await assert.rejects(run('update consents set ended_at = null'), DENIED);
    await assert.rejects(run(`insert into consent_notices values ('x', '{"en": "x"}', 'me', '2027-01-01')`), DENIED);
  }
  await assert.rejects(admin(`update consent_notices set wording = '{"en": "Other"}'`), /cannot be changed/);
  await assert.rejects(admin(`delete from consent_notices where version = 'test-1'`), /foreign key/);
});

test('with no approved notice, no child can be added at all', async () => {
  const { as, parent, admin } = await setup();
  await parent(REVIEWER, `select create_family_for_new_parent('New')`);
  const add = `insert into children (family_id, nickname, grade, curriculum) values (current_family_id(), 'Adam', 4, 'ib')`;
  await assert.rejects(parent(REVIEWER, add), /no consent: account/);
  await admin('update consent_notices set retired_at = now()');
  await assert.rejects(parent(REVIEWER, `select give_consent('account', 'test-1')`), /no such notice/);
  await assert.rejects(parent(REVIEWER, add), /no consent: account/);
  await assert.rejects(admin(`insert into children (family_id, nickname, grade, curriculum) select family_id, 'Adam', 4, 'ib' from parents where id = '${REVIEWER}'`), /no consent: account/);
  await assert.rejects(as('anon', null, `select give_consent('account', 'test-1')`), DENIED);
  await assert.rejects(as('authenticated', TEACHER, `select give_consent('account', 'test-1')`), /not a parent/);
});

test('a child profile holds the five systems and never a religion', async () => {
  const { parent, kid, agree, admin } = await setup();
  const set = (sql) => parent(LAILA, `update children set ${sql} where id = $1`, [kid]);
  for (const s of ['american', 'british', 'ib', 'french', 'national']) await set(`curriculum = '${s}'`);
  await set(`subjects = '{arabic,math}', app_language = 'ar', grade = 8`);
  for (const bad of [`curriculum = 'moe-eg'`, 'grade = 1', 'grade = 9', `app_language = 'de'`, `subjects = '{math,religion-islamic}'`, `subjects = '{religion-christian}'`, `subjects = '{null}'`]) {
    await assert.rejects(set(bad), /check constraint/, bad);
  }
  const [{ family_id: theirs }] = await parent(OMAR, 'select family_id from children');
  await assert.rejects(set(`family_id = '${theirs}'`), DENIED);
  await assert.rejects(parent(LAILA, `insert into children (family_id, nickname, grade, curriculum) values ('${theirs}', 'x', 4, 'ib')`), DENIED);
  await parent(LAILA, `update children set nickname = 'x'`);
  assert.deepEqual((await parent(OMAR, 'select nickname from children')).map((c) => c.nickname), ['Ziad']);

  // The microphone needs its own yes, and taking that back switches it off.
  await assert.rejects(set('voice_enabled = true'), /no consent: voice/);
  await assert.rejects(admin('update children set voice_enabled = true where id = $1', [kid]), /no consent: voice/);
  await agree(LAILA, 'voice', kid);
  await set('voice_enabled = true');
  await parent(LAILA, `select withdraw_consent('voice', $1)`, [kid]);
  assert.equal((await parent(LAILA, 'select voice_enabled from children'))[0].voice_enabled, false);
});

/** Every table in the public schema, as text, to look for traces of someone. */
async function everything(admin) {
  const out = {};
  for (const { t } of await admin(`select tablename as t from pg_tables where schemaname = 'public'`)) out[t] = JSON.stringify(await admin(`select * from ${t}`));
  return out;
}
const tracesOf = (all, value) => Object.keys(all).filter((t) => all[t].includes(value));

test('a parent gets a copy of everything held about their child', async () => {
  const { parent, admin, kid, other, agree, save, flag } = await setup();
  await agree(LAILA, 'progress', kid);
  await agree(OMAR, 'progress', other);
  await save(LAILA, kid, PROGRESS);
  await save(OMAR, other, PROGRESS);
  const get = async () => (await parent(LAILA, 'select export_child($1) as x', [kid]))[0].x;
  const copy = await get();
  assert.deepEqual(copy.progress, PROGRESS);
  assert.equal(copy.child.nickname, 'Nour');
  assert.deepEqual(copy.consents.map((c) => c.purpose), ['account', 'progress']);
  assert.ok(!JSON.stringify(copy).includes(other) && !JSON.stringify(copy).includes('Ziad'));
  // A new table about children must be added to the export, and to this list.
  assert.deepEqual(tracesOf(await everything(admin), kid).sort(), ['children', 'consents', 'learning_sessions', 'progress_backups']);

  // The copy reads the same whether or not a safety case exists.
  await flag();
  assert.deepEqual({ ...(await get()), exported_at: 0 }, { ...copy, exported_at: 0 });
});

test('erasing a child leaves nothing outside the safety queue', async () => {
  const { parent, admin, kid, other, agree, save, flag, queue } = await setup();
  await agree(LAILA, 'progress', kid);
  await agree(OMAR, 'progress', other);
  await save(LAILA, kid, PROGRESS);
  await save(OMAR, other, PROGRESS);
  // Changing the id would fail only when a case points at it, which would give the case away.
  await assert.rejects(parent(LAILA, 'update children set id = gen_random_uuid()'), DENIED);
  await flag();
  await assert.rejects(parent(LAILA, 'update children set id = gen_random_uuid()'), DENIED);

  const erase = async () => (await parent(LAILA, 'select erase_child($1) as gone', [kid]))[0].gone;
  assert.equal(await erase(), true);
  assert.equal(await erase(), false);
  const all = await everything(admin);
  assert.deepEqual(tracesOf(all, kid), []);
  assert.deepEqual(tracesOf(all, 'Nour'), []);
  assert.equal((await admin('select * from session_steps')).length, 7);
  assert.ok(tracesOf(all, other).length > 0);
  // The open case waits for its reviewer, without the child's id.
  assert.equal((await queue()).length, 1);
  assert.equal((await admin('select child_id from safety.cases'))[0].child_id, null);
});

test('withdrawing the account erases the children, and deleting the login erases the family', async () => {
  const { parent, admin, kid, other } = await setup();
  await parent(LAILA, `select withdraw_consent('account')`);
  assert.deepEqual((await admin('select id from children')).map((c) => c.id), [other]);
  assert.deepEqual(tracesOf(await everything(admin), kid), []);
  await assert.rejects(parent(LAILA, `insert into children (family_id, nickname, grade, curriculum) values (current_family_id(), 'x', 4, 'ib')`), /no consent: account/);

  const [{ family_id }] = await parent(OMAR, 'select family_id from parents');
  await admin('delete from auth.users where id = $1', [OMAR]);
  const all = await everything(admin);
  for (const v of [other, OMAR, family_id]) assert.deepEqual(tracesOf(all, v), []);
});

const lessonBody = (more = {}) => ({ id: 'sc.g2.intl.plants', curriculum: 'international', subject: 'science', grade: 2, status: 'draft', language: 'en', systems: ['ib'], covers: [], questions: [{ answer_key: 'light' }], ...more });
const ISLAMIC = lessonBody({ id: 'is.g4.nat.x', curriculum: 'moe-eg', subject: 'religion-islamic', grade: 4, language: 'ar', systems: ['national'], review_needed: 'religion_specialist' });

/** A database with lessons in it, and the reviewers' two actions. */
async function lessonSetup() {
  const t = await setup();
  const add = (body) => t.admin('insert into lessons (body) values ($1)', [JSON.stringify(body)]);
  const review = (who, lesson, version, decision = 'approved', note = null) => t.reviewer('select review_lesson($1, $2, $3, $4)', [lesson, version, decision, note], who);
  const status = (who, lesson, version, to = 'published') => t.reviewer('select set_lesson_status($1, $2, $3)', [lesson, version, to], who);
  const seen = async (who = LAILA) => (await t.parent(who, 'select id from lessons order by id')).map((l) => l.id);
  await add(lessonBody());
  await add(ISLAMIC);
  return { ...t, add, review, status, seen };
}

test('a lesson reaches families only after a teacher signs off that exact version', async () => {
  const { admin, parent, reviewer, review, status, seen, as } = await lessonSetup();
  const L = 'sc.g2.intl.plants';
  assert.deepEqual(await seen(), []);
  assert.deepEqual(await seen(TEACHER), []); // no second factor
  assert.equal((await reviewer('select * from lessons', [], TEACHER)).length, 2);
  await status(TEACHER, L, 1, 'in_review');
  assert.deepEqual(await seen(), []);
  await assert.rejects(status(TEACHER, L, 1), /not signed off/);
  // The gate also holds for whoever runs the database.
  await assert.rejects(admin(`update lessons set status = 'published'`), /not signed off/);
  await assert.rejects(admin(`insert into lessons (body, status) values ($1, 'published')`, [JSON.stringify(lessonBody({ id: 'x' }))]), /starts as a draft/);

  await review(TEACHER, L, 1);
  await status(TEACHER, L, 1);
  assert.deepEqual(await seen(), [L]);
  await assert.rejects(as('anon', null, 'select * from lessons'), DENIED);

  // New words: a new version, hidden until someone reads it again.
  await admin(`update lessons set body = jsonb_set(body, '{explain}', '"New"') where id = $1`, [L]);
  assert.deepEqual(await admin('select version, status from lessons where id = $1', [L]), [{ version: 2, status: 'draft' }]);
  assert.deepEqual(await seen(), []);
  await assert.rejects(status(TEACHER, L, 2), /not signed off/);
  await assert.rejects(status(TEACHER, L, 1), /has changed/);
  await assert.rejects(review(TEACHER, L, 1), /has changed/);
  await assert.rejects(admin(`update lessons set version = 1, status = 'published' where id = $1`, [L]), /not signed off/);
  // Changing the words and publishing in one go doesn't slip through.
  await review(TEACHER, L, 2);
  await admin(`update lessons set status = 'published', body = jsonb_set(body, '{explain}', '"Newer"') where id = $1`, [L]);
  assert.deepEqual(await admin('select version, status from lessons where id = $1', [L]), [{ version: 3, status: 'draft' }]);

  // A reviewer who finds a problem takes the lesson down at once, and it stays down until they agree.
  await review(TEACHER, L, 3);
  await status(TEACHER, L, 3);
  await assert.rejects(review(TEACHER, L, 3, 'changes_needed'), /check constraint/);
  await review(TEACHER, L, 3, 'changes_needed', 'Step 2 is wrong');
  assert.deepEqual(await seen(), []);
  await assert.rejects(status(TEACHER, L, 3), /not signed off/);
  assert.equal((await parent(LAILA, 'select * from lesson_reviews')).length, 0);
  const [last] = await reviewer('select * from lesson_reviews order by id desc limit 1', [], TEACHER);
  assert.deepEqual([last.reviewer_name, last.role, last.version, last.decision, last.note], ['Test Teacher', 'teacher', 3, 'changes_needed', 'Step 2 is wrong']);
});

test('a religion lesson also needs the specialist of its own faith', async () => {
  const { add, review, status, seen, admin } = await lessonSetup();
  const L = ISLAMIC.id;
  await review(TEACHER, L, 1);
  await assert.rejects(status(TEACHER, L, 1), /not signed off/);
  await assert.rejects(review(PRIEST, L, 1), /not a lesson for this specialist/);
  await assert.rejects(review(SHEIKH, 'sc.g2.intl.plants', 1), /not a lesson for this specialist/);
  // Even a sign-off written in by hand doesn't count for the other faith.
  await admin(`insert into lesson_reviews (lesson_id, version, reviewer_id, reviewer_name, role, faith, decision) values ($1, 1, $2, 'x', 'religion_specialist', 'christian', 'approved')`, [L, PRIEST]);
  await assert.rejects(status(TEACHER, L, 1), /not signed off/);
  await review(SHEIKH, L, 1);
  await status(SHEIKH, L, 1);
  assert.deepEqual(await seen(), [L]);

  // The specialist alone is not enough either.
  await add({ ...ISLAMIC, id: 'ch.g4.nat.x', subject: 'religion-christian' });
  await review(PRIEST, 'ch.g4.nat.x', 1);
  await assert.rejects(status(PRIEST, 'ch.g4.nat.x', 1), /not signed off/);

  // It can't be filed without its label, or labelled as something else.
  const { review_needed: _, ...unlabelled } = ISLAMIC;
  for (const bad of [{ ...unlabelled, id: 'a' }, { ...ISLAMIC, id: 'b', review_needed: 'teacher' }, lessonBody({ id: 'c', grade: 9 }), lessonBody({ id: 'd', systems: ['mars'] })]) {
    await assert.rejects(add(bad), /check constraint/);
  }
  await assert.rejects(admin(`update lessons set subject = 'math' where id = $1`, [L]), /can only be updated to DEFAULT/);
});

test('only named reviewers with a second factor can review, and reviews are permanent', async () => {
  const { as, server, admin, review } = await lessonSetup();
  const L = 'sc.g2.intl.plants';
  const people = [['anon', null, 'aal1'], ['service_role', null, 'aal1'], ['authenticated', LAILA, 'aal2'], ['authenticated', REVIEWER, 'aal2'], ['authenticated', TEACHER, 'aal1'], ['authenticated', OLD_TEACHER, 'aal2']];
  for (const [role, who, aal] of people) {
    await assert.rejects(as(role, who, `select review_lesson($1, 1, 'approved')`, [L], aal), DENIED);
    await assert.rejects(as(role, who, `select set_lesson_status($1, 1, 'in_review')`, [L], aal), DENIED);
  }
  await review(TEACHER, L, 1);
  for (const run of [server, (q) => as('authenticated', LAILA, q), (q) => as('authenticated', TEACHER, q, [], 'aal2')]) {
    await assert.rejects(run(`insert into lessons (body) values ('{}')`), DENIED);
    await assert.rejects(run(`update lessons set status = 'draft'`), DENIED);
    await assert.rejects(run('delete from lessons'), DENIED);
    await assert.rejects(run(`insert into lesson_reviews (lesson_id, version, reviewer_id, reviewer_name, role, decision) values ('${L}', 1, '${TEACHER}', 'x', 'teacher', 'approved')`), DENIED);
    await assert.rejects(run('select * from lesson_reviewers'), DENIED);
    await assert.rejects(run(`insert into lesson_reviewers (user_id, full_name, role) values ('${LAILA}', 'x', 'teacher')`), DENIED);
  }
  for (const sql of ['delete from lesson_reviews', `update lesson_reviews set decision = 'approved'`, 'truncate lesson_reviews']) await assert.rejects(admin(sql), /append-only/);
  await assert.rejects(admin('delete from lessons where id = $1', [L]), /foreign key/);
});

test('every real lesson loads as a draft, and loading twice changes nothing', async () => {
  const { admin, parent } = await setup();
  const file = join(mkdtempSync(join(tmpdir(), 'lessons-')), 'lessons.sql');
  execFileSync('node', [fileURLToPath(new URL('./seed-lessons.mjs', import.meta.url)), file]);
  const sql = readFileSync(file, 'utf8').split(/;\n/).filter((q) => q.trim());
  for (let i = 0; i < 2; i++) for (const q of sql) await admin(q);
  const rows = await admin('select * from lessons');
  assert.ok(rows.length >= 100);
  assert.ok(rows.every((l) => l.status === 'draft' && l.version === 1));
  assert.ok(rows.every((l) => /^(is|ch)\./.test(l.id) === l.subject.startsWith('religion-')), 'the backup tells religion lessons by their id');
  assert.equal((await parent(LAILA, 'select id from lessons')).length, 0);
});

test('the private helpers are closed to everyone', async () => {
  const { as, kid } = await setup();
  for (const [role, who] of [['anon', null], ['authenticated', LAILA], ['service_role', null]]) {
    for (const sql of [`has_consent('${id(1)}', '${kid}', 'progress')`, `progress_json('${kid}')`, `lock_own_child('${kid}')`]) {
      await assert.rejects(as(role, who, `select ${sql}`), DENIED, `${role}: ${sql}`);
    }
  }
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
