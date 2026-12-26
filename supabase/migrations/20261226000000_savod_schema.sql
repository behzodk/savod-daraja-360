-- Savod360: teachers, their classes, pupils, texts and reading results.
--
-- Every row belongs to one teacher (owner_id). Row level security compares it with the
-- signed-in user, and composite foreign keys (id, owner_id) make it impossible to attach a row
-- to another teacher's class or pupil. Scores are not stored: the app computes them.
--
-- `savod` must be added to the project's exposed API schemas. Limits mirror LIMITS in types.ts.

begin;

create schema savod;
revoke all on schema savod from public;
grant usage on schema savod to authenticated;

-- ------------------------------------------------------------------ tables

create table savod.profiles (
  owner_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  full_name text not null default '' check (char_length(full_name) <= 120),
  school text not null default '' check (char_length(school) <= 160),
  -- When the teacher agreed to send recordings to the speech service; null means never or withdrawn.
  speech_consent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table savod.classes (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 40),
  grade smallint not null check (grade between 1 and 4),
  target_wcpm smallint check (target_wcpm between 1 and 250),
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, owner_id)
);

create table savod.students (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  class_id uuid not null,
  name text not null check (char_length(btrim(name)) between 1 and 120),
  position smallint not null check (position between 1 and 999),
  note text not null default '' check (char_length(note) <= 2000),
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, owner_id),
  foreign key (class_id, owner_id) references savod.classes (id, owner_id) on delete cascade
);

create table savod.texts (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 120),
  grade smallint not null check (grade between 1 and 4),
  body text not null check (char_length(btrim(body)) between 1 and 6000),
  events jsonb not null default '[]',
  questions jsonb not null default '[]',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- CASE, because AND does not guarantee that the type is tested before the length is taken.
  constraint texts_events check (
    case when jsonb_typeof(events) = 'array'
      then jsonb_array_length(events) <= 12 and char_length(events::text) <= 8000 else false end),
  constraint texts_questions check (
    case when jsonb_typeof(questions) = 'array'
      then jsonb_array_length(questions) <= 10 and char_length(questions::text) <= 16000 else false end)
);

create table savod.assessments (
  -- Made in the browser when the session starts, so repeating a save changes nothing.
  id uuid primary key,
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  student_id uuid not null,
  -- The text as it was read. Not a reference: editing or deleting a text keeps old results true.
  passage jsonb not null,
  word_count smallint not null check (word_count between 1 and 3000),
  seconds real not null check (seconds between 0 and 1800),
  last_word smallint,
  marks jsonb not null default '[]',
  retell boolean[],
  answers text[] not null default '{}',
  target_wcpm smallint check (target_wcpm between 1 and 250),
  note text not null default '' check (char_length(note) <= 2000),
  assessed_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, owner_id),
  foreign key (student_id, owner_id) references savod.students (id, owner_id) on delete cascade,
  constraint assessments_last_word check (last_word >= 0 and last_word < word_count),
  constraint assessments_passage check (
    jsonb_typeof(passage) = 'object'
    and passage ?& array['id', 'title', 'grade', 'body', 'events', 'questions']
    and char_length(passage::text) <= 40000),
  constraint assessments_marks check (
    case when jsonb_typeof(marks) = 'array'
      then jsonb_array_length(marks) <= 1000 and char_length(marks::text) <= 200000 else false end),
  constraint assessments_retell check (coalesce(cardinality(retell), 0) <= 12),
  constraint assessments_answers check (
    cardinality(answers) <= 10
    and array_remove(answers, null) <@ array['full', 'partial', 'no'])
);

create index classes_owner on savod.classes (owner_id, created_at);
create index students_class on savod.students (class_id, owner_id, position);
create index students_owner on savod.students (owner_id);
create index texts_owner on savod.texts (owner_id, created_at desc);
create index assessments_student on savod.assessments (student_id, owner_id, assessed_at desc);
create index assessments_owner on savod.assessments (owner_id);

-- Requests to the paid speech service per teacher and day. Written by claim_transcription only.
create table savod.speech_usage (
  owner_id uuid not null references auth.users (id) on delete cascade,
  day date not null,
  used integer not null check (used >= 0),
  primary key (owner_id, day)
);

-- The same count over all teachers: the ceiling on what one day can cost.
create table savod.speech_total (
  day date primary key,
  used integer not null check (used >= 0)
);

-- ------------------------------------------------------------------ views

