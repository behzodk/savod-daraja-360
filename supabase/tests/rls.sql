-- Run by run.sh on a throwaway cluster. Any failed check aborts with an error.
\set A '''aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'''
\set B '''bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'''
set client_min_messages = notice;
\pset tuples_only on
\pset format unaligned
\o /dev/null

create schema test;
grant usage on schema test to anon, authenticated;

create function test.ok(condition boolean, label text) returns void language plpgsql as $$
begin
  if condition is not true then raise exception 'FAIL %', label; end if;
  raise info 'ok   %', label;
end $$;

-- Passes only when the statement fails with exactly this SQLSTATE.
create function test.fails(statement text, state text, label text) returns void language plpgsql as $$
declare got text := 'no error';
begin
  begin
    execute statement;
  exception when others then got := sqlstate;
  end;
  if got <> state then raise exception 'FAIL % (expected %, got %)', label, state, got; end if;
  raise info 'ok   %', label;
end $$;

-- Passes only when the statement runs and touches exactly n rows.
create function test.touches(statement text, n bigint, label text) returns void language plpgsql as $$
declare got bigint;
begin
  execute statement;
  get diagnostics got = row_count;
  if got <> n then raise exception 'FAIL % (expected % rows, got %)', label, n, got; end if;
  raise info 'ok   %', label;
end $$;

create function test.passage() returns jsonb language sql immutable as $$
  select '{"id":"t","title":"T","grade":1,"body":"bir ikki","events":[],"questions":[]}'::jsonb $$;

insert into auth.users values (:A, 'a@test'), (:B, 'b@test');

-- ------------------------------------------------------------------ teacher A works normally
set role authenticated;
select set_config('request.jwt.claim.sub', :A, false);

insert into savod.profiles (full_name) values ('Teacher A');
insert into savod.classes (id, name, grade, target_wcpm)
  values ('a1000000-0000-4000-8000-000000000001', '2-A', 2, 60);
insert into savod.students (id, class_id, name, position) values
  ('a2000000-0000-4000-8000-000000000001', 'a1000000-0000-4000-8000-000000000001', 'Pupil 1', 1),
  ('a2000000-0000-4000-8000-000000000002', 'a1000000-0000-4000-8000-000000000001', 'Pupil 2', 2);
insert into savod.texts (id, title, grade, body)
  values ('a3000000-0000-4000-8000-000000000001', 'Own text', 2, 'Bir ikki uch.');
insert into savod.assessments (id, student_id, passage, word_count, seconds, last_word, retell, answers, assessed_at) values
  ('a4000000-0000-4000-8000-000000000001', 'a2000000-0000-4000-8000-000000000001', test.passage(), 2, 30, 1, '{t,f}', '{full,null,no}', now() - interval '1 day'),
  ('a4000000-0000-4000-8000-000000000002', 'a2000000-0000-4000-8000-000000000001', test.passage(), 2, 25, 1, null, '{}', now());
select test.ok((select owner_id = auth.uid() from savod.classes), 'owner is filled in from the session');
select test.ok((select array_agg(id::text) = '{a4000000-0000-4000-8000-000000000002}' from savod.latest_assessments),
  'latest result per pupil');

insert into savod.assessments (id, student_id, passage, word_count, seconds, last_word)
  values ('a4000000-0000-4000-8000-000000000002', 'a2000000-0000-4000-8000-000000000001', test.passage(), 2, 20, 0)
  on conflict (id) do update set seconds = excluded.seconds, last_word = excluded.last_word;
select test.ok((select count(*) = 2 from savod.assessments), 'saving twice keeps one row');
select test.ok((select seconds = 20 from savod.assessments where id = 'a4000000-0000-4000-8000-000000000002'), 'and the later values');

-- ------------------------------------------------------------------ teacher B is locked out
select set_config('request.jwt.claim.sub', :B, false);

select test.touches(format('select * from savod.%I', t), 0, 'B cannot read ' || t)
  from unnest(array['profiles', 'classes', 'students', 'texts', 'assessments', 'latest_assessments', 'speech_usage']) t;
select test.touches(format('update savod.%I set updated_at = now()', t), 0, 'B cannot update ' || t)
  from unnest(array['profiles', 'classes', 'students', 'texts', 'assessments']) t;
select test.touches(format('delete from savod.%I', t), 0, 'B cannot delete ' || t)
  from unnest(array['profiles', 'classes', 'students', 'texts', 'assessments']) t;

