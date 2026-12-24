-- Consent, reviewed lessons, the progress backup, and a parent's rights.
-- Explained in plain words in docs/backend/README.md.
--
-- Closed until people open it by hand:
--   * No consent notice exists, so nobody can consent, so no child can be added.
--   * No lesson reviewer exists, so no lesson can be published.
-- The gates are triggers and constraints, so they also hold for server keys.

-- ---------------------------------------------------------------------------
-- Consent
-- ---------------------------------------------------------------------------

-- The exact wording a parent is shown. Added by hand once a lawyer has approved it.
create table public.consent_notices (
  version text primary key check (version ~ '^[a-z0-9][a-z0-9._-]{0,39}$'),
  -- {"en": "...", "ar": "..."}
  wording jsonb not null check (jsonb_typeof(wording) = 'object' and wording <> '{}'),
  approved_by text not null check (approved_by <> ''),
  approved_on date not null,
  -- Set when parents must be asked again. Consent to a retired notice no
  -- longer allows anything new to be stored.
  retired_at timestamptz
);

create function public.notice_is_fixed() returns trigger
language plpgsql set search_path = '' as $$
begin
  if (new.version, new.wording, new.approved_by, new.approved_on) is distinct from (old.version, old.wording, old.approved_by, old.approved_on) then
    raise exception 'a consent notice cannot be changed: add a new version';
  end if;
  return new;
end;
$$;
create trigger consent_notices_fixed before update on public.consent_notices
  for each row execute function public.notice_is_fixed();

-- One row per yes. The account is one yes for the family. The progress backup
-- and the voice are a separate yes for each child.
create table public.consents (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families (id) on delete cascade,
  parent_id uuid references public.parents (id) on delete set null,
  child_id uuid references public.children (id) on delete cascade,
  purpose text not null check (purpose in ('account', 'progress', 'voice')),
  notice_version text not null references public.consent_notices (version),
  given_at timestamptz not null default now(),
  ended_at timestamptz,
  -- 'renewed': the same parent said yes again to a newer notice.
  ended_because text check (ended_because in ('withdrawn', 'renewed')),
  check ((purpose = 'account') = (child_id is null)),
  check ((ended_at is null) = (ended_because is null))
);
create unique index consents_one_current on public.consents (family_id, purpose, child_id) nulls not distinct where ended_at is null;
create index consents_child_idx on public.consents (child_id);

alter table public.consent_notices enable row level security;
alter table public.consents enable row level security;
revoke all on public.consent_notices, public.consents from anon, authenticated, service_role;
grant select on public.consent_notices, public.consents to authenticated;

create policy consent_notices_read on public.consent_notices for select to authenticated using (true);
create policy consents_select_family on public.consents for select to authenticated
  using (family_id = public.current_family_id());

create function public.has_consent(p_family uuid, p_child uuid, p_purpose text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.consents c join public.consent_notices n on n.version = c.notice_version
    where c.family_id = p_family and c.child_id is not distinct from p_child and c.purpose = p_purpose
      and c.ended_at is null and n.retired_at is null)
$$;

-- ---------------------------------------------------------------------------
-- Children
-- ---------------------------------------------------------------------------

alter table public.children drop constraint children_curriculum_check;
update public.children set curriculum = case curriculum
  when 'moe-eg' then 'national' when 'alsson-uk-national' then 'british' when 'alsson-us-ccss-ngss' then 'american' else curriculum end;
alter table public.children
  add constraint children_curriculum_check check (curriculum in ('american', 'british', 'ib', 'french', 'national')),
  -- No religion here: it would record the child's faith. That choice stays on the phone.
  add column subjects text[] not null default '{}' check (
    subjects <@ array['arabic', 'english', 'french', 'math', 'science', 'discover', 'social-studies', 'ict'] and cardinality(subjects) <= 8),
  add column app_language text not null default 'en' check (app_language in ('en', 'ar', 'fr'));

-- Replaced by the consents table.
alter table public.parents drop column voice_consent_at;

-- A parent could change a child's id. That fails when a safety case points at
-- the child, which would tell the parent a case exists. Name what may change.
revoke insert, update on public.children from anon, authenticated;
grant insert (family_id, nickname, grade, curriculum, subjects, app_language, voice_enabled) on public.children to authenticated;
grant update (nickname, grade, curriculum, subjects, app_language, voice_enabled) on public.children to authenticated;