-- One row per pupil. security_invoker keeps row level security of the reader in force.
create view savod.latest_assessments with (security_invoker = true) as
  select distinct on (a.student_id) a.*, s.class_id
  from savod.assessments a
  join savod.students s on s.id = a.student_id and s.owner_id = a.owner_id
  order by a.student_id, a.assessed_at desc, a.id;

-- ------------------------------------------------------------------ triggers

create function savod.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger touch before update on savod.profiles
  for each row execute function savod.touch_updated_at();
create trigger touch before update on savod.classes
  for each row execute function savod.touch_updated_at();
create trigger touch before update on savod.students
  for each row execute function savod.touch_updated_at();
create trigger touch before update on savod.texts
  for each row execute function savod.touch_updated_at();
create trigger touch before update on savod.assessments
  for each row execute function savod.touch_updated_at();

-- Stops one account from filling the database. After the statement, so a save that only
-- replaces existing rows still works at the limit. Runs as the caller: counts own rows only.
create function savod.enforce_row_limit() returns trigger
language plpgsql set search_path = '' as $$
declare
  n bigint;
begin
  execute format('select count(*) from savod.%I where owner_id = $1', tg_table_name)
    into n using (select auth.uid());
  if n > tg_argv[0]::bigint then
    raise exception 'row limit reached for %', tg_table_name using errcode = 'SV001';
  end if;
  return null;
end;
$$;

create trigger row_limit after insert on savod.classes
  for each statement execute function savod.enforce_row_limit(30);
create trigger row_limit after insert on savod.students
  for each statement execute function savod.enforce_row_limit(1000);
create trigger row_limit after insert on savod.texts
  for each statement execute function savod.enforce_row_limit(300);
create trigger row_limit after insert on savod.assessments
  for each statement execute function savod.enforce_row_limit(20000);

-- ------------------------------------------------------------------ row level security

alter table savod.profiles enable row level security;
alter table savod.classes enable row level security;
alter table savod.students enable row level security;
alter table savod.texts enable row level security;
alter table savod.assessments enable row level security;
alter table savod.speech_usage enable row level security;
alter table savod.speech_total enable row level security; -- no policy: nobody reads it

create policy own_rows on savod.profiles for all to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy own_rows on savod.classes for all to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy own_rows on savod.students for all to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy own_rows on savod.texts for all to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy own_rows on savod.assessments for all to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy own_rows on savod.speech_usage for select to authenticated
  using (owner_id = (select auth.uid()));

-- ------------------------------------------------------------------ functions

-- Takes one transcription from today's allowance, before the paid call is made. Each upsert
-- locks its row and tests the limit in the same statement, so parallel calls cannot overspend.
create function savod.claim_transcription() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  per_teacher constant integer := 40;
  all_teachers constant integer := 1500;
  teacher constant uuid := auth.uid();
  today constant date := (now() at time zone 'Asia/Tashkent')::date;
  n integer;
begin
  if teacher is null then
    raise exception 'not signed in' using errcode = '28000';
  end if;

  perform 1 from savod.profiles where owner_id = teacher and speech_consent_at is not null;
  if not found then
    return jsonb_build_object('allowed', false, 'reason', 'no-consent', 'remaining', 0);
  end if;

  insert into savod.speech_usage as u (owner_id, day, used) values (teacher, today, 1)
    on conflict (owner_id, day) do update set used = u.used + 1 where u.used < per_teacher
    returning used into n;
  if n is null then
    return jsonb_build_object('allowed', false, 'reason', 'daily-limit', 'remaining', 0);
  end if;

  insert into savod.speech_total as t (day, used) values (today, 1)
    on conflict (day) do update set used = t.used + 1 where t.used < all_teachers;
  if not found then
    update savod.speech_usage set used = used - 1 where owner_id = teacher and day = today;
    return jsonb_build_object('allowed', false, 'reason', 'service-limit', 'remaining', 0);
  end if;

  return jsonb_build_object('allowed', true, 'reason', null, 'remaining', per_teacher - n);
end;
$$;

-- Removes the caller's account. Every table above cascades from auth.users.
create function savod.delete_my_account() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then
    raise exception 'not signed in' using errcode = '28000';
  end if;
  delete from auth.users where id = auth.uid();
end;
$$;

-- ------------------------------------------------------------------ grants

-- Functions are executable by everyone unless revoked.
revoke all on all functions in schema savod from public;
revoke all on all tables in schema savod from public;

grant select, insert, update, delete
  on savod.profiles, savod.classes, savod.students, savod.texts, savod.assessments
  to authenticated;
grant select on savod.latest_assessments, savod.speech_usage to authenticated;
grant execute on function savod.claim_transcription(), savod.delete_my_account() to authenticated;

commit;
