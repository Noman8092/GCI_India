-- GCI India: Downloads (syllabus, forms, notes...) + Internship.  Run once in Supabase -> SQL Editor (after 004). Safe to re-run.
-- DOWNLOADS: admin uploads a file (or adds a link), chooses Everyone / selected students, students Read or Download it.
--            Admin sees who downloaded and can DELETE the file (the stored file is removed too, so storage stays light).
-- INTERNSHIP: admin posts internships, students apply, admin shortlists / selects / rejects and can delete old data.

-- ---------- Downloads ----------
create table if not exists public.gci_downloads (
  id bigint generated always as identity primary key,
  title text not null check (char_length(title) between 2 and 150),
  category text not null default 'Syllabus' check (char_length(category) <= 40),
  description text not null default '' check (char_length(description) <= 500),
  file_path text,
  file_name text not null default '' check (char_length(file_name) <= 200),
  file_size bigint not null default 0,
  link text not null default '' check (char_length(link) <= 500),
  audience text not null default 'all' check (audience in ('all','selected')),
  course_id int references public.courses(id) on delete set null,
  created_at timestamptz not null default now(),
  check (file_path is not null or link <> '')
);
create table if not exists public.gci_download_targets (
  id bigint generated always as identity primary key,
  download_id bigint not null references public.gci_downloads(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  unique (download_id, user_id)
);
create index if not exists gci_download_targets_user_idx on public.gci_download_targets (user_id);
create table if not exists public.gci_download_log (
  id bigint generated always as identity primary key,
  download_id bigint not null references public.gci_downloads(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  first_at timestamptz not null default now(),
  unique (download_id, user_id)
);
alter table public.gci_downloads enable row level security;
alter table public.gci_download_targets enable row level security;
alter table public.gci_download_log enable row level security;
do $$ declare t text; begin
  foreach t in array array['gci_downloads','gci_download_targets','gci_download_log'] loop
    execute format('drop policy if exists "admin all" on public.%I', t);
    execute format('create policy "admin all" on public.%I for all to authenticated using (public.is_admin()) with check (public.is_admin())', t);
  end loop; end $$;
drop policy if exists "download read" on public.gci_downloads;
create policy "download read" on public.gci_downloads for select to authenticated
  using (audience = 'all' or exists (select 1 from public.gci_download_targets t where t.download_id = gci_downloads.id and t.user_id = auth.uid()));
drop policy if exists "own target read" on public.gci_download_targets;
create policy "own target read" on public.gci_download_targets for select to authenticated using (user_id = auth.uid());
drop policy if exists "own log read" on public.gci_download_log;
create policy "own log read" on public.gci_download_log for select to authenticated using (user_id = auth.uid());
revoke all on public.gci_downloads, public.gci_download_targets, public.gci_download_log from anon;
grant select, insert, update, delete on public.gci_downloads, public.gci_download_targets, public.gci_download_log to authenticated;

create or replace function public.gci_download_mark(p_id bigint) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from gci_downloads d where d.id = p_id and (d.audience = 'all' or exists (select 1 from gci_download_targets t where t.download_id = d.id and t.user_id = auth.uid()))) then
    raise exception 'GCI: File not available.';
  end if;
  insert into gci_download_log (download_id, user_id) values (p_id, auth.uid()) on conflict do nothing;
end $$;
revoke all on function public.gci_download_mark(bigint) from public, anon;
grant execute on function public.gci_download_mark(bigint) to authenticated;

-- private storage bucket (20 MB per file)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('gci-downloads', 'gci-downloads', false, 20971520, array['application/pdf','application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/vnd.ms-excel','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','application/vnd.ms-powerpoint','application/vnd.openxmlformats-officedocument.presentationml.presentation','application/zip','image/jpeg','image/png','text/plain'])
on conflict (id) do update set file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types, public = false;
drop policy if exists "gci dl admin" on storage.objects;
create policy "gci dl admin" on storage.objects for all to authenticated
  using (bucket_id = 'gci-downloads' and public.is_admin()) with check (bucket_id = 'gci-downloads' and public.is_admin());
drop policy if exists "gci dl student read" on storage.objects;
create policy "gci dl student read" on storage.objects for select to authenticated
  using (bucket_id = 'gci-downloads' and exists (select 1 from public.gci_downloads d where d.file_path = storage.objects.name
         and (d.audience = 'all' or exists (select 1 from public.gci_download_targets t where t.download_id = d.id and t.user_id = auth.uid()))));

-- ---------- Internship ----------
create table if not exists public.gci_internships (
  id bigint generated always as identity primary key,
  title text not null check (char_length(title) between 2 and 120),
  org text not null default '' check (char_length(org) <= 120),
  description text not null default '' check (char_length(description) <= 2000),
  skills text not null default '' check (char_length(skills) <= 300),
  duration text not null default '' check (char_length(duration) <= 60),
  mode text not null default 'Onsite' check (mode in ('Onsite','Online','Hybrid')),
  stipend text not null default '' check (char_length(stipend) <= 60),
  seats int not null default 0 check (seats >= 0),
  last_date date,
  status text not null default 'open' check (status in ('open','closed')),
  created_at timestamptz not null default now()
);
create table if not exists public.gci_internship_apps (
  id bigint generated always as identity primary key,
  internship_id bigint not null references public.gci_internships(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  message text not null default '' check (char_length(message) <= 1000),
  resume_link text not null default '' check (char_length(resume_link) <= 500),
  status text not null default 'applied' check (status in ('applied','shortlisted','selected','rejected')),
  admin_note text not null default '' check (char_length(admin_note) <= 300),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (internship_id, user_id)
);
create index if not exists gci_internship_apps_user_idx on public.gci_internship_apps (user_id);
alter table public.gci_internships enable row level security;
alter table public.gci_internship_apps enable row level security;
do $$ declare t text; begin
  foreach t in array array['gci_internships','gci_internship_apps'] loop
    execute format('drop policy if exists "admin all" on public.%I', t);
    execute format('create policy "admin all" on public.%I for all to authenticated using (public.is_admin()) with check (public.is_admin())', t);
  end loop; end $$;
drop policy if exists "internship read" on public.gci_internships;
create policy "internship read" on public.gci_internships for select to authenticated
  using (status = 'open' or exists (select 1 from public.gci_internship_apps a where a.internship_id = gci_internships.id and a.user_id = auth.uid()));
drop policy if exists "own app read" on public.gci_internship_apps;
create policy "own app read" on public.gci_internship_apps for select to authenticated using (user_id = auth.uid());
drop policy if exists "own app withdraw" on public.gci_internship_apps;
create policy "own app withdraw" on public.gci_internship_apps for delete to authenticated using (user_id = auth.uid() and status = 'applied');
revoke all on public.gci_internships, public.gci_internship_apps from anon;
grant select, insert, update, delete on public.gci_internships, public.gci_internship_apps to authenticated;

create or replace function public.gci_internship_apply(p_id bigint, p_message text, p_resume text default '') returns void
language plpgsql security definer set search_path = public as $$
declare i gci_internships%rowtype;
begin
  select * into i from gci_internships where id = p_id;
  if not found or i.status <> 'open' then raise exception 'GCI: This internship is not open.'; end if;
  if i.last_date is not null and i.last_date < (now() at time zone 'Asia/Kolkata')::date then raise exception 'GCI: The last date to apply is over.'; end if;
  if exists (select 1 from gci_internship_apps where internship_id = p_id and user_id = auth.uid()) then raise exception 'GCI: You have already applied.'; end if;
  insert into gci_internship_apps (internship_id, user_id, message, resume_link)
  values (p_id, auth.uid(), left(btrim(coalesce(p_message, '')), 1000), left(btrim(coalesce(p_resume, '')), 500));
end $$;
revoke all on function public.gci_internship_apply(bigint, text, text) from public, anon;
grant execute on function public.gci_internship_apply(bigint, text, text) to authenticated;