create function public.child_needs_consent() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' and not public.has_consent(new.family_id, null, 'account') then
    raise exception 'no consent: account' using errcode = '42501';
  end if;
  if new.voice_enabled and not public.has_consent(new.family_id, new.id, 'voice') then
    raise exception 'no consent: voice' using errcode = '42501';
  end if;
  return new;
end;
$$;
create trigger children_need_consent before insert or update of voice_enabled, family_id on public.children
  for each row execute function public.child_needs_consent();

-- Deleting a parent's login used to leave the family and the children behind.
create function public.remove_empty_family() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.families f where f.id = old.family_id
    and not exists (select 1 from public.parents p where p.family_id = f.id);
  return null;
end;
$$;
create trigger parents_remove_empty_family after delete on public.parents
  for each row execute function public.remove_empty_family();

-- ---------------------------------------------------------------------------
-- Progress backup: what src/lesson/progress.ts holds, in the tables from 0006
-- ---------------------------------------------------------------------------

alter table public.learning_sessions
  drop constraint learning_sessions_status_check,
  -- 'review': one spare question answered on a later day.
  add constraint learning_sessions_status_check check (status in ('open', 'finished', 'review')),
  -- The phone keeps one day per run.
  drop column started_on,
  -- The order on the phone, oldest first. It keeps 10 finished runs and 20 reviews.
  add column position smallint not null default 0 check (position between 0 and 19),
  -- A religion lesson would record the child's faith.
  add constraint learning_sessions_no_religion check (lesson_id !~ '^(is|ch)\.');
create unique index learning_sessions_place on public.learning_sessions (child_id, lesson_id, status, position);

alter table public.session_steps
  add column position smallint not null default 0 check (position between 0 and 49),
  add column spoken boolean not null default false;

create table public.progress_backups (
  child_id uuid primary key references public.children (id) on delete cascade,
  -- Goes up on every change, so an old copy can never replace a newer one.
  revision integer not null default 0,
  class_lesson text check (class_lesson ~ '^[a-z0-9][a-z0-9._-]{0,79}$' and class_lesson !~ '^(is|ch)\.')
);
alter table public.progress_backups enable row level security;
create policy progress_backups_family on public.progress_backups for select to authenticated
  using (exists (select 1 from public.children c where c.id = child_id and c.family_id = public.current_family_id()));

-- Families read these tables. Every write goes through save_progress.
revoke all on public.learning_sessions, public.session_steps, public.progress_backups from anon, authenticated, service_role;
grant select on public.learning_sessions, public.session_steps, public.progress_backups to authenticated;

create function public.progress_needs_consent() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not public.has_consent((select c.family_id from public.children c where c.id = new.child_id), new.child_id, 'progress') then
    raise exception 'no consent: progress' using errcode = '42501';
  end if;
  return new;
end;
$$;
create trigger learning_sessions_need_consent before insert or update on public.learning_sessions
  for each row execute function public.progress_needs_consent();
create trigger progress_backups_need_consent before insert or update on public.progress_backups
  for each row execute function public.progress_needs_consent();

