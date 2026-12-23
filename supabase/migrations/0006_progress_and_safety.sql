-- Learning progress per child, and the locked safety queue.
--
-- Progress is private to the family. It holds step counts and days only: the
-- id columns refuse free text, so nothing a child types fits here.
--
-- Safety cases live in their own schema that no app role can use. The only way
-- in is the functions at the bottom, so every read of an excerpt is logged and
-- the parent app cannot tell that a case exists (docs/safety/flag-review.md).

-- 0001 let a parent change every column of their own row, including family_id,
-- which would move them into another family. Limit it to what they may edit.
revoke update on public.parents from anon, authenticated;
grant update (display_name, voice_consent_at) on public.parents to authenticated;

-- ---------------------------------------------------------------------------
-- Progress
-- ---------------------------------------------------------------------------

create table public.learning_sessions (
  id uuid primary key default gen_random_uuid(),
  child_id uuid not null references public.children (id) on delete cascade,
  lesson_id text not null check (lesson_id ~ '^[a-z0-9][a-z0-9._-]{0,79}$'),
  status text not null default 'open' check (status in ('open', 'finished')),
  -- Where to carry on. A safety pause is not a value here on purpose: the app
  -- saves the step the child was on, so it reads as an ordinary short session.
  phase text not null default 'question' check (phase in ('question', 'won')),
  step_index smallint not null default 0 check (step_index between 0 and 49),
  hint_level smallint not null default 0 check (hint_level between 0 and 3),
  -- Days, not times.
  started_on date not null default current_date,
  updated_on date not null default current_date
);

create index learning_sessions_child_idx on public.learning_sessions (child_id, updated_on desc);
create unique index learning_sessions_one_open on public.learning_sessions (child_id, lesson_id) where status = 'open';

create table public.session_steps (
  session_id uuid not null references public.learning_sessions (id) on delete cascade,
  step_id text not null check (step_id ~ '^[a-z0-9][a-z0-9._-]{0,39}$'),
  hints smallint not null default 0 check (hints between 0 and 3),
  wrong_tries smallint not null default 0 check (wrong_tries between 0 and 999),
  asked_for_answer smallint not null default 0 check (asked_for_answer between 0 and 999),
  solved boolean not null default false,
  primary key (session_id, step_id)
);

alter table public.learning_sessions enable row level security;
alter table public.session_steps enable row level security;

create policy learning_sessions_family on public.learning_sessions
  for all to authenticated
  using (exists (select 1 from public.children c where c.id = child_id and c.family_id = public.current_family_id()))
  with check (exists (select 1 from public.children c where c.id = child_id and c.family_id = public.current_family_id()));

create policy session_steps_family on public.session_steps
  for all to authenticated
  using (exists (
    select 1 from public.learning_sessions s join public.children c on c.id = s.child_id
    where s.id = session_id and c.family_id = public.current_family_id()))
  with check (exists (
    select 1 from public.learning_sessions s join public.children c on c.id = s.child_id
    where s.id = session_id and c.family_id = public.current_family_id()));

-- ---------------------------------------------------------------------------
-- Safety queue
-- ---------------------------------------------------------------------------

create schema safety;
revoke all on schema safety from public;

-- Named, trained and vetted people only. Added by hand, never by the app.
create table safety.reviewers (
  user_id uuid primary key references auth.users (id) on delete cascade,
  is_lead boolean not null default false,
  active boolean not null default true,
  added_at timestamptz not null default now()
);

create table safety.cases (
  id uuid primary key default gen_random_uuid(),
  -- Set null, not restrict: refusing to delete a child would tell the parent
  -- that a case exists. Also cleared when the case closes.
  child_id uuid references public.children (id) on delete set null,
  -- No foreign key: still keeps a reviewer away from their own family's case
  -- if the child's profile is deleted. Cleared on closing too.
  family_id uuid,
  category text not null check (category in ('self_harm', 'abuse', 'danger', 'stranger', 'unclear')),
  urgency text check (urgency in ('urgent', 'standard', 'unclear')),
  grade_band text check (grade_band in ('g2-3', 'g4-5', 'g6-8')),
  language text check (language in ('en', 'ar')),
  status text not null default 'flagged' check (status in ('flagged', 'in_review', 'closed')),
  decision text check (decision in ('no_concern', 'parent_told', 'escalated')),
  -- No foreign key, so the record outlives the reviewer's account.
  decided_by uuid,
  opened_at timestamptz not null default now(),
  decided_at timestamptz,
  closed_at timestamptz,
  check ((decision is null) = (decided_at is null) and (decision is null) = (decided_by is null)),
  check ((status = 'closed') = (closed_at is not null)),
  -- A closed case keeps only its id, category, decision, dates and reviewer.
  check (status <> 'closed' or (decision is not null and child_id is null and family_id is null and urgency is null and grade_band is null and language is null))
);

