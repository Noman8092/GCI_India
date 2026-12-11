-- GCI India: "Official test" mode. Run once in Supabase -> SQL Editor (after 014). Safe to re-run.
-- When an exam has hide_result = true:
--   * the student can submit only ONCE,
--   * after submitting they see NO score, NO correct/wrong counts and NO answer review (server never sends them),
--   * they cannot read the result through the API either; only the admin sees correct / wrong / skipped.
alter table public.gci_exams add column if not exists hide_result boolean not null default false;

create or replace function public.gci_exam_hidden(p_exam bigint) returns boolean
language sql security definer stable set search_path = public as $$
  select coalesce((select hide_result from gci_exams where id = p_exam), false);
$$;
revoke all on function public.gci_exam_hidden(bigint) from public, anon;
grant execute on function public.gci_exam_hidden(bigint) to authenticated;

-- students can read their own attempts only for practice (non-official) tests
drop policy if exists "own attempts read" on public.gci_exam_attempts;
create policy "own attempts read" on public.gci_exam_attempts for select to authenticated
  using (user_id = auth.uid() and not public.gci_exam_hidden(exam_id));

drop function if exists public.gci_my_exams();
create or replace function public.gci_my_exams()
returns table (exam_id bigint, title text, description text, duration_min int, pass_percent int, negative_marks numeric,
               q_count bigint, total_marks bigint, assigned_at timestamptz, attempts bigint, best_percent numeric,
               last_percent numeric, last_at timestamptz, course_title text, hide_result boolean)
language sql security definer set search_path = public as $$
  select e.id, e.title, e.description, e.duration_min, e.pass_percent, e.negative_marks,
         (select count(*) from gci_questions q where q.exam_id = e.id),
         (select coalesce(sum(q.marks),0) from gci_questions q where q.exam_id = e.id),
         a.assigned_at,
         (select count(*) from gci_exam_attempts t where t.exam_id = e.id and t.user_id = auth.uid()),
         case when e.hide_result then null else (select max(t.percent) from gci_exam_attempts t where t.exam_id = e.id and t.user_id = auth.uid()) end,
         case when e.hide_result then null else (select t.percent from gci_exam_attempts t where t.exam_id = e.id and t.user_id = auth.uid() order by t.submitted_at desc limit 1) end,
         (select max(t.submitted_at) from gci_exam_attempts t where t.exam_id = e.id and t.user_id = auth.uid()),
         (select c.title from courses c where c.id = e.course_id),
         e.hide_result
  from gci_exam_assign a join gci_exams e on e.id = a.exam_id
  where a.user_id = auth.uid() and e.published
  order by a.assigned_at desc;
$$;
revoke all on function public.gci_my_exams() from public, anon;
grant execute on function public.gci_my_exams() to authenticated;

create or replace function public.gci_exam_questions(p_exam bigint)
returns table (id bigint, q text, opt_a text, opt_b text, opt_c text, opt_d text, marks int)
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from gci_exam_assign a join gci_exams e on e.id = a.exam_id
                 where a.exam_id = p_exam and a.user_id = auth.uid() and e.published) then
    raise exception 'GCI: This test is not assigned to you.';
  end if;
  if gci_exam_hidden(p_exam) and exists (select 1 from gci_exam_attempts t where t.exam_id = p_exam and t.user_id = auth.uid()) then
    raise exception 'GCI: You have already submitted this test.';
  end if;
  return query select q.id, q.q, q.opt_a, q.opt_b, q.opt_c, q.opt_d, q.marks
               from gci_questions q where q.exam_id = p_exam order by q.sort, q.id;
end $$;

create or replace function public.gci_submit_exam(p_exam bigint, p_answers jsonb, p_time int default 0)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  ex gci_exams%rowtype; r record; ans text; sc numeric := 0; tot numeric := 0;
  c int := 0; w int := 0; s int := 0; pct numeric; ok boolean; rev jsonb := '[]'::jsonb; att bigint;
begin
  select e.* into ex from gci_exams e join gci_exam_assign a on a.exam_id = e.id
   where e.id = p_exam and a.user_id = auth.uid() and e.published;
  if not found then raise exception 'GCI: This test is not assigned to you.'; end if;
  if ex.hide_result and exists (select 1 from gci_exam_attempts t where t.exam_id = p_exam and t.user_id = auth.uid()) then
    raise exception 'GCI: You have already submitted this test.';
  end if;
  for r in select * from gci_questions where exam_id = p_exam order by sort, id loop
    tot := tot + r.marks;
    ans := upper(coalesce(p_answers ->> r.id::text, ''));
    if ans not in ('A','B','C','D') then ans := ''; end if;
    if ans = '' then s := s + 1;
    elsif ans = r.correct then c := c + 1; sc := sc + r.marks;
    else w := w + 1; sc := sc - ex.negative_marks; end if;
    if not ex.hide_result then
      rev := rev || jsonb_build_object('id', r.id, 'q', r.q, 'a', r.opt_a, 'b', r.opt_b, 'c', r.opt_c, 'd', r.opt_d,
               'correct', r.correct, 'yours', ans, 'marks', r.marks, 'explanation', r.explanation);
    end if;
  end loop;
  if tot = 0 then raise exception 'GCI: This test has no questions yet.'; end if;
  if sc < 0 then sc := 0; end if;
  pct := round(sc * 100 / tot, 1); ok := pct >= ex.pass_percent;
  insert into gci_exam_attempts (exam_id, user_id, score, total, correct_n, wrong_n, skipped_n, percent, passed, answers, time_taken_sec)
  values (p_exam, auth.uid(), sc, tot, c, w, s, pct, ok, coalesce(p_answers, '{}'::jsonb), greatest(0, coalesce(p_time, 0)))
  returning id into att;
  if ex.hide_result then return jsonb_build_object('attempt_id', att, 'hidden', true); end if;
  return jsonb_build_object('attempt_id', att, 'score', sc, 'total', tot, 'percent', pct, 'passed', ok, 'pass_percent', ex.pass_percent,
                            'correct', c, 'wrong', w, 'skipped', s, 'review', rev);
end $$;
revoke all on function public.gci_submit_exam(bigint, jsonb, int) from public, anon;
grant execute on function public.gci_submit_exam(bigint, jsonb, int) to authenticated;
