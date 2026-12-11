-- GCI India V9 repair: restore admin lesson CRUD and provide admin certificate issuance by Supabase Auth user UUID.
-- Run once in Supabase -> SQL Editor. Safe to re-run.
-- Requires public.is_admin() from 004_admin_and_courses.sql.

alter table public.lessons enable row level security;
drop policy if exists "admin manage lessons" on public.lessons;
create policy "admin manage lessons" on public.lessons
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

grant select, insert, update, delete on public.lessons to authenticated;
grant usage, select on sequence public.lessons_id_seq to authenticated;

-- Admins can issue a course certificate for a student's Auth UUID.
-- The student must be enrolled and must have completed every currently published lesson.
create or replace function public.gci_admin_issue_course_certificate(
  p_user_id uuid,
  p_course_id int
) returns public.certificates
language plpgsql
security definer
set search_path = public
as $$
declare
  cert public.certificates;
  needed int;
  completed int;
  student_name text;
begin
  if not public.is_admin() then
    raise exception 'GCI: Only administrators can issue certificates.';
  end if;
  if p_user_id is null or p_course_id is null then
    raise exception 'GCI: Student User ID and Course ID are required.';
  end if;
  if not exists (select 1 from public.enrollments where user_id = p_user_id and course_id = p_course_id) then
    raise exception 'GCI: This student is not enrolled in the selected course.';
  end if;
  select count(*) into needed from public.lessons where course_id = p_course_id;
  select count(*) into completed
    from public.lesson_progress lp
    join public.lessons l on l.id = lp.lesson_id and l.course_id = lp.course_id
   where lp.user_id = p_user_id and lp.course_id = p_course_id;
  if needed = 0 or completed < needed then
    raise exception 'GCI: The student must complete all published lessons before certificate issuance.';
  end if;
  select * into cert from public.certificates
   where user_id = p_user_id and course_id = p_course_id;
  if found then return cert; end if;
  select coalesce(nullif(p.full_name, ''), split_part(u.email, '@', 1), 'Student')
    into student_name
    from auth.users u left join public.profiles p on p.id = u.id
   where u.id = p_user_id;
  if student_name is null then raise exception 'GCI: Supabase Auth User ID was not found.'; end if;
  insert into public.certificates (roll_no, user_id, course_id, student_name)
  values ('GCI-' || to_char(now(), 'YYYY') || '-' ||
          lpad(nextval('public.certificate_seq')::text, 5, '0'),
          p_user_id, p_course_id, student_name)
  on conflict (user_id, course_id) do update set user_id = excluded.user_id
  returning * into cert;
  return cert;
end;
$$;
revoke all on function public.gci_admin_issue_course_certificate(uuid, int) from public, anon;
grant execute on function public.gci_admin_issue_course_certificate(uuid, int) to authenticated;