-- A repeat worry joins the open case.
create unique index cases_one_open_per_child on safety.cases (child_id) where status <> 'closed';

create table safety.excerpts (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references safety.cases (id) on delete cascade,
  category text not null,
  urgency text not null,
  -- [{"who": "child" | "eko", "text": "..."}]. Up to 3 before, the flagged one, up to 2 after.
  turns jsonb not null check (jsonb_typeof(turns) = 'array' and jsonb_array_length(turns) between 1 and 6),
  flagged_turn smallint not null check (flagged_turn between 0 and 3),
  happened_at timestamptz not null default now(),
  read_at timestamptz,
  check (flagged_turn < jsonb_array_length(turns) and jsonb_array_length(turns) - flagged_turn <= 3)
);

create index excerpts_case_idx on safety.excerpts (case_id);

create table safety.access_log (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  case_id uuid not null,
  reviewer_id uuid not null,
  action text not null check (action in ('read', 'decided', 'closed'))
);

create function safety.refuse_change() returns trigger
language plpgsql set search_path = '' as $$
begin
  raise exception 'the access log is append-only';
end;
$$;

create trigger access_log_append_only before update or delete or truncate on safety.access_log
  for each statement execute function safety.refuse_change();

-- Belt and braces: no policies, so even a mistaken grant shows no rows.
alter table safety.reviewers enable row level security;
alter table safety.cases enable row level security;
alter table safety.excerpts enable row level security;
alter table safety.access_log enable row level security;

-- An active reviewer, signed in with a second factor.
create function safety.require_reviewer() returns uuid
language plpgsql stable security definer set search_path = '' as $$
begin
  if coalesce(auth.jwt() ->> 'aal', '') <> 'aal2'
     or not exists (select 1 from safety.reviewers r where r.user_id = auth.uid() and r.active) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  return auth.uid();
end;
$$;

-- Locks an open case for a reviewer. A reviewer who is also a parent never
-- reaches a case about a child in their own family.
create function safety.lock_case(p_case uuid) returns safety.cases
language plpgsql security definer set search_path = '' as $$
declare v safety.cases;
begin
  perform safety.require_reviewer();
  select * into v from safety.cases c
  where c.id = p_case and c.status <> 'closed'
    and c.family_id is distinct from public.current_family_id()
  for update;
  if not found then
    raise exception 'no open case' using errcode = 'P0002';
  end if;
  return v;
end;
$$;