select test.fails(format('insert into savod.profiles (owner_id) values (%L)', :A), '42501', 'B cannot insert a profile as A');
select test.fails(format('insert into savod.classes (owner_id, name, grade) values (%L, ''x'', 1)', :A), '42501', 'B cannot insert a class as A');
select test.fails(format($$insert into savod.students (owner_id, class_id, name, position)
  values (%L, 'a1000000-0000-4000-8000-000000000001', 'x', 3)$$, :A), '42501', 'B cannot insert a pupil as A');
select test.fails(format('insert into savod.texts (owner_id, title, grade, body) values (%L, ''x'', 1, ''x'')', :A), '42501', 'B cannot insert a text as A');
select test.fails(format($$insert into savod.assessments (id, owner_id, student_id, passage, word_count, seconds)
  values (gen_random_uuid(), %L, 'a2000000-0000-4000-8000-000000000001', test.passage(), 2, 1)$$, :A), '42501', 'B cannot insert a result as A');

select test.fails($$insert into savod.students (class_id, name, position)
  values ('a1000000-0000-4000-8000-000000000001', 'x', 1)$$, '23503', 'B cannot put a pupil in A''s class');
select test.fails($$insert into savod.assessments (id, student_id, passage, word_count, seconds)
  values (gen_random_uuid(), 'a2000000-0000-4000-8000-000000000001', test.passage(), 2, 1)$$, '23503', 'B cannot attach a result to A''s pupil');
select test.fails($$insert into savod.assessments (id, student_id, passage, word_count, seconds)
  values ('a4000000-0000-4000-8000-000000000001', 'a2000000-0000-4000-8000-000000000001', test.passage(), 2, 1)
  on conflict (id) do update set seconds = 1$$, '42501', 'B cannot overwrite A''s result by reusing its id');

insert into savod.classes (id, name, grade) values ('b1000000-0000-4000-8000-000000000001', '1-B', 1);
insert into savod.students (id, class_id, name, position)
  values ('b2000000-0000-4000-8000-000000000001', 'b1000000-0000-4000-8000-000000000001', 'Pupil B', 1);
select test.fails(format('update savod.classes set owner_id = %L', :A), '42501', 'B cannot give a class to A');
select test.fails($$update savod.students set class_id = 'a1000000-0000-4000-8000-000000000001'$$, '23503', 'B cannot move a pupil to A''s class');

select test.fails($$insert into savod.speech_usage values (auth.uid(), current_date, 0)$$, '42501', 'B cannot write the usage counter');
select test.fails('select * from savod.speech_total', '42501', 'B cannot read the service total');

-- ------------------------------------------------------------------ anon and an empty session
select set_config('request.jwt.claim.sub', '', false);
select test.touches('select * from savod.students', 0, 'authenticated without a user sees nothing');
select test.fails('select savod.claim_transcription()', '28000', 'no quota without a user');
select test.fails('select savod.delete_my_account()', '28000', 'no account deletion without a user');

reset role;
select test.ok(not has_schema_privilege('anon', 'savod', 'usage,create'), 'anon has no access to the schema');
select test.ok(not exists (
  select from pg_class c, unnest(array['select', 'insert', 'update', 'delete', 'truncate', 'references', 'trigger']) p
  where c.relnamespace = 'savod'::regnamespace and c.relkind in ('r', 'v') and has_table_privilege('anon', c.oid, p)),
  'anon has no privilege on any table or view');
select test.ok(not exists (
  select from pg_proc where pronamespace = 'savod'::regnamespace and has_function_privilege('anon', oid, 'execute')),
  'anon can execute no function');
select test.ok((select bool_and(relrowsecurity) from pg_class where relnamespace = 'savod'::regnamespace and relkind = 'r'),
  'row level security is on for every table');
select test.ok((select bool_and(proconfig = array['search_path=""']) from pg_proc where pronamespace = 'savod'::regnamespace),
  'every function has an empty search_path');
set role anon;
select test.fails('select * from savod.students', '42501', 'anon cannot read');
select test.fails('insert into savod.classes (name, grade) values (''x'', 1)', '42501', 'anon cannot insert');
select test.fails('select savod.claim_transcription()', '42501', 'anon cannot claim a transcription');
select test.fails('select savod.delete_my_account()', '42501', 'anon cannot delete accounts');
reset role;

