-- GCI India: Exams & Questions (mock tests) + Awards.   Run once in Supabase -> SQL Editor (after 004). Safe to re-run.
-- Admin creates an exam, adds questions (one by one or Excel/CSV), selects students and SENDS it.
-- Students see it under "My mock tests", take it with a timer, and the server marks it (correct answers never reach the browser before submit).
-- Admin creates awards and SENDS them to selected students; students see them under "My awards".

create table if not exists public.gci_exams (
  id bigint generated always as identity primary key,
  title text not null check (char_length(title) between 2 and 150),
  course_id int references public.courses(id) on delete set null,
  description text not null default '' check (char_length(description) <= 2000),
  duration_min int not null default 30 check (duration_min between 1 and 600),
  pass_percent int not null default 40 check (pass_percent between 0 and 100),
  negative_marks numeric(4,2) not null default 0 check (negative_marks >= 0 and negative_marks <= 10),
  shuffle boolean not null default true,
  published boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.gci_questions (
  id bigint generated always as identity primary key,
  exam_id bigint not null references public.gci_exams(id) on delete cascade,
  q text not null check (char_length(q) between 1 and 2000),
  opt_a text not null check (char_length(opt_a) <= 500),
  opt_b text not null check (char_length(opt_b) <= 500),
  opt_c text not null default '' check (char_length(opt_c) <= 500),
  opt_d text not null default '' check (char_length(opt_d) <= 500),
  correct char(1) not null check (correct in ('A','B','C','D')),
  marks int not null default 1 check (marks between 1 and 100),
  explanation text not null default '' check (char_length(explanation) <= 2000),
  sort int not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists gci_questions_exam_idx on public.gci_questions (exam_id, sort, id);

create table if not exists public.gci_exam_assign (
  id bigint generated always as identity primary key,
  exam_id bigint not null references public.gci_exams(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  assigned_at timestamptz not null default now(),
  unique (exam_id, user_id)
);
create index if not exists gci_exam_assign_user_idx on public.gci_exam_assign (user_id);

create table if not exists public.gci_exam_attempts (
  id bigint generated always as identity primary key,
  exam_id bigint not null references public.gci_exams(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  score numeric not null default 0,
  total numeric not null default 0,
  correct_n int not null default 0,
  wrong_n int not null default 0,
  skipped_n int not null default 0,
  percent numeric not null default 0,
  passed boolean not null default false,
  answers jsonb not null default '{}'::jsonb,
  time_taken_sec int not null default 0,
  submitted_at timestamptz not null default now()
);
create index if not exists gci_exam_attempts_exam_idx on public.gci_exam_attempts (exam_id, submitted_at desc);
create index if not exists gci_exam_attempts_user_idx on public.gci_exam_attempts (user_id, submitted_at desc);

create table if not exists public.gci_awards (
  id bigint generated always as identity primary key,
  title text not null check (char_length(title) between 2 and 120),
  description text not null default '' check (char_length(description) <= 1000),
  emoji text not null default '🏆' check (char_length(emoji) <= 8),
  color text not null default '#f59e0b' check (color ~ '^#[0-9a-fA-F]{6}$'),
  created_at timestamptz not null default now()
);

create table if not exists public.gci_award_grants (
  id bigint generated always as identity primary key,
  award_id bigint not null references public.gci_awards(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  note text not null default '' check (char_length(note) <= 500),
  granted_at timestamptz not null default now(),
  unique (award_id, user_id)
);
create index if not exists gci_award_grants_user_idx on public.gci_award_grants (user_id);

alter table public.gci_exams enable row level security;
alter table public.gci_questions enable row level security;
alter table public.gci_exam_assign enable row level security;
alter table public.gci_exam_attempts enable row level security;
alter table public.gci_awards enable row level security;
alter table public.gci_award_grants enable row level security;

-- admin: everything
do $$
declare t text;
begin
  foreach t in array array['gci_exams','gci_questions','gci_exam_assign','gci_exam_attempts','gci_awards','gci_award_grants'] loop
    execute format('drop policy if exists "admin all" on public.%I', t);
    execute format('create policy "admin all" on public.%I for all to authenticated using (public.is_admin()) with check (public.is_admin())', t);
  end loop;
end $$;

-- students: read only their own rows (questions have NO student policy on purpose: they come through gci_exam_questions)
drop policy if exists "own assign read" on public.gci_exam_assign;
create policy "own assign read" on public.gci_exam_assign for select to authenticated using (user_id = auth.uid());
drop policy if exists "own attempts read" on public.gci_exam_attempts;
create policy "own attempts read" on public.gci_exam_attempts for select to authenticated using (user_id = auth.uid());
drop policy if exists "own grants read" on public.gci_award_grants;
create policy "own grants read" on public.gci_award_grants for select to authenticated using (user_id = auth.uid());
drop policy if exists "granted award read" on public.gci_awards;
create policy "granted award read" on public.gci_awards for select to authenticated
  using (exists (select 1 from public.gci_award_grants g where g.award_id = gci_awards.id and g.user_id = auth.uid()));
drop policy if exists "assigned exam read" on public.gci_exams;
create policy "assigned exam read" on public.gci_exams for select to authenticated
  using (published and exists (select 1 from public.gci_exam_assign a where a.exam_id = gci_exams.id and a.user_id = auth.uid()));

revoke all on public.gci_exams, public.gci_questions, public.gci_exam_assign, public.gci_exam_attempts, public.gci_awards, public.gci_award_grants from anon;
grant select, insert, update, delete on public.gci_exams, public.gci_questions, public.gci_exam_assign, public.gci_exam_attempts, public.gci_awards, public.gci_award_grants to authenticated;

-- 1) the student's exam list
create or replace function public.gci_my_exams()
returns table (exam_id bigint, title text, description text, duration_min int, pass_percent int, negative_marks numeric,
               q_count bigint, total_marks bigint, assigned_at timestamptz, attempts bigint, best_percent numeric,
               last_percent numeric, last_at timestamptz, course_title text)
language sql security definer set search_path = public as $$
  select e.id, e.title, e.description, e.duration_min, e.pass_percent, e.negative_marks,
         (select count(*) from gci_questions q where q.exam_id = e.id),
         (select coalesce(sum(q.marks),0) from gci_questions q where q.exam_id = e.id),
         a.assigned_at,
         (select count(*) from gci_exam_attempts t where t.exam_id = e.id and t.user_id = auth.uid()),
         (select max(t.percent) from gci_exam_attempts t where t.exam_id = e.id and t.user_id = auth.uid()),
         (select t.percent from gci_exam_attempts t where t.exam_id = e.id and t.user_id = auth.uid() order by t.submitted_at desc limit 1),
         (select max(t.submitted_at) from gci_exam_attempts t where t.exam_id = e.id and t.user_id = auth.uid()),
         (select c.title from courses c where c.id = e.course_id)
  from gci_exam_assign a join gci_exams e on e.id = a.exam_id
  where a.user_id = auth.uid() and e.published
  order by a.assigned_at desc;
$$;

-- 2) questions WITHOUT the answers, only for an assigned + published exam
create or replace function public.gci_exam_questions(p_exam bigint)
returns table (id bigint, q text, opt_a text, opt_b text, opt_c text, opt_d text, marks int)
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from gci_exam_assign a join gci_exams e on e.id = a.exam_id
                 where a.exam_id = p_exam and a.user_id = auth.uid() and e.published) then
    raise exception 'GCI: This test is not assigned to you.';
  end if;
  return query select q.id, q.q, q.opt_a, q.opt_b, q.opt_c, q.opt_d, q.marks
               from gci_questions q where q.exam_id = p_exam order by q.sort, q.id;
end $$;

-- 3) submit: marked on the server; returns the result and the answer review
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
  for r in select * from gci_questions where exam_id = p_exam order by sort, id loop
    tot := tot + r.marks;
    ans := upper(coalesce(p_answers ->> r.id::text, ''));
    if ans not in ('A','B','C','D') then ans := ''; end if;
    if ans = '' then s := s + 1;
    elsif ans = r.correct then c := c + 1; sc := sc + r.marks;
    else w := w + 1; sc := sc - ex.negative_marks; end if;
    rev := rev || jsonb_build_object('id', r.id, 'q', r.q, 'a', r.opt_a, 'b', r.opt_b, 'c', r.opt_c, 'd', r.opt_d,
             'correct', r.correct, 'yours', ans, 'marks', r.marks, 'explanation', r.explanation);
  end loop;
  if tot = 0 then raise exception 'GCI: This test has no questions yet.'; end if;
  if sc < 0 then sc := 0; end if;
  pct := round(sc * 100 / tot, 1); ok := pct >= ex.pass_percent;
  insert into gci_exam_attempts (exam_id, user_id, score, total, correct_n, wrong_n, skipped_n, percent, passed, answers, time_taken_sec)
  values (p_exam, auth.uid(), sc, tot, c, w, s, pct, ok, coalesce(p_answers, '{}'::jsonb), greatest(0, coalesce(p_time, 0)))
  returning id into att;
  return jsonb_build_object('attempt_id', att, 'score', sc, 'total', tot, 'percent', pct, 'passed', ok, 'pass_percent', ex.pass_percent,
                            'correct', c, 'wrong', w, 'skipped', s, 'review', rev);
end $$;

-- 4) the student's awards
create or replace function public.gci_my_awards()
returns table (grant_id bigint, award_id bigint, title text, description text, emoji text, color text, note text, granted_at timestamptz)
language sql security definer set search_path = public as $$
  select g.id, a.id, a.title, a.description, a.emoji, a.color, g.note, g.granted_at
  from gci_award_grants g join gci_awards a on a.id = g.award_id
  where g.user_id = auth.uid() order by g.granted_at desc;
$$;

revoke all on function public.gci_my_exams() from public, anon;
revoke all on function public.gci_exam_questions(bigint) from public, anon;
revoke all on function public.gci_submit_exam(bigint, jsonb, int) from public, anon;
revoke all on function public.gci_my_awards() from public, anon;
grant execute on function public.gci_my_exams() to authenticated;
grant execute on function public.gci_exam_questions(bigint) to authenticated;
grant execute on function public.gci_submit_exam(bigint, jsonb, int) to authenticated;
grant execute on function public.gci_my_awards() to authenticated;
