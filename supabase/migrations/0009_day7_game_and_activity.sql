-- ============================================================================
-- 0009_day7_game_and_activity.sql
-- Day 7 interactive quiz + "ask sti_0x" mini-app, and a richer activity log
-- (more event types, session tracking for enter/exit/heartbeat/duration).
-- Reuses the existing architecture: anon never gets direct table grants on
-- anything new here either — only SECURITY DEFINER RPCs, same as get_gift().
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1) Day 7 quiz: relationship questions with multiple choice options.
-- ---------------------------------------------------------------------------
create table if not exists public.quiz_questions (
  id          uuid primary key default gen_random_uuid(),
  question    text not null,
  options     jsonb not null default '[]'::jsonb, -- array of strings
  sort_order  integer not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

drop trigger if exists quiz_questions_set_updated_at on public.quiz_questions;
create trigger quiz_questions_set_updated_at
  before update on public.quiz_questions
  for each row execute function public.set_updated_at();

alter table public.quiz_questions enable row level security;
revoke all on public.quiz_questions from anon;

drop policy if exists "admin full access quiz_questions" on public.quiz_questions;
create policy "admin full access quiz_questions"
  on public.quiz_questions
  for all
  to authenticated
  using (true)
  with check (true);

-- Luana's answers, keyed by a random id stored in her browser's localStorage
-- (no login for the public site) so progress survives reloads.
create table if not exists public.quiz_answers (
  client_id    text not null,
  question_id  uuid not null references public.quiz_questions(id) on delete cascade,
  option_index integer not null,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  primary key (client_id, question_id)
);

alter table public.quiz_answers enable row level security;
revoke all on public.quiz_answers from anon;

drop policy if exists "admin read quiz_answers" on public.quiz_answers;
create policy "admin read quiz_answers"
  on public.quiz_answers
  for select
  to authenticated
  using (true);

create or replace function public.get_quiz_questions()
returns jsonb
language sql
security definer
set search_path = public
stable
as $$
  select coalesce(
    jsonb_agg(
      jsonb_build_object('id', q.id, 'question', q.question, 'options', q.options)
      order by q.sort_order, q.created_at
    ),
    '[]'::jsonb
  )
  from public.quiz_questions q;
$$;

grant execute on function public.get_quiz_questions() to anon, authenticated;

create or replace function public.save_quiz_answer(
  p_client_id text,
  p_question_id uuid,
  p_option_index integer
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.quiz_answers (client_id, question_id, option_index)
  values (p_client_id, p_question_id, p_option_index)
  on conflict (client_id, question_id)
  do update set option_index = excluded.option_index, updated_at = now();
end;
$$;

grant execute on function public.save_quiz_answer(text, uuid, integer) to anon, authenticated;

create or replace function public.get_quiz_answers(p_client_id text)
returns jsonb
language sql
security definer
set search_path = public
stable
as $$
  select coalesce(
    jsonb_agg(jsonb_build_object('question_id', a.question_id, 'option_index', a.option_index)),
    '[]'::jsonb
  )
  from public.quiz_answers a
  where a.client_id = p_client_id;
$$;

grant execute on function public.get_quiz_answers(text) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- 2) "Hacer preguntas a sti_0x" / "Ver respuestas de sti_0x".
-- ---------------------------------------------------------------------------
create table if not exists public.luana_questions (
  id           uuid primary key default gen_random_uuid(),
  question     text not null,
  options      jsonb,                 -- array of strings, optional
  answer       text,
  answered_at  timestamptz,
  created_at   timestamptz not null default now()
);

alter table public.luana_questions enable row level security;
revoke all on public.luana_questions from anon;

drop policy if exists "admin full access luana_questions" on public.luana_questions;
create policy "admin full access luana_questions"
  on public.luana_questions
  for all
  to authenticated
  using (true)
  with check (true);

create or replace function public.submit_luana_question(p_question text, p_options jsonb default null)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
begin
  if coalesce(trim(p_question), '') = '' then
    raise exception 'La pregunta no puede estar vacía';
  end if;

  insert into public.luana_questions (question, options)
  values (p_question, p_options)
  returning id into v_id;

  return v_id;
end;
$$;

grant execute on function public.submit_luana_question(text, jsonb) to anon, authenticated;

-- Everything Luana has ever asked, with sti_0x's answer when there is one —
-- so "Ver respuestas" can also show her which of her own questions are still
-- waiting for a reply.
create or replace function public.get_luana_questions()
returns jsonb
language sql
security definer
set search_path = public
stable
as $$
  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', q.id,
        'question', q.question,
        'options', q.options,
        'answer', q.answer,
        'answered_at', q.answered_at,
        'created_at', q.created_at
      )
      order by q.created_at desc
    ),
    '[]'::jsonb
  )
  from public.luana_questions q;