-- ------------------------------------------------------------------ input checks
set role authenticated;
select set_config('request.jwt.claim.sub', :A, false);
select test.fails('insert into savod.classes (name, grade) values (''x'', 5)', '23514', 'grade 5 is refused');
select test.fails('insert into savod.classes (name, grade) values (''  '', 1)', '23514', 'blank class name is refused');
select test.fails('update savod.students set name = repeat(''x'', 121)', '23514', 'long name is refused');
select test.fails('update savod.texts set events = ''{}''', '23514', 'events must be a list');
select test.fails('update savod.assessments set last_word = 2', '23514', 'last word outside the text is refused');
select test.fails('update savod.assessments set answers = ''{maybe}''', '23514', 'unknown answer is refused');
select test.fails('update savod.assessments set marks = ''"x"''', '23514', 'marks must be a list');
select test.fails('update savod.assessments set passage = ''{}''', '23514', 'incomplete passage is refused');
select test.touches($$update savod.assessments set speech = '{"model":"m","timings":[],"repeats":[],"pauses":[]}'
  where id = 'a4000000-0000-4000-8000-000000000002'$$, 1, 'word timings can be stored');
select test.ok((select speech ->> 'model' = 'm' from savod.latest_assessments),
  'and the latest result shows them');
select test.touches('update savod.assessments set speech = null', 2, 'and they can be absent');
select test.fails('update savod.assessments set speech = ''[]''', '23514', 'speech must be an object');
select test.fails('update savod.assessments set speech = ''{}''', '23514', 'empty speech is refused');
select test.fails($$update savod.assessments set speech = '{"model":"m","timings":[],"repeats":{},"pauses":[]}'$$,
  '23514', 'speech lists must be arrays');
select test.fails($$update savod.assessments set speech = jsonb_build_object('model', repeat('x', 65536),
  'timings', '[]'::jsonb, 'repeats', '[]'::jsonb, 'pauses', '[]'::jsonb)$$,
  '23514', 'oversized speech is refused');
select test.fails($$insert into savod.classes (name, grade) select 'x', 1 from generate_series(1, 30)$$, 'SV001', 'row limit is enforced');
select test.ok((select count(*) = 1 from savod.classes), 'and nothing of that insert remains');

-- ------------------------------------------------------------------ quota
select test.ok(savod.claim_transcription() ->> 'reason' = 'no-consent', 'no transcription without consent');
update savod.profiles set speech_consent_at = now();
select test.ok((select count(*) = 40 from (select savod.claim_transcription() c from generate_series(1, 41)) x where c ->> 'allowed' = 'true'),
  '40 transcriptions a day');
select test.ok(savod.claim_transcription() ->> 'reason' = 'daily-limit', 'then the daily limit');
select test.ok((select used = 40 from savod.speech_usage), 'refused calls are not counted');
reset role;
update savod.speech_total set used = 1500;
update savod.speech_usage set used = 5;
set role authenticated;
select test.ok(savod.claim_transcription() ->> 'reason' = 'service-limit', 'the service total stops everyone');
select test.ok((select used = 5 from savod.speech_usage), 'without charging the teacher');
reset role;
update savod.speech_total set used = 40;
set role authenticated;

-- ------------------------------------------------------------------ deletion
update savod.classes set archived_at = now();
select test.ok((select count(*) = 2 from savod.assessments), 'archiving a class keeps its history');
delete from savod.students where id = 'a2000000-0000-4000-8000-000000000001';
select test.ok((select count(*) = 0 from savod.assessments), 'deleting a pupil deletes the results');
insert into savod.assessments (id, student_id, passage, word_count, seconds)
  values (gen_random_uuid(), 'a2000000-0000-4000-8000-000000000002', test.passage(), 2, 1);
select savod.delete_my_account();
select test.fails('insert into savod.classes (name, grade) values (''x'', 1)', '23503', 'a deleted account cannot write with its old token');
reset role;
select test.ok(not exists (select from auth.users where id = :A), 'the account is gone');
select test.ok((select count(*) = 0 from savod.profiles), 'and its profile');
select test.ok((select array_agg(owner_id) = array[:B::uuid] from savod.classes), 'and its classes, but not B''s');
select test.ok((select array_agg(owner_id) = array[:B::uuid] from savod.students), 'and its pupils, but not B''s');
select test.ok((select count(*) = 0 from savod.texts), 'and its texts');
select test.ok((select count(*) = 0 from savod.assessments), 'and its results');
select test.ok((select count(*) = 0 from savod.speech_usage), 'and its usage');
drop schema test cascade;