-- The signed-in parent's own child, locked so that saving, withdrawing and
-- erasing take turns. Someone else's child looks the same as no child.
create function public.lock_own_child(p_child uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_family uuid;
begin
  select c.family_id into v_family from public.children c
  where c.id = p_child and c.family_id = public.current_family_id() for update;
  if v_family is null then
    raise exception 'no such child';
  end if;
  return v_family;
end;
$$;

-- The stored copy, in the phone's own format.
create function public.progress_json(p_child uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  with runs as (
    select s.lesson_id, s.status, s.position,
      jsonb_build_object('on', to_char(s.updated_on, 'YYYY-MM-DD'), 'log', (
        select jsonb_agg(
          jsonb_build_object('id', t.step_id, 'hints', t.hints, 'wrongTries', t.wrong_tries, 'askedForAnswer', t.asked_for_answer, 'solved', t.solved)
          || case when t.spoken then '{"spoken": true}'::jsonb else '{}'::jsonb end order by t.position)
        from public.session_steps t where t.session_id = s.id))
      || case when s.status = 'open' then jsonb_build_object('phase', s.phase, 'index', s.step_index, 'hintLevel', s.hint_level) else '{}'::jsonb end as run
    from public.learning_sessions s where s.child_id = p_child
  ), lessons as (
    select r.lesson_id, jsonb_build_object(
        'finished', coalesce(jsonb_agg(r.run order by r.position) filter (where r.status = 'finished'), '[]'),
        'reviews', coalesce(jsonb_agg(r.run order by r.position) filter (where r.status = 'review'), '[]'))
      || coalesce(jsonb_object_agg('open', r.run) filter (where r.status = 'open'), '{}') as body
    from runs r group by r.lesson_id
  )
  select jsonb_build_object('version', 1, 'lessons', coalesce((select jsonb_object_agg(l.lesson_id, l.body) from lessons l), '{}'))
    || coalesce((select jsonb_build_object('classLesson', b.class_lesson) from public.progress_backups b
                 where b.child_id = p_child and b.class_lesson is not null), '{}')
$$;

create function public.load_progress(p_child uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform public.lock_own_child(p_child);
  return jsonb_build_object(
    'revision', coalesce((select b.revision from public.progress_backups b where b.child_id = p_child), 0),
    'progress', public.progress_json(p_child));
end;
$$;

-- Replaces the stored copy. p_revision is the one the phone last loaded.
-- Saving the same thing twice changes nothing. If another phone saved in
-- between, nothing is written and the newer copy comes back to be merged.
-- Only the fields named here are read, so nothing else can be stored.
create function public.save_progress(p_child uuid, p_progress jsonb, p_revision integer) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_family uuid := public.lock_own_child(p_child);
  v_revision integer;
  v_stored jsonb;
  v_session uuid;
  r record;
begin
  if not public.has_consent(v_family, p_child, 'progress') then
    raise exception 'no consent: progress' using errcode = '42501';
  end if;
  if jsonb_typeof(p_progress -> 'lessons') is distinct from 'object' or p_progress -> 'version' is distinct from '1' or length(p_progress::text) > 4000000 then
    raise exception 'not a progress file';
  end if;

  v_revision := coalesce((select b.revision from public.progress_backups b where b.child_id = p_child), 0);
  v_stored := public.progress_json(p_child);
  if v_stored = p_progress then
    return jsonb_build_object('saved', true, 'revision', v_revision);
  end if;
  if p_revision is distinct from v_revision then
    return jsonb_build_object('saved', false, 'revision', v_revision, 'progress', v_stored);
  end if;

  delete from public.learning_sessions s where s.child_id = p_child;
  for r in
    select l.key as lesson, x.status, x.place, x.run
    from jsonb_each(p_progress -> 'lessons') l
    cross join lateral (
      select 'finished' as status, f.n - 1 as place, f.run from jsonb_array_elements(l.value -> 'finished') with ordinality f(run, n)
      union all
      select 'review', v.n - 1, v.run from jsonb_array_elements(l.value -> 'reviews') with ordinality v(run, n)
      union all
      select 'open', 0, l.value -> 'open' where l.value ? 'open'
    ) x
  loop
    -- Postgres would also take words such as "today" as a date.
    if coalesce(r.run ->> 'on', '') !~ '^\d{4}-\d\d-\d\d$' then
      raise exception 'not a progress file';
    end if;
    insert into public.learning_sessions (child_id, lesson_id, status, position, updated_on, phase, step_index, hint_level)
    values (p_child, r.lesson, r.status, r.place, (r.run ->> 'on')::date,
            coalesce(r.run ->> 'phase', 'question'), coalesce((r.run ->> 'index')::smallint, 0), coalesce((r.run ->> 'hintLevel')::smallint, 0))
    returning id into v_session;
    insert into public.session_steps (session_id, position, step_id, hints, wrong_tries, asked_for_answer, solved, spoken)
    select v_session, t.n - 1, t.step ->> 'id', (t.step ->> 'hints')::smallint, (t.step ->> 'wrongTries')::smallint,
           (t.step ->> 'askedForAnswer')::smallint, (t.step ->> 'solved')::boolean, coalesce((t.step ->> 'spoken')::boolean, false)
    from jsonb_array_elements(r.run -> 'log') with ordinality t(step, n);
    if not found then
      raise exception 'not a progress file';
    end if;
  end loop;

  insert into public.progress_backups (child_id, revision, class_lesson)
  values (p_child, v_revision + 1, p_progress ->> 'classLesson')
  on conflict (child_id) do update set revision = excluded.revision, class_lesson = excluded.class_lesson;
  return jsonb_build_object('saved', true, 'revision', v_revision + 1);
end;
$$;

-- ---------------------------------------------------------------------------
-- A parent's rights: say yes, take it back, get a copy, erase
-- ---------------------------------------------------------------------------

-- Safe to call twice. Yes to a newer notice replaces the older yes.
create function public.give_consent(p_purpose text, p_notice text, p_child uuid default null) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_family uuid := public.current_family_id();
  v_id uuid;
begin
  perform 1 from public.families f where f.id = v_family for update;
  if not found then
    raise exception 'not a parent' using errcode = '42501';
  end if;
  if p_child is not null then
    perform public.lock_own_child(p_child);
  end if;
  if not exists (select 1 from public.consent_notices n where n.version = p_notice and n.retired_at is null) then
    raise exception 'no such notice';
  end if;
  select c.id into v_id from public.consents c
  where c.family_id = v_family and c.purpose = p_purpose and c.child_id is not distinct from p_child
    and c.ended_at is null and c.notice_version = p_notice;
  if found then
    return v_id;
  end if;
  update public.consents c set ended_at = now(), ended_because = 'renewed'
  where c.family_id = v_family and c.purpose = p_purpose and c.child_id is not distinct from p_child and c.ended_at is null;
  insert into public.consents (family_id, parent_id, child_id, purpose, notice_version)
  values (v_family, auth.uid(), p_child, p_purpose, p_notice) returning id into v_id;
  return v_id;
end;
$$;

-- Taking back a yes also removes what was stored because of it:
-- progress: the backup. voice: the voice setting. account: every child.
create function public.withdraw_consent(p_purpose text, p_child uuid default null) returns void
language plpgsql security definer set search_path = '' as $$
declare v_family uuid := public.current_family_id();
begin
  perform 1 from public.families f where f.id = v_family for update;
  if not found then
    raise exception 'not a parent' using errcode = '42501';
  end if;
  if p_purpose not in ('account', 'progress', 'voice') or (p_purpose = 'account') <> (p_child is null) then
    raise exception 'unknown purpose';
  end if;
  if p_child is not null then
    perform public.lock_own_child(p_child);
  end if;
  update public.consents c set ended_at = now(), ended_because = 'withdrawn'
  where c.family_id = v_family and c.purpose = p_purpose and c.child_id is not distinct from p_child and c.ended_at is null;
  if p_purpose = 'progress' then
    delete from public.learning_sessions s where s.child_id = p_child;
    delete from public.progress_backups b where b.child_id = p_child;
  elsif p_purpose = 'voice' then
    update public.children c set voice_enabled = false where c.id = p_child;
  else
    delete from public.children c where c.family_id = v_family;
  end if;
end;
$$;

-- The last line is the same for every family, so it gives nothing away. Safety
-- records stay out of exports by docs/safety/flag-review.md.
create function public.export_child(p_child uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_family uuid := public.lock_own_child(p_child);
begin
  return jsonb_build_object(
    'exported_at', now(),
    'child', (select to_jsonb(c) from public.children c where c.id = p_child),
    'consents', (select coalesce(jsonb_agg(to_jsonb(c) order by c.given_at), '[]') from public.consents c
                 where c.family_id = v_family and (c.child_id = p_child or c.child_id is null)),
    'progress', public.progress_json(p_child),
    'progress_revision', coalesce((select b.revision from public.progress_backups b where b.child_id = p_child), 0),
    'not_included', 'Child safety team records, if there ever are any, are never part of a download. This line is the same for every family.');
end;
$$;

-- True if a child was erased, false if there was nothing to erase. An open
-- safety case stays open without the child's id, as 0006 decided.
create function public.erase_child(p_child uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.children c where c.id = p_child and c.family_id = public.current_family_id();
  return found;
end;
$$;

-- ---------------------------------------------------------------------------
-- Lessons and their reviews
-- ---------------------------------------------------------------------------

-- Everything except the status and version is read out of the lesson file, so a
-- religion lesson can't be filed as something else to dodge its specialist.
create table public.lessons (
  body jsonb not null check (jsonb_typeof(body) = 'object'),
  id text primary key generated always as (body ->> 'id') stored check (id ~ '^[a-z0-9][a-z0-9._-]{0,79}$'),
  track text not null generated always as (case body ->> 'curriculum'
    when 'moe-eg' then 'national' when 'french' then 'french' when 'international' then 'international'
    -- The app shows the first ten lessons on the international path.
    when 'alsson-us-ccss-ngss' then 'international' when 'alsson-uk-national' then 'international' end) stored,
  subject text not null generated always as (body ->> 'subject') stored check (subject in
    ('arabic', 'english', 'french', 'math', 'science', 'discover', 'social-studies', 'ict', 'religion-islamic', 'religion-christian')),
  grade smallint not null generated always as ((body ->> 'grade')::smallint) stored check (grade between 2 and 8),
  -- The app's own defaults for the first ten lessons (src/lesson/types.ts).
  language text not null generated always as (coalesce(body ->> 'language', 'en')) stored check (language in ('en', 'ar', 'fr')),
  systems jsonb not null generated always as (coalesce(body -> 'systems', '["american"]')) stored
    check (jsonb_typeof(systems) = 'array' and systems <> '[]' and systems <@ '["american", "british", "ib", "french", "national"]'),
  covers jsonb not null generated always as (coalesce(body -> 'covers', '[]')) stored check (jsonb_typeof(covers) = 'array'),
  review_needed text generated always as (body ->> 'review_needed') stored check (review_needed in ('teacher', 'religion_specialist')),
  status text not null default 'draft' check (status in ('draft', 'in_review', 'published')),
  version integer not null default 1,
  updated_at timestamptz not null default now(),
  check ((subject in ('religion-islamic', 'religion-christian')) = (review_needed is not distinct from 'religion_specialist'))
);
create index lessons_list_idx on public.lessons (subject, grade) where status = 'published';

-- Named people, added by hand, never by the app.
create table public.lesson_reviewers (
  user_id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null check (full_name <> ''),
  role text not null check (role in ('teacher', 'religion_specialist')),
  faith text check (faith in ('islamic', 'christian')),
  active boolean not null default true,
  check ((role = 'religion_specialist') = (faith is not null))
);

create table public.lesson_reviews (
  id bigint generated always as identity primary key,
  -- No cascade: a reviewed lesson can't be deleted and put back with other words.
  lesson_id text not null references public.lessons (id),
  version integer not null,
  -- Copied, not linked, so the record outlives the account and a change of role.
  reviewer_id uuid not null,
  reviewer_name text not null,
  role text not null check (role in ('teacher', 'religion_specialist')),
  faith text check (faith in ('islamic', 'christian')),
  decision text not null check (decision in ('approved', 'changes_needed')),
  note text check (char_length(note) <= 2000),
  decided_at timestamptz not null default now(),
  check ((role = 'religion_specialist') = (faith is not null)),
  check (decision = 'approved' or coalesce(note, '') <> '')
);
create index lesson_reviews_lesson_idx on public.lesson_reviews (lesson_id, version);

create function public.refuse_review_change() returns trigger
language plpgsql set search_path = '' as $$
begin
  raise exception 'lesson reviews are append-only';
end;
$$;
create trigger lesson_reviews_append_only before update or delete or truncate on public.lesson_reviews
  for each statement execute function public.refuse_review_change();

-- The gate. A change to the words makes a new version, back in draft.
create function public.guard_lesson() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    if new.status <> 'draft' then
      raise exception 'a new lesson starts as a draft';
    end if;
    new.version := 1;
    return new;
  end if;

  new.version := old.version;
  new.updated_at := now();
  if new.body is distinct from old.body then
    if new.body ->> 'id' is distinct from old.id then
      raise exception 'a lesson keeps its id';
    end if;
    new.version := old.version + 1;
    new.status := 'draft';
  elsif new.status = 'published' and old.status <> 'published' then
    -- What each reviewer last said about this exact version.
    if exists (
      with latest as (
        select distinct on (v.reviewer_id) v.role, v.faith, v.decision from public.lesson_reviews v
        where v.lesson_id = old.id and v.version = old.version order by v.reviewer_id, v.id desc)
      select 1 where exists (select 1 from latest l where l.decision = 'changes_needed')
        or not exists (select 1 from latest l where l.role = 'teacher')
        or (old.review_needed = 'religion_specialist'
            and not exists (select 1 from latest l where l.role = 'religion_specialist' and old.subject = 'religion-' || l.faith))
    ) then
      raise exception 'not signed off: lesson % version %', old.id, old.version;
    end if;
  end if;
  return new;
end;
$$;
create trigger lessons_guard before insert or update on public.lessons
  for each row execute function public.guard_lesson();

-- An active reviewer, signed in with a second factor.
create function public.is_lesson_reviewer() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(auth.jwt() ->> 'aal', '') = 'aal2'
    and exists (select 1 from public.lesson_reviewers r where r.user_id = auth.uid() and r.active)
$$;

alter table public.lessons enable row level security;
alter table public.lesson_reviewers enable row level security;
alter table public.lesson_reviews enable row level security;
revoke all on public.lessons, public.lesson_reviewers, public.lesson_reviews from anon, authenticated, service_role;
grant select on public.lessons, public.lesson_reviews to authenticated;

create policy lessons_read_published on public.lessons for select to authenticated using (status = 'published');
create policy lessons_read_reviewer on public.lessons for select to authenticated using ((select public.is_lesson_reviewer()));
create policy lesson_reviews_read_reviewer on public.lesson_reviews for select to authenticated using ((select public.is_lesson_reviewer()));

-- Signs off one version, or asks for changes, which takes the lesson away from
-- children at once.
create function public.review_lesson(p_lesson text, p_version integer, p_decision text, p_note text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v public.lessons;
  me public.lesson_reviewers;
begin
  if not public.is_lesson_reviewer() then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  select * into me from public.lesson_reviewers r where r.user_id = auth.uid();
  select * into v from public.lessons l where l.id = p_lesson for update;
  if v.version is distinct from p_version then
    raise exception 'the lesson has changed: read it again';
  end if;
  if me.role = 'religion_specialist' and v.subject <> 'religion-' || me.faith then
    raise exception 'not a lesson for this specialist';
  end if;
  insert into public.lesson_reviews (lesson_id, version, reviewer_id, reviewer_name, role, faith, decision, note)
  values (p_lesson, p_version, me.user_id, me.full_name, me.role, me.faith, p_decision, p_note);
  if p_decision = 'changes_needed' then
    update public.lessons l set status = 'draft' where l.id = p_lesson;
  end if;
end;
$$;

create function public.set_lesson_status(p_lesson text, p_version integer, p_status text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_lesson_reviewer() then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  update public.lessons l set status = p_status where l.id = p_lesson and l.version = p_version;
  if not found then
    raise exception 'the lesson has changed: read it again';
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- Supabase lets every app role run new public functions by default. Undo that,
-- then open only the ones the app and the reviewers call.
-- ---------------------------------------------------------------------------

revoke all on function
  public.notice_is_fixed(), public.has_consent(uuid, uuid, text), public.child_needs_consent(), public.remove_empty_family(),
  public.progress_needs_consent(), public.lock_own_child(uuid), public.progress_json(uuid),
  public.load_progress(uuid), public.save_progress(uuid, jsonb, integer),
  public.give_consent(text, text, uuid), public.withdraw_consent(text, uuid), public.export_child(uuid), public.erase_child(uuid),
  public.refuse_review_change(), public.guard_lesson(), public.is_lesson_reviewer(),
  public.review_lesson(text, integer, text, text), public.set_lesson_status(text, integer, text)
from public, anon, authenticated, service_role;

grant execute on function
  public.load_progress(uuid), public.save_progress(uuid, jsonb, integer),
  public.give_consent(text, text, uuid), public.withdraw_consent(text, uuid), public.export_child(uuid), public.erase_child(uuid),
  public.is_lesson_reviewer(), public.review_lesson(text, integer, text, text), public.set_lesson_status(text, integer, text)
to authenticated;