$$;

grant execute on function public.get_luana_questions() to anon, authenticated;

-- ---------------------------------------------------------------------------
-- 3) Richer activity log: more event types + session id + free-text detail.
-- ---------------------------------------------------------------------------
alter table public.activity_log drop constraint if exists activity_log_event_type_check;
alter table public.activity_log
  add constraint activity_log_event_type_check
  check (event_type in (
    'opened', 'locked_attempt',
    'enter_calendar', 'exit_calendar',
    'session_start', 'heartbeat',
    'quiz_started', 'quiz_finished', 'quiz_answer',
    'question_asked', 'question_answered_view', 'entered_ask_questions', 'entered_view_answers',
    'button_interaction'
  ));

alter table public.activity_log add column if not exists session_id text;
alter table public.activity_log add column if not exists description text;
alter table public.activity_log alter column day_number drop not null;

create index if not exists activity_log_session_id_idx on public.activity_log (session_id);

-- Generic, append-only logging entry point for the public site. Never lets
-- anon read anything back (returns void), and the CHECK constraint above is
-- the only guard on event_type — no gift content is reachable through this.
create or replace function public.log_activity(
  p_event_type text,
  p_day_number integer default null,
  p_description text default null,
  p_session_id text default null,
  p_device text default null,
  p_location text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.activity_log (day_number, event_type, description, session_id, device_label, location_label)
  values (p_day_number, p_event_type, p_description, p_session_id, p_device, p_location);
end;
$$;

grant execute on function public.log_activity(text, integer, text, text, text, text) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- 4) Visit sessions: one row per browser session id, updated by a heartbeat,
--    used to estimate "aproximadamente en línea" and session duration. Exact
--    close detection isn't possible on the web (a closed tab sends nothing),
--    so "last_seen" recency is the signal the admin panel uses instead.
-- ---------------------------------------------------------------------------
create table if not exists public.visit_sessions (
  session_id     text primary key,
  first_seen_at  timestamptz not null default now(),
  last_seen_at   timestamptz not null default now(),
  ended_at       timestamptz,
  device_label   text,
  location_label text
);

alter table public.visit_sessions enable row level security;
revoke all on public.visit_sessions from anon;

drop policy if exists "admin read visit_sessions" on public.visit_sessions;
create policy "admin read visit_sessions"
  on public.visit_sessions
  for select
  to authenticated
  using (true);

create or replace function public.touch_session(
  p_session_id text,
  p_device text default null,
  p_location text default null,
  p_ended boolean default false
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.visit_sessions (session_id, device_label, location_label, ended_at)
  values (p_session_id, p_device, p_location, case when p_ended then now() else null end)
  on conflict (session_id) do update
  set last_seen_at = now(),
      device_label = coalesce(excluded.device_label, public.visit_sessions.device_label),
      location_label = coalesce(excluded.location_label, public.visit_sessions.location_label),
      ended_at = case when p_ended then now() else public.visit_sessions.ended_at end;
end;
$$;

grant execute on function public.touch_session(text, text, text, boolean) to anon, authenticated;