-- Server only. Opens a case, or adds to the child's open one. New words undo
-- an earlier decision, so nothing is closed unread.
create function public.safety_flag(
  p_child uuid, p_category text, p_urgency text, p_language text, p_turns jsonb, p_flagged_turn int
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_case uuid;
  v_excerpt uuid;
begin
  insert into safety.cases as c (child_id, family_id, category, urgency, grade_band, language)
  select k.id, k.family_id, p_category, p_urgency,
         case when k.grade <= 3 then 'g2-3' when k.grade <= 5 then 'g4-5' else 'g6-8' end, p_language
  from public.children k where k.id = p_child
  on conflict (child_id) where status <> 'closed' do update set
    urgency = case when 'urgent' in (c.urgency, excluded.urgency) then 'urgent'
                   when 'unclear' in (c.urgency, excluded.urgency) then 'unclear' else 'standard' end,
    status = 'flagged', decision = null, decided_by = null, decided_at = null
  returning c.id into v_case;
  if v_case is null then
    raise exception 'unknown child';
  end if;
  insert into safety.excerpts (case_id, category, urgency, turns, flagged_turn)
  values (v_case, p_category, p_urgency, p_turns, p_flagged_turn)
  returning id into v_excerpt;
  return v_excerpt;
end;
$$;

-- Server only. Adds one of the two turns that may follow the flagged one.
create function public.safety_follow_up(p_excerpt uuid, p_turn jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare v_case uuid;
begin
  -- Lock the case first, in the same order as the reviewer functions.
  select c.id into v_case from safety.cases c
  where c.id = (select e.case_id from safety.excerpts e where e.id = p_excerpt) and c.status <> 'closed'
  for update;
  if not found then return; end if;
  update safety.excerpts set turns = turns || jsonb_build_array(p_turn), read_at = null
  where id = p_excerpt and jsonb_array_length(turns) - flagged_turn < 3;
  if found then
    update safety.cases set status = 'flagged', decision = null, decided_by = null, decided_at = null where id = v_case;
  end if;
end;
$$;

-- The queue, urgent first. No excerpts and nothing that names the child.
create function public.safety_queue()
returns table (case_id uuid, category text, urgency text, grade_band text, language text, status text, decision text, opened_at timestamptz, unread bigint)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform safety.require_reviewer();
  return query
    select c.id, c.category, c.urgency, c.grade_band, c.language, c.status, c.decision, c.opened_at,
           (select count(*) from safety.excerpts e where e.case_id = c.id and e.read_at is null)
    from safety.cases c
    where c.status <> 'closed'
      and c.family_id is distinct from public.current_family_id()
    order by array_position(array['urgent', 'unclear', 'standard'], c.urgency), c.opened_at;
end;
$$;

-- The only way to read an excerpt. Every call is logged.
create function public.safety_read_case(p_case uuid)
returns table (excerpt_id uuid, category text, urgency text, turns jsonb, flagged_turn smallint, happened_at timestamptz)
language plpgsql security definer set search_path = '' as $$
begin
  perform safety.lock_case(p_case);
  insert into safety.access_log (case_id, reviewer_id, action) values (p_case, auth.uid(), 'read');
  update safety.cases c set status = 'in_review' where c.id = p_case;
  update safety.excerpts e set read_at = coalesce(e.read_at, now()) where e.case_id = p_case;
  return query
    select e.id, e.category, e.urgency, e.turns, e.flagged_turn, e.happened_at
    from safety.excerpts e where e.case_id = p_case order by e.happened_at;
end;
$$;

create function public.safety_decide(p_case uuid, p_decision text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform safety.lock_case(p_case);
  if exists (select 1 from safety.excerpts e where e.case_id = p_case and e.read_at is null) then
    raise exception 'read the case first';
  end if;
  update safety.cases set decision = p_decision, decided_by = auth.uid(), decided_at = now() where id = p_case;
  insert into safety.access_log (case_id, reviewer_id, action) values (p_case, auth.uid(), 'decided');
end;
$$;

-- Closing deletes the child's words and unlinks the child. Close only once the
-- parent message is sent, or the escalation is done.
create function public.safety_close(p_case uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v safety.cases;
begin
  v := safety.lock_case(p_case);
  if v.decision is null then
    raise exception 'decide the case first';
  end if;
  delete from safety.excerpts where case_id = p_case;
  update safety.cases set status = 'closed', closed_at = now(), child_id = null, family_id = null, urgency = null, grade_band = null, language = null
  where id = p_case;
  insert into safety.access_log (case_id, reviewer_id, action) values (p_case, auth.uid(), 'closed');
end;
$$;

-- For the lead's monthly audit. Holds no words from any child.
create function public.safety_access_log(p_since timestamptz)
returns table (at timestamptz, case_id uuid, reviewer_id uuid, action text)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not exists (select 1 from safety.reviewers r where r.user_id = safety.require_reviewer() and r.is_lead) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  return query select l.at, l.case_id, l.reviewer_id, l.action from safety.access_log l where l.at >= p_since order by l.id;
end;
$$;

-- Supabase lets every app role run new public functions by default. Undo that.
revoke all on function
  public.safety_flag(uuid, text, text, text, jsonb, int), public.safety_follow_up(uuid, jsonb),
  public.safety_queue(), public.safety_read_case(uuid), public.safety_decide(uuid, text),
  public.safety_close(uuid), public.safety_access_log(timestamptz)
from public, anon, authenticated, service_role;

revoke all on all tables in schema safety from public, anon, authenticated, service_role;
revoke all on all functions in schema safety from public, anon, authenticated, service_role;

grant execute on function public.safety_flag(uuid, text, text, text, jsonb, int), public.safety_follow_up(uuid, jsonb) to service_role;
grant execute on function
  public.safety_queue(), public.safety_read_case(uuid), public.safety_decide(uuid, text),
  public.safety_close(uuid), public.safety_access_log(timestamptz)
to authenticated;
