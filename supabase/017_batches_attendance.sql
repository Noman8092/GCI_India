-- GCI India: Batches & Attendance.  Run once in Supabase -> SQL Editor (after 004). Safe to re-run.
-- Admin creates batches, adds students to them, and marks daily attendance (present / absent / leave).
-- A student can only read THEIR OWN batch and THEIR OWN attendance.

create table if not exists public.gci_batches (
  id bigint generated always as identity primary key,
  name text not null check (char_length(name) between 2 and 100),
  course_id int references public.courses(id) on delete set null,
  timing text not null default '' check (char_length(timing) <= 100),
  teacher text not null default '' check (char_length(teacher) <= 80),
  start_date date,
  end_date date,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create table if not exists public.gci_batch_students (
  id bigint generated always as identity primary key,
  batch_id bigint not null references public.gci_batches(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  joined_at timestamptz not null default now(),
  unique (batch_id, user_id)
);
create index if not exists gci_batch_students_user_idx on public.gci_batch_students (user_id);
create table if not exists public.gci_attendance (
  id bigint generated always as identity primary key,
  batch_id bigint not null references public.gci_batches(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null,
  status text not null check (status in ('present','absent','leave')),
  marked_at timestamptz not null default now(),
  unique (batch_id, user_id, day)
);
create index if not exists gci_attendance_batch_day_idx on public.gci_attendance (batch_id, day);
create index if not exists gci_attendance_user_idx on public.gci_attendance (user_id, day desc);

alter table public.gci_batches enable row level security;
alter table public.gci_batch_students enable row level security;
alter table public.gci_attendance enable row level security;

do $$ declare t text; begin
  foreach t in array array['gci_batches','gci_batch_students','gci_attendance'] loop
    execute format('drop policy if exists "admin all" on public.%I', t);
    execute format('create policy "admin all" on public.%I for all to authenticated using (public.is_admin()) with check (public.is_admin())', t);
  end loop; end $$;

drop policy if exists "own membership read" on public.gci_batch_students;
create policy "own membership read" on public.gci_batch_students for select to authenticated using (user_id = auth.uid());
drop policy if exists "own batch read" on public.gci_batches;
create policy "own batch read" on public.gci_batches for select to authenticated
  using (exists (select 1 from public.gci_batch_students m where m.batch_id = gci_batches.id and m.user_id = auth.uid()));
drop policy if exists "own attendance read" on public.gci_attendance;
create policy "own attendance read" on public.gci_attendance for select to authenticated using (user_id = auth.uid());

revoke all on public.gci_batches, public.gci_batch_students, public.gci_attendance from anon;
grant select, insert, update, delete on public.gci_batches, public.gci_batch_students, public.gci_attendance to authenticated;
