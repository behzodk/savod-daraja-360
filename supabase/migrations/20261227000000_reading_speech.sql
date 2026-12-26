-- The rhythm of a checked recording: word timings, repeats and pauses. No audio, no heard words.

begin;

alter table savod.assessments add column speech jsonb
  constraint assessments_speech check (
    -- A missing key makes jsonb_typeof null, which a check would let through.
    speech is null or (
      jsonb_typeof(speech) = 'object'
      and coalesce(jsonb_typeof(speech -> 'timings'), '') = 'array'
      and coalesce(jsonb_typeof(speech -> 'repeats'), '') = 'array'
      and coalesce(jsonb_typeof(speech -> 'pauses'), '') = 'array'
      and octet_length(speech::text) <= 65536));

-- A view keeps the columns it was made with, so it is made again to include the new one.
drop view savod.latest_assessments;
create view savod.latest_assessments with (security_invoker = true) as
  select distinct on (a.student_id) a.*, s.class_id
  from savod.assessments a
  join savod.students s on s.id = a.student_id and s.owner_id = a.owner_id
  order by a.student_id, a.assessed_at desc, a.id;

revoke all on savod.latest_assessments from public;
grant select on savod.latest_assessments to authenticated;

commit;
