-- 020: Multi-Branch / Franchise Center Admin System (with strict Row Level Security isolation).
-- Run ONCE in Supabase -> SQL Editor, AFTER 004, 011, 013, 014, 016, 017, 018, 019. Safe to re-run.
--
-- Architecture:
--   * Super Admin (profiles.is_admin = true) sees & manages EVERYTHING (HQ + all Centers/Branches).
--   * Center Admin (approved owner in public.gci_centers) gets their own /center panel and can ONLY
--     read/write records belonging to their own center_id (enforced at PostgreSQL RLS + RPC level).
--   * Center Admins CANNOT see HQ data (center_id IS NULL) or any other Center's data.
--   * Super Admin can Approve, Reject, Suspend, Edit, Inspect, or Delete any Center at any time.

create sequence if not exists public.gci_center_seq start 1;

create table if not exists public.gci_centers (
  id bigint generated always as identity primary key,
  center_code text not null unique default (
    'GCI-BR-' || lpad(nextval('public.gci_center_seq')::text, 3, '0')),
  name text not null check (char_length(name) between 2 and 120),
  owner_user_id uuid unique references auth.users(id) on delete set null,
  owner_name text not null check (char_length(owner_name) between 2 and 100),
  mobile text not null check (mobile ~ '^[6-9][0-9]{9}$'),
  email text not null default '' check (char_length(email) <= 120),
  city text not null default '' check (char_length(city) <= 80),
  state text not null default '' check (char_length(state) <= 60),
  address text not null default '' check (char_length(address) <= 300),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'suspended')),
  max_students int not null default 0 check (max_students >= 0),
  admin_note text not null default '' check (char_length(admin_note) <= 500),
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists gci_centers_status_idx on public.gci_centers (status, created_at desc);
create index if not exists gci_centers_owner_idx on public.gci_centers (owner_user_id);

create or replace function public.gci_centers_touch() returns trigger language plpgsql as $$
begin new.updated_at := now(); return new; end $$;
drop trigger if exists gci_centers_touch on public.gci_centers;
create trigger gci_centers_touch before update on public.gci_centers
  for each row execute function public.gci_centers_touch();

-- ---------- 1. Add center_id foreign key to tenant-scoped tables ----------
alter table public.profiles        add column if not exists center_id bigint references public.gci_centers(id) on delete set null;
alter table public.gci_admissions  add column if not exists center_id bigint references public.gci_centers(id) on delete set null;
alter table public.gci_batches     add column if not exists center_id bigint references public.gci_centers(id) on delete set null;
alter table public.gci_fees        add column if not exists center_id bigint references public.gci_centers(id) on delete set null;
alter table public.gci_exams       add column if not exists center_id bigint references public.gci_centers(id) on delete set null;
alter table public.gci_awards      add column if not exists center_id bigint references public.gci_centers(id) on delete set null;
alter table public.gci_downloads   add column if not exists center_id bigint references public.gci_centers(id) on delete set null;
alter table public.gci_tickets     add column if not exists center_id bigint references public.gci_centers(id) on delete set null;

create index if not exists profiles_center_idx       on public.profiles (center_id);
create index if not exists gci_admissions_center_idx on public.gci_admissions (center_id, status);
create index if not exists gci_batches_center_idx    on public.gci_batches (center_id);
create index if not exists gci_fees_center_idx       on public.gci_fees (center_id);
create index if not exists gci_exams_center_idx      on public.gci_exams (center_id);
create index if not exists gci_awards_center_idx     on public.gci_awards (center_id);
create index if not exists gci_downloads_center_idx  on public.gci_downloads (center_id);
create index if not exists gci_tickets_center_idx    on public.gci_tickets (center_id, status);

-- ---------- 2. Helper functions for Center RLS ----------
create or replace function public.my_center_id() returns bigint
language sql security definer stable set search_path = public as $$
  select id from public.gci_centers
   where owner_user_id = auth.uid() and status = 'approved'
   limit 1
$$;

create or replace function public.is_center_admin() returns boolean
language sql security definer stable set search_path = public as $$
  select public.my_center_id() is not null
$$;

create or replace function public.is_center_student(p_uid uuid) returns boolean
language sql security definer stable set search_path = public as $$
  select exists (
    select 1 from public.profiles p
     where p.id = p_uid
       and p.center_id is not null
       and p.center_id = public.my_center_id()
       and not p.is_admin
  )
$$;

create or replace function public.is_my_center_batch(p_id bigint) returns boolean
language sql security definer stable set search_path = public as $$
  select exists (select 1 from public.gci_batches where id = p_id and center_id is not null and center_id = public.my_center_id())
$$;

create or replace function public.is_my_center_fee(p_id bigint) returns boolean
language sql security definer stable set search_path = public as $$
  select exists (select 1 from public.gci_fees where id = p_id and center_id is not null and center_id = public.my_center_id())
$$;

create or replace function public.is_my_center_exam(p_id bigint) returns boolean
language sql security definer stable set search_path = public as $$
  select exists (select 1 from public.gci_exams where id = p_id and center_id is not null and center_id = public.my_center_id())
$$;

create or replace function public.is_my_center_award(p_id bigint) returns boolean
language sql security definer stable set search_path = public as $$
  select exists (select 1 from public.gci_awards where id = p_id and center_id is not null and center_id = public.my_center_id())
$$;

create or replace function public.is_my_center_download(p_id bigint) returns boolean
language sql security definer stable set search_path = public as $$
  select exists (select 1 from public.gci_downloads where id = p_id and center_id is not null and center_id = public.my_center_id())
$$;

create or replace function public.is_my_center_ticket(p_id bigint) returns boolean
language sql security definer stable set search_path = public as $$
  select exists (select 1 from public.gci_tickets where id = p_id and center_id is not null and center_id = public.my_center_id())
$$;

revoke all on function public.my_center_id() from public;
revoke all on function public.is_center_admin() from public;
revoke all on function public.is_center_student(uuid) from public;
revoke all on function public.is_my_center_batch(bigint) from public;
revoke all on function public.is_my_center_fee(bigint) from public;
revoke all on function public.is_my_center_exam(bigint) from public;
revoke all on function public.is_my_center_award(bigint) from public;
revoke all on function public.is_my_center_download(bigint) from public;
revoke all on function public.is_my_center_ticket(bigint) from public;
grant execute on function public.my_center_id() to authenticated;
grant execute on function public.is_center_admin() to authenticated;
grant execute on function public.is_center_student(uuid) to authenticated;
grant execute on function public.is_my_center_batch(bigint) to authenticated;
grant execute on function public.is_my_center_fee(bigint) to authenticated;
grant execute on function public.is_my_center_exam(bigint) to authenticated;
grant execute on function public.is_my_center_award(bigint) to authenticated;
grant execute on function public.is_my_center_download(bigint) to authenticated;
grant execute on function public.is_my_center_ticket(bigint) to authenticated;

-- ---------- 3. RLS on gci_centers ----------
alter table public.gci_centers enable row level security;

drop policy if exists "admin all centers" on public.gci_centers;
create policy "admin all centers" on public.gci_centers for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "owner read own center" on public.gci_centers;
create policy "owner read own center" on public.gci_centers for select to authenticated
  using (owner_user_id = auth.uid());

revoke all on public.gci_centers from anon;
grant select, insert, update, delete on public.gci_centers to authenticated;
grant usage, select on sequence public.gci_center_seq to authenticated;

-- ---------- 4. Strict Center Isolation RLS across all tenant tables ----------
-- Profiles: HQ Admin sees all; Center Admin sees ONLY their own branch's students (never HQ/other branches/admins)
drop policy if exists "admin read all profiles" on public.profiles;
create policy "admin read all profiles" on public.profiles for select to authenticated
  using (public.is_admin());

drop policy if exists "center read own students" on public.profiles;
create policy "center read own students" on public.profiles for select to authenticated
  using (public.is_center_admin() and center_id = public.my_center_id() and not is_admin);

-- Enrollments: Center Admin can read enrollments of their own branch's students (for student picker filtering)
drop policy if exists "admin read all enrollments" on public.enrollments;
create policy "admin read all enrollments" on public.enrollments for select to authenticated
  using (public.is_admin());

drop policy if exists "center read own student enrollments" on public.enrollments;
create policy "center read own student enrollments" on public.enrollments for select to authenticated
  using (public.is_center_admin() and public.is_center_student(user_id));

-- Admissions: Center Admin manages ONLY admissions with their center_id
drop policy if exists "center manage own admissions" on public.gci_admissions;
create policy "center manage own admissions" on public.gci_admissions for all to authenticated
  using (public.is_center_admin() and center_id = public.my_center_id())
  with check (public.is_center_admin() and center_id = public.my_center_id());

-- Batches & Attendance: Center Admin manages ONLY their own batches & branch students
drop policy if exists "center manage own batches" on public.gci_batches;
create policy "center manage own batches" on public.gci_batches for all to authenticated
  using (public.is_center_admin() and center_id = public.my_center_id())
  with check (public.is_center_admin() and center_id = public.my_center_id());

drop policy if exists "center manage own batch students" on public.gci_batch_students;
create policy "center manage own batch students" on public.gci_batch_students for all to authenticated
  using (
    public.is_center_admin()
    and public.is_my_center_batch(batch_id)
    and public.is_center_student(user_id)
  )
  with check (
    public.is_center_admin()
    and public.is_my_center_batch(batch_id)
    and public.is_center_student(user_id)
  );

drop policy if exists "center manage own attendance" on public.gci_attendance;
create policy "center manage own attendance" on public.gci_attendance for all to authenticated
  using (
    public.is_center_admin()
    and public.is_my_center_batch(batch_id)
    and public.is_center_student(user_id)
  )
  with check (
    public.is_center_admin()
    and public.is_my_center_batch(batch_id)
    and public.is_center_student(user_id)
  );

-- Fees & Payments: Center Admin manages ONLY their own branch fees & payments
drop policy if exists "center manage own fees" on public.gci_fees;
create policy "center manage own fees" on public.gci_fees for all to authenticated
  using (public.is_center_admin() and center_id = public.my_center_id())
  with check (public.is_center_admin() and center_id = public.my_center_id() and public.is_center_student(user_id));

drop policy if exists "center manage own fee payments" on public.gci_fee_payments;
create policy "center manage own fee payments" on public.gci_fee_payments for all to authenticated
  using (
    public.is_center_admin()
    and public.is_my_center_fee(fee_id)
  )
  with check (
    public.is_center_admin()
    and public.is_my_center_fee(fee_id)
  );

-- Exams, Questions, Assignments, Attempts: Center Admin manages ONLY their own exams
drop policy if exists "center manage own exams" on public.gci_exams;
create policy "center manage own exams" on public.gci_exams for all to authenticated
  using (public.is_center_admin() and center_id = public.my_center_id())
  with check (public.is_center_admin() and center_id = public.my_center_id());

drop policy if exists "center manage own questions" on public.gci_questions;
create policy "center manage own questions" on public.gci_questions for all to authenticated
  using (
    public.is_center_admin()
    and public.is_my_center_exam(exam_id)
  )
  with check (
    public.is_center_admin()
    and public.is_my_center_exam(exam_id)
  );

drop policy if exists "center manage own exam assign" on public.gci_exam_assign;
create policy "center manage own exam assign" on public.gci_exam_assign for all to authenticated
  using (
    public.is_center_admin()
    and public.is_my_center_exam(exam_id)
    and public.is_center_student(user_id)
  )
  with check (
    public.is_center_admin()
    and public.is_my_center_exam(exam_id)
    and public.is_center_student(user_id)
  );

drop policy if exists "center read own exam attempts" on public.gci_exam_attempts;
create policy "center read own exam attempts" on public.gci_exam_attempts for select to authenticated
  using (
    public.is_center_admin()
    and public.is_my_center_exam(exam_id)
  );

drop policy if exists "center delete own exam attempts" on public.gci_exam_attempts;
create policy "center delete own exam attempts" on public.gci_exam_attempts for delete to authenticated
  using (
    public.is_center_admin()
    and public.is_my_center_exam(exam_id)
  );

-- Awards & Grants: Center Admin manages ONLY their own awards
drop policy if exists "center manage own awards" on public.gci_awards;
create policy "center manage own awards" on public.gci_awards for all to authenticated
  using (public.is_center_admin() and center_id = public.my_center_id())
  with check (public.is_center_admin() and center_id = public.my_center_id());

drop policy if exists "center manage own award grants" on public.gci_award_grants;
create policy "center manage own award grants" on public.gci_award_grants for all to authenticated
  using (
    public.is_center_admin()
    and public.is_my_center_award(award_id)
    and public.is_center_student(user_id)
  )
  with check (
    public.is_center_admin()
    and public.is_my_center_award(award_id)
    and public.is_center_student(user_id)
  );

-- Downloads: Center Admin manages ONLY their own files; students see HQ 'all' files + their own Center's 'all' files
drop policy if exists "center manage own downloads" on public.gci_downloads;
create policy "center manage own downloads" on public.gci_downloads for all to authenticated
  using (public.is_center_admin() and center_id = public.my_center_id())
  with check (public.is_center_admin() and center_id = public.my_center_id());

drop policy if exists "center manage own download targets" on public.gci_download_targets;
create policy "center manage own download targets" on public.gci_download_targets for all to authenticated
  using (
    public.is_center_admin()
    and public.is_my_center_download(download_id)
    and public.is_center_student(user_id)
  )
  with check (
    public.is_center_admin()
    and public.is_my_center_download(download_id)
    and public.is_center_student(user_id)
  );

drop policy if exists "center read own download log" on public.gci_download_log;
create policy "center read own download log" on public.gci_download_log for select to authenticated
  using (
    public.is_center_admin()
    and public.is_my_center_download(download_id)
  );

drop policy if exists "download read" on public.gci_downloads;
create policy "download read" on public.gci_downloads for select to authenticated
  using (
    (audience = 'all' and (center_id is null or center_id = (select p.center_id from public.profiles p where p.id = auth.uid())))
    or exists (select 1 from public.gci_download_targets t where t.download_id = gci_downloads.id and t.user_id = auth.uid())
  );

-- Storage policy for center uploads inside gci-downloads (isolated under center_<id>/...)
drop policy if exists "gci dl center manage" on storage.objects;
create policy "gci dl center manage" on storage.objects for all to authenticated
  using (
    bucket_id = 'gci-downloads'
    and public.is_center_admin()
    and name like ('center_' || public.my_center_id()::text || '/%')
  )
  with check (
    bucket_id = 'gci-downloads'
    and public.is_center_admin()
    and name like ('center_' || public.my_center_id()::text || '/%')
  );

drop policy if exists "gci dl student read" on storage.objects;
create policy "gci dl student read" on storage.objects for select to authenticated
  using (
    bucket_id = 'gci-downloads'
    and exists (
      select 1 from public.gci_downloads d
       where d.file_path = storage.objects.name
         and (
           (d.audience = 'all' and (d.center_id is null or d.center_id = (select p.center_id from public.profiles p where p.id = auth.uid())))
           or exists (select 1 from public.gci_download_targets t where t.download_id = d.id and t.user_id = auth.uid())
         )
    )
  );

-- Support tickets: Center Admin manages ONLY tickets from their center
drop policy if exists "center manage own tickets" on public.gci_tickets;
create policy "center manage own tickets" on public.gci_tickets for all to authenticated
  using (public.is_center_admin() and center_id = public.my_center_id())
  with check (public.is_center_admin() and center_id = public.my_center_id());

drop policy if exists "center manage own ticket msgs" on public.gci_ticket_msgs;
create policy "center manage own ticket msgs" on public.gci_ticket_msgs for all to authenticated
  using (
    public.is_center_admin()
    and public.is_my_center_ticket(ticket_id)
  )
  with check (
    public.is_center_admin()
    and public.is_my_center_ticket(ticket_id)
  );

-- ---------- 5. Auto-link student to branch on signup if center_code is provided ----------
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_code text := upper(trim(coalesce(new.raw_user_meta_data->>'center_code', '')));
  v_cid bigint := null;
  v_max int := 0;
  v_cur int := 0;
begin
  if v_code <> '' then
    select id, max_students into v_cid, v_max
      from public.gci_centers
     where upper(center_code) = v_code and status = 'approved'
     limit 1;
    if v_cid is not null and v_max > 0 then
      select count(*) into v_cur from public.profiles where center_id = v_cid and not is_admin;
      if v_cur >= v_max then v_cid := null; end if;
    end if;
  end if;
  -- If no center_code was given, check if this mobile/email already has an admission at a branch
  if v_cid is null then
    select a.center_id into v_cid
      from public.gci_admissions a
     where a.center_id is not null
       and (
         (coalesce(new.raw_user_meta_data->>'mobile', '') <> '' and a.mobile = right(regexp_replace(new.raw_user_meta_data->>'mobile', '[^0-9]', '', 'g'), 10))
         or (coalesce(new.email, '') <> '' and lower(a.email) = lower(new.email))
       )
     order by a.id desc limit 1;
  end if;
  insert into public.profiles (id, full_name, mobile, center_id) values (
    new.id,
    left(coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', split_part(new.email,'@',1)), 100),
    case when new.raw_user_meta_data->>'mobile' ~ '^[0-9]{10,15}$' then new.raw_user_meta_data->>'mobile' end,
    v_cid
  ) on conflict (id) do nothing;
  -- Backfill user_id on matching admissions
  update public.gci_admissions set user_id = new.id
   where user_id is null
     and (
       (coalesce(new.raw_user_meta_data->>'mobile', '') <> '' and mobile = right(regexp_replace(new.raw_user_meta_data->>'mobile', '[^0-9]', '', 'g'), 10))
       or (coalesce(new.email, '') <> '' and lower(email) = lower(new.email))
     );
  return new;
end $$;


-- ---------- 5b. Auto-link admissions <-> student portal profiles for Centers ----------
create or replace function public.gci_admission_autolink_profile() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := new.user_id;
  v_prof public.profiles;
begin
  if new.center_id is null then return new; end if;
  if v_uid is null and coalesce(new.email, '') <> '' then
    select id into v_uid from auth.users where lower(email) = lower(trim(new.email)) limit 1;
  end if;
  if v_uid is null and coalesce(new.mobile, '') ~ '^[6-9][0-9]{9}$' then
    select id into v_uid from public.profiles where mobile = new.mobile and not is_admin limit 1;
  end if;
  if v_uid is not null then
    select * into v_prof from public.profiles where id = v_uid;
    if found and not v_prof.is_admin and not exists (select 1 from public.gci_centers where owner_user_id = v_uid) then
      if v_prof.center_id is null or v_prof.center_id = new.center_id then
        new.user_id := v_uid;
        if v_prof.center_id is null then
          update public.profiles set center_id = new.center_id where id = v_uid;
        end if;
      end if;
    end if;
  end if;
  return new;
end $$;

drop trigger if exists gci_admission_autolink_trg on public.gci_admissions;
create trigger gci_admission_autolink_trg before insert or update on public.gci_admissions
  for each row execute function public.gci_admission_autolink_profile();

-- ---------- 6. Public & Center RPCs ----------
-- Look up an approved center by its code (for /signup?center=CODE and /admission?center=CODE)
create or replace function public.gci_center_by_code(p_code text)
returns jsonb language sql security definer stable set search_path = public as $$
  select jsonb_build_object('id', id, 'center_code', center_code, 'name', name, 'city', city, 'state', state)
    from public.gci_centers
   where upper(center_code) = upper(trim(coalesce(p_code, ''))) and status = 'approved'
   limit 1
$$;

-- Logged-in user checks their own center record (pending / approved / rejected / suspended)
create or replace function public.gci_my_center()
returns jsonb language sql security definer stable set search_path = public as $$
  select to_jsonb(c) from public.gci_centers c
   where c.owner_user_id = auth.uid() and auth.uid() is not null
   limit 1
$$;

-- Logged-in user applies to become a GCI India Branch / Center Admin
create or replace function public.gci_apply_center(
  p_name text, p_owner_name text, p_mobile text, p_email text,
  p_city text, p_state text, p_address text
) returns jsonb language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  mob text := right(regexp_replace(coalesce(p_mobile, ''), '[^0-9]', '', 'g'), 10);
  ex public.gci_centers;
  r public.gci_centers;
begin
  if uid is null then raise exception 'GCI: Please log in first to apply as a Center.'; end if;
  if public.is_admin() then raise exception 'GCI: Super Admins cannot apply as a branch center.'; end if;
  if char_length(trim(coalesce(p_name, ''))) < 2 then raise exception 'GCI: Please enter the center / branch name.'; end if;
  if char_length(trim(coalesce(p_owner_name, ''))) < 2 then raise exception 'GCI: Please enter the center head full name.'; end if;
  if mob !~ '^[6-9][0-9]{9}$' then raise exception 'GCI: Please enter a valid 10-digit mobile number.'; end if;

  select * into ex from public.gci_centers where owner_user_id = uid limit 1;
  if found then
    if ex.status = 'approved' then raise exception 'GCI: Your center is already approved.'; end if;
    if ex.status = 'pending' then raise exception 'GCI: Your center application is already pending HQ approval.'; end if;
    if ex.status = 'suspended' then raise exception 'GCI: Your center is currently suspended. Please contact GCI India HQ.'; end if;
    -- Rejected: allow re-application
    update public.gci_centers set
      name = left(trim(p_name), 120),
      owner_name = left(trim(p_owner_name), 100),
      mobile = mob,
      email = left(trim(coalesce(p_email, '')), 120),
      city = left(trim(coalesce(p_city, '')), 80),
      state = left(trim(coalesce(p_state, '')), 60),
      address = left(trim(coalesce(p_address, '')), 300),
      status = 'pending',
      admin_note = ''
    where id = ex.id returning * into r;
    return to_jsonb(r);
  end if;

  insert into public.gci_centers (name, owner_user_id, owner_name, mobile, email, city, state, address, status)
  values (
    left(trim(p_name), 120), uid, left(trim(p_owner_name), 100), mob,
    left(trim(coalesce(p_email, (select email from auth.users where id = uid), '')), 120),
    left(trim(coalesce(p_city, '')), 80), left(trim(coalesce(p_state, '')), 60),
    left(trim(coalesce(p_address, '')), 300), 'pending'
  ) returning * into r;
  return to_jsonb(r);
end $$;

-- Approved Center Admin updates their own safe profile fields (cannot change status, code, or limits)
create or replace function public.gci_center_update_profile(
  p_name text, p_owner_name text, p_mobile text, p_email text,
  p_city text, p_state text, p_address text
) returns jsonb language plpgsql security definer set search_path = public as $$
declare
  cid bigint := public.my_center_id();
  mob text := right(regexp_replace(coalesce(p_mobile, ''), '[^0-9]', '', 'g'), 10);
  r public.gci_centers;
begin
  if cid is null then raise exception 'GCI: Only approved centers can update their profile.'; end if;
  if char_length(trim(coalesce(p_name, ''))) < 2 then raise exception 'GCI: Please enter the center name.'; end if;
  if char_length(trim(coalesce(p_owner_name, ''))) < 2 then raise exception 'GCI: Please enter the center head name.'; end if;
  if mob !~ '^[6-9][0-9]{9}$' then raise exception 'GCI: Please enter a valid 10-digit mobile number.'; end if;
  update public.gci_centers set
    name = left(trim(p_name), 120),
    owner_name = left(trim(p_owner_name), 100),
    mobile = mob,
    email = left(trim(coalesce(p_email, '')), 120),
    city = left(trim(coalesce(p_city, '')), 80),
    state = left(trim(coalesce(p_state, '')), 60),
    address = left(trim(coalesce(p_address, '')), 300)
  where id = cid returning * into r;
  return to_jsonb(r);
end $$;

-- Approved Center Admin links an existing unassigned student (by email or 10-digit mobile) to their branch
create or replace function public.gci_center_link_student(p_query text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  cid bigint := public.my_center_id();
  q text := trim(coalesce(p_query, ''));
  mob text := right(regexp_replace(q, '[^0-9]', '', 'g'), 10);
  v_max int := 0;
  v_cur int := 0;
  v_uid uuid;
  v_prof public.profiles;
begin
  if cid is null then raise exception 'GCI: Only approved centers can link students.'; end if;
  if q = '' then raise exception 'GCI: Enter a student email or 10-digit mobile number.'; end if;

  select max_students into v_max from public.gci_centers where id = cid;
  if v_max > 0 then
    select count(*) into v_cur from public.profiles where center_id = cid and not is_admin;
    if v_cur >= v_max then
      raise exception 'GCI: Your branch student limit (%) has been reached. Contact GCI India HQ to increase it.', v_max;
    end if;
  end if;

  if position('@' in q) > 0 then
    select id into v_uid from auth.users where lower(email) = lower(q) limit 1;
  elsif mob ~ '^[6-9][0-9]{9}$' then
    select id into v_uid from public.profiles where mobile = mob limit 1;
  else
    raise exception 'GCI: Enter a valid email address or 10-digit mobile number.';
  end if;

  if v_uid is null then raise exception 'GCI: No registered student account found for that email/mobile. Ask the student to sign up first.'; end if;
  select * into v_prof from public.profiles where id = v_uid;
  if not found then raise exception 'GCI: Student profile not found.'; end if;
  if v_prof.is_admin then raise exception 'GCI: Cannot link an administrator account.'; end if;
  if exists (select 1 from public.gci_centers where owner_user_id = v_uid) then
    raise exception 'GCI: Cannot link a center administrator account as a student.';
  end if;
  if v_prof.center_id is not null and v_prof.center_id <> cid then
    raise exception 'GCI: This student already belongs to another branch.';
  end if;
  if v_prof.center_id = cid then
    return jsonb_build_object('ok', true, 'already', true, 'full_name', v_prof.full_name);
  end if;

  update public.profiles set center_id = cid where id = v_uid;
  return jsonb_build_object('ok', true, 'already', false, 'full_name', v_prof.full_name);
end $$;

-- Approved Center Admin removes a student from their branch (student account stays intact)
create or replace function public.gci_center_unlink_student(p_user_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare cid bigint := public.my_center_id();
begin
  if cid is null then raise exception 'GCI: Only approved centers can manage their students.'; end if;
  update public.profiles set center_id = null where id = p_user_id and center_id = cid;
end $$;

-- ---------- 7. Super Admin (HQ) Center Management RPCs ----------
create or replace function public.gci_admin_save_center(
  p_id bigint, p_owner_email text, p_name text, p_owner_name text, p_mobile text,
  p_email text, p_city text, p_state text, p_address text, p_code text,
  p_max_students int, p_status text, p_admin_note text
) returns jsonb language plpgsql security definer set search_path = public as $$
declare
  mob text := right(regexp_replace(coalesce(p_mobile, ''), '[^0-9]', '', 'g'), 10);
  v_uid uuid := null;
  v_oemail text := lower(trim(coalesce(p_owner_email, '')));
  v_code text := upper(regexp_replace(trim(coalesce(p_code, '')), '[^A-Za-z0-9\-]', '', 'g'));
  v_st text := case when p_status in ('pending','approved','rejected','suspended') then p_status else 'pending' end;
  r public.gci_centers;
begin
  if not public.is_admin() then raise exception 'GCI: Only Super Admins can manage centers.'; end if;
  if char_length(trim(coalesce(p_name, ''))) < 2 then raise exception 'GCI: Center name is required.'; end if;
  if char_length(trim(coalesce(p_owner_name, ''))) < 2 then raise exception 'GCI: Owner name is required.'; end if;
  if mob !~ '^[6-9][0-9]{9}$' then raise exception 'GCI: Valid 10-digit mobile number is required.'; end if;

  if v_oemail <> '' then
    select id into v_uid from auth.users where lower(email) = v_oemail limit 1;
    if v_uid is null then
      raise exception 'GCI: No user account found with email %. Ask the center admin to sign up on the website first.', v_oemail;
    end if;
    if exists (select 1 from public.profiles where id = v_uid and is_admin = true) then
      raise exception 'GCI: A Super Admin account cannot be assigned as a branch center owner.';
    end if;
    if exists (select 1 from public.gci_centers where owner_user_id = v_uid and (p_id is null or id <> p_id)) then
      raise exception 'GCI: This email is already assigned as owner of another center.';
    end if;
  end if;

  if p_id is not null then
    update public.gci_centers set
      name = left(trim(p_name), 120),
      owner_name = left(trim(p_owner_name), 100),
      owner_user_id = coalesce(v_uid, owner_user_id),
      mobile = mob,
      email = left(trim(coalesce(nullif(p_email, ''), v_oemail, email)), 120),
      city = left(trim(coalesce(p_city, '')), 80),
      state = left(trim(coalesce(p_state, '')), 60),
      address = left(trim(coalesce(p_address, '')), 300),
      center_code = case when v_code <> '' then left(v_code, 30) else center_code end,
      max_students = greatest(0, coalesce(p_max_students, 0)),
      status = v_st,
      admin_note = left(trim(coalesce(p_admin_note, '')), 500),
      approved_at = case when v_st = 'approved' then coalesce(approved_at, now()) else approved_at end
    where id = p_id returning * into r;
    if not found then raise exception 'GCI: Center not found.'; end if;
    return to_jsonb(r);
  else
    insert into public.gci_centers (
      center_code, name, owner_user_id, owner_name, mobile, email, city, state, address,
      max_students, status, admin_note, approved_at
    ) values (
      case when v_code <> '' then left(v_code, 30) else 'GCI-BR-' || lpad(nextval('public.gci_center_seq')::text, 3, '0') end,
      left(trim(p_name), 120), v_uid, left(trim(p_owner_name), 100), mob,
      left(trim(coalesce(nullif(p_email, ''), v_oemail)), 120),
      left(trim(coalesce(p_city, '')), 80), left(trim(coalesce(p_state, '')), 60),
      left(trim(coalesce(p_address, '')), 300),
      greatest(0, coalesce(p_max_students, 0)), v_st, left(trim(coalesce(p_admin_note, '')), 500),
      case when v_st = 'approved' then now() else null end
    ) returning * into r;
    return to_jsonb(r);
  end if;
end $$;

create or replace function public.gci_admin_set_center_status(p_id bigint, p_status text, p_note text default '')
returns jsonb language plpgsql security definer set search_path = public as $$
declare r public.gci_centers;
begin
  if not public.is_admin() then raise exception 'GCI: Only Super Admins can change center status.'; end if;
  if p_status not in ('pending', 'approved', 'rejected', 'suspended') then raise exception 'GCI: Invalid status.'; end if;
  update public.gci_centers set
    status = p_status,
    admin_note = case when p_status = 'approved' then '' else left(trim(coalesce(p_note, '')), 500) end,
    approved_at = case when p_status = 'approved' then coalesce(approved_at, now()) else approved_at end
  where id = p_id returning * into r;
  if not found then raise exception 'GCI: Center not found.'; end if;
  return to_jsonb(r);
end $$;

create or replace function public.gci_admin_center_stats(p_center_id bigint)
returns jsonb language plpgsql security definer stable set search_path = public as $$
declare
  v_stu int; v_adm int; v_adm_p int; v_bat int; v_exa int; v_tkt int;
  v_fee_net bigint; v_fee_paid bigint;
begin
  if not public.is_admin() then raise exception 'GCI: Admins only.'; end if;
  select count(*) into v_stu from public.profiles where center_id = p_center_id and not is_admin;
  select count(*), count(*) filter (where status = 'pending') into v_adm, v_adm_p from public.gci_admissions where center_id = p_center_id;
  select count(*) into v_bat from public.gci_batches where center_id = p_center_id;
  select count(*) into v_exa from public.gci_exams where center_id = p_center_id;
  select count(*) into v_tkt from public.gci_tickets where center_id = p_center_id and status = 'open';
  select coalesce(sum(total_amount - discount), 0) into v_fee_net from public.gci_fees where center_id = p_center_id;
  select coalesce(sum(fp.amount), 0) into v_fee_paid
    from public.gci_fee_payments fp join public.gci_fees f on f.id = fp.fee_id
   where f.center_id = p_center_id;
  return jsonb_build_object(
    'students', v_stu, 'admissions', v_adm, 'pending_admissions', v_adm_p,
    'batches', v_bat, 'exams', v_exa, 'open_tickets', v_tkt,
    'fee_net', v_fee_net, 'fee_paid', v_fee_paid, 'fee_pending', greatest(v_fee_net - v_fee_paid, 0)
  );
end $$;

-- ---------- 8. Update existing shared RPCs to support Center Admins securely ----------
-- A) Admission submission: auto-attach center_id from p_center_code or student's profile
drop function if exists public.gci_submit_admission(text, text, date, text, text, text, text, text, int, text, text, text, text, text);
create or replace function public.gci_submit_admission(
  p_name text, p_father text, p_dob date, p_gender text, p_mobile text, p_email text, p_address text,
  p_course_title text, p_course_id int, p_duration text, p_mode text, p_batch text,
  p_photo text, p_signature text, p_center_code text default ''
) returns jsonb language plpgsql security definer set search_path = public as $$
declare
  r public.gci_admissions;
  mob text := right(regexp_replace(coalesce(p_mobile, ''), '[^0-9]', '', 'g'), 10);
  uid uuid := auth.uid();
  v_cid bigint := null;
  v_code text := upper(trim(coalesce(p_center_code, '')));
begin
  if char_length(trim(coalesce(p_name, ''))) < 2 then raise exception 'GCI: Please enter the student''s full name.'; end if;
  if mob !~ '^[6-9][0-9]{9}$' then raise exception 'GCI: Please enter a valid 10-digit mobile number.'; end if;
  if char_length(trim(coalesce(p_course_title, ''))) < 2 then raise exception 'GCI: Please choose a course.'; end if;
  if char_length(coalesce(p_photo, '')) > 200000 then raise exception 'GCI: Photo is too large. Please upload a smaller photo.'; end if;
  if coalesce(p_photo, '') <> '' and p_photo !~ '^data:image/(jpeg|png|webp);base64,' then raise exception 'GCI: Invalid photo.'; end if;
  if p_dob is not null and (p_dob > current_date or p_dob < date '1940-01-01') then raise exception 'GCI: Please check the date of birth.'; end if;

  if v_code <> '' then
    select id into v_cid from public.gci_centers where upper(center_code) = v_code and status = 'approved' limit 1;
  end if;
  if v_cid is null and uid is not null then
    select center_id into v_cid from public.profiles where id = uid;
  end if;

  if uid is not null then
    select * into r from gci_admissions where user_id = uid and lower(course_title) = lower(trim(p_course_title)) and status in ('pending', 'approved') order by id desc limit 1;
    if found then return jsonb_build_object('ok', true, 'existing', true, 'application_no', r.application_no, 'application_date', r.application_date, 'status', r.status, 'payment_status', r.payment_status); end if;
  end if;
  if exists (select 1 from gci_admissions where mobile = mob and lower(course_title) = lower(trim(p_course_title)) and status in ('pending', 'approved')) then
    raise exception 'GCI: An application for this course with this mobile number already exists. Please log in with the same account, or contact GCI India on WhatsApp.';
  end if;
  if (select count(*) from gci_admissions where source = 'online' and created_at > now() - interval '1 hour') >= 60 then
    raise exception 'GCI: Too many applications right now. Please try again in a little while.';
  end if;

  insert into gci_admissions (full_name, father_name, dob, gender, mobile, email, address, course_id, course_title, duration_text,
                              mode, batch, photo_data, student_signature, source, valid_upto, user_id, center_id)
  values (trim(p_name), trim(coalesce(p_father, '')), p_dob,
          case when p_gender in ('Male', 'Female', 'Other') then p_gender else 'Male' end, mob,
          trim(coalesce(p_email, '')), trim(coalesce(p_address, '')),
          (select id from courses where id = p_course_id), trim(p_course_title), trim(coalesce(p_duration, '')),
          case when p_mode = 'Offline' then 'Offline' else 'Online' end,
          case when p_batch in ('Morning', 'Afternoon', 'Evening') then p_batch else 'Morning' end,
          coalesce(p_photo, ''), trim(coalesce(p_signature, p_name)), 'online',
          (date_trunc('month', (now() at time zone 'Asia/Kolkata')::date + interval '6 months') + interval '1 month - 1 day')::date,
          uid, v_cid)
  returning * into r;

  -- If logged-in student had no center yet and applied via an approved center code, link them to that center
  if uid is not null and v_cid is not null then
    update public.profiles set center_id = v_cid where id = uid and center_id is null and not is_admin;
  end if;

  return jsonb_build_object('ok', true, 'application_no', r.application_no, 'application_date', r.application_date, 'status', r.status, 'payment_status', r.payment_status);
end $$;

-- B) Approve / reject admission: allowed for HQ Super Admin OR owning Center Admin
create or replace function public.gci_adm_set_status(p_id bigint, p_status text)
returns text language plpgsql security definer set search_path = public as $$
declare
  a public.gci_admissions;
  v_is_adm boolean := public.is_admin();
  v_cid bigint := public.my_center_id();
  v_cname text := 'Admin';
begin
  if not v_is_adm and v_cid is null then raise exception 'GCI: Admins only.'; end if;
  if p_status not in ('pending', 'approved', 'rejected') then raise exception 'GCI: Invalid status.'; end if;
  select * into a from public.gci_admissions where id = p_id;
  if not found then return 'Admission not found'; end if;
  if not v_is_adm and (a.center_id is null or a.center_id <> v_cid) then
    raise exception 'GCI: You can only manage admissions belonging to your own branch.';
  end if;
  if not v_is_adm then
    select coalesce(owner_name, name, 'Center Admin') into v_cname from public.gci_centers where id = v_cid;
  end if;
  update public.gci_admissions set status = p_status,
    verified_by = case when p_status = 'approved' and verified_by = '' then v_cname else verified_by end,
    payment_status = case when p_status = 'approved' and payment_status <> 'verified' then 'verified' else payment_status end,
    payment_verified_at = case when p_status = 'approved' and payment_verified_at is null then now() else payment_verified_at end
   where id = p_id;
  if p_status = 'approved' and a.user_id is not null and a.course_id is not null then
    insert into public.enrollments (user_id, course_id, source) values (a.user_id, a.course_id, case when v_is_adm then 'admin' else 'center' end) on conflict (user_id, course_id) do nothing;
    return 'Approved and course unlocked';
  end if;
  return 'Updated';
end $$;

-- C) Issue admission certificate: allowed for HQ Super Admin OR owning Center Admin
create or replace function public.gci_adm_issue_certificate(p_id bigint, p_completion date)
returns public.gci_admissions language plpgsql security definer set search_path = public as $$
declare
  r public.gci_admissions;
  v_is_adm boolean := public.is_admin();
  v_cid bigint := public.my_center_id();
begin
  if not v_is_adm and v_cid is null then raise exception 'GCI: Only administrators can issue certificates.'; end if;
  select * into r from gci_admissions where id = p_id for update;
  if not found then raise exception 'GCI: Admission not found.'; end if;
  if not v_is_adm and (r.center_id is null or r.center_id <> v_cid) then
    raise exception 'GCI: You can only issue certificates for your own branch students.';
  end if;
  if r.status <> 'approved' then raise exception 'GCI: Approve the admission before issuing a certificate.'; end if;
  update gci_admissions set
    certificate_id = coalesce(certificate_id, 'GCI-CERT-' || lpad(nextval('public.gci_admission_cert_seq')::text, 4, '0')),
    completion_date = coalesce(p_completion, (now() at time zone 'Asia/Kolkata')::date),
    certificate_issued_at = coalesce(certificate_issued_at, now()),
    certificate_revoked = false
  where id = p_id returning * into r;
  return r;
end $$;

-- D) Support tickets: automatically attach student's center_id so their branch admin sees their queries
create or replace function public.gci_ticket_create(
  p_name text, p_mobile text, p_email text, p_category text,
  p_subject text, p_message text, p_source text default 'help'
) returns bigint language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  mob text := regexp_replace(coalesce(p_mobile, ''), '\D', '', 'g');
  tid bigint;
  src text;
  v_cid bigint := null;
begin
  p_name := btrim(coalesce(p_name, '')); p_subject := btrim(coalesce(p_subject, '')); p_message := btrim(coalesce(p_message, ''));
  src := case when p_source = 'contact' then 'contact' else 'help' end;
  if char_length(p_name) < 2 then raise exception 'GCI: Please enter your name.'; end if;
  if uid is null and mob !~ '^[0-9]{10}$' then raise exception 'GCI: Please enter a valid 10-digit mobile number so we can reach you.'; end if;
  if mob <> '' and mob !~ '^[0-9]{10}$' then mob := ''; end if;
  if char_length(p_subject) < 3 then raise exception 'GCI: Please write a short subject.'; end if;
  if char_length(p_message) < 5 then raise exception 'GCI: Please describe your question (at least 5 letters).'; end if;
  if char_length(p_message) > 3000 then raise exception 'GCI: Message is too long (max 3000 letters).'; end if;
  if (select count(*) from gci_tickets where created_at > now() - interval '1 hour'
        and ((uid is not null and user_id = uid) or (mob <> '' and mobile = mob))) >= 5 then
    raise exception 'GCI: You have sent many messages in the last hour. Please wait a little and try again.';
  end if;
  if uid is not null then
    select center_id into v_cid from public.profiles where id = uid;
  end if;
  insert into gci_tickets (user_id, center_id, name, mobile, email, category, subject, source)
  values (uid, v_cid, left(p_name, 80), mob, left(btrim(coalesce(p_email, '')), 120),
          left(coalesce(nullif(btrim(p_category), ''), 'General'), 40), left(p_subject, 150), src)
  returning id into tid;
  insert into gci_ticket_msgs (ticket_id, sender, body) values (tid, 'student', p_message);
  return tid;
end $$;

-- E) Download mark: respect center scoping
create or replace function public.gci_download_mark(p_id bigint) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not exists (
    select 1 from gci_downloads d
     where d.id = p_id
       and (
         (d.audience = 'all' and (d.center_id is null or d.center_id = (select p.center_id from public.profiles p where p.id = auth.uid())))
         or exists (select 1 from gci_download_targets t where t.download_id = d.id and t.user_id = auth.uid())
       )
  ) then
    raise exception 'GCI: File not available.';
  end if;
  insert into gci_download_log (download_id, user_id) values (p_id, auth.uid()) on conflict do nothing;
end $$;

-- ---------- 9. Function permissions ----------
revoke all on function public.gci_center_by_code(text) from public;
grant execute on function public.gci_center_by_code(text) to anon, authenticated;

revoke all on function public.gci_my_center() from public, anon;
grant execute on function public.gci_my_center() to authenticated;

revoke all on function public.gci_apply_center(text, text, text, text, text, text, text) from public, anon;
grant execute on function public.gci_apply_center(text, text, text, text, text, text, text) to authenticated;

revoke all on function public.gci_center_update_profile(text, text, text, text, text, text, text) from public, anon;
grant execute on function public.gci_center_update_profile(text, text, text, text, text, text, text) to authenticated;

revoke all on function public.gci_center_link_student(text) from public, anon;
grant execute on function public.gci_center_link_student(text) to authenticated;

revoke all on function public.gci_center_unlink_student(uuid) from public, anon;
grant execute on function public.gci_center_unlink_student(uuid) to authenticated;

revoke all on function public.gci_admin_save_center(bigint, text, text, text, text, text, text, text, text, text, int, text, text) from public, anon;
grant execute on function public.gci_admin_save_center(bigint, text, text, text, text, text, text, text, text, text, int, text, text) to authenticated;

revoke all on function public.gci_admin_set_center_status(bigint, text, text) from public, anon;
grant execute on function public.gci_admin_set_center_status(bigint, text, text) to authenticated;

revoke all on function public.gci_admin_center_stats(bigint) from public, anon;
grant execute on function public.gci_admin_center_stats(bigint) to authenticated;

revoke all on function public.gci_submit_admission(text, text, date, text, text, text, text, text, int, text, text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.gci_submit_admission(text, text, date, text, text, text, text, text, int, text, text, text, text, text, text) to anon, authenticated;

revoke all on function public.gci_adm_set_status(bigint, text) from public, anon;
grant execute on function public.gci_adm_set_status(bigint, text) to authenticated;

revoke all on function public.gci_adm_issue_certificate(bigint, date) from public, anon;
grant execute on function public.gci_adm_issue_certificate(bigint, date) to authenticated;

revoke all on function public.gci_ticket_create(text, text, text, text, text, text, text) from public;
grant execute on function public.gci_ticket_create(text, text, text, text, text, text, text) to anon, authenticated;

revoke all on function public.gci_download_mark(bigint) from public, anon;
grant execute on function public.gci_download_mark(bigint) to authenticated;


-- ---------- 10. Branch Course Orders (Center Admin verifies payments for their own branch students) ----------
alter table public.gci_course_orders add column if not exists center_id bigint references public.gci_centers(id) on delete set null;
create index if not exists gci_course_orders_center_idx on public.gci_course_orders (center_id, status, created_at desc);

-- Backfill existing course orders from their linked admission or student profile
update public.gci_course_orders o
   set center_id = coalesce(
     (select a.center_id from public.gci_admissions a where a.id = o.admission_id),
     (select p.center_id from public.profiles p where p.id = o.user_id)
   )
 where o.center_id is null;

drop policy if exists "center manage own course orders" on public.gci_course_orders;
create policy "center manage own course orders" on public.gci_course_orders for all to authenticated
  using (public.is_center_admin() and center_id = public.my_center_id())
  with check (public.is_center_admin() and center_id = public.my_center_id());

-- Update checkout RPC so every new course order automatically inherits the student's/admission's center_id
create or replace function public.gci_create_course_order(
  p_course_ids int[], p_coupon_code text default '', p_name text default '', p_mobile text default '', p_utr text default '',
  p_application_no text default ''
) returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid(); v_email text; v_ids int[]; v_titles text; v_sub int := 0; v_disc int := 0;
  v_code text := upper(regexp_replace(trim(coalesce(p_coupon_code, '')), '\s+', '', 'g')); v_cp jsonb;
  v_utr text := regexp_replace(trim(coalesce(p_utr, '')), '\s+', '', 'g');
  v_mob text := regexp_replace(coalesce(p_mobile, ''), '\D', '', 'g'); v_name text := left(trim(coalesce(p_name, '')), 100);
  v_oid bigint; adm public.gci_admissions; v_cid bigint := null;
begin
  if v_uid is null then return jsonb_build_object('ok', false, 'error', 'Please log in to place an order.'); end if;
  if char_length(v_name) < 2 then return jsonb_build_object('ok', false, 'error', 'Please enter your full name.'); end if;
  if not (v_mob ~ '^[6-9][0-9]{9}$') then return jsonb_build_object('ok', false, 'error', 'Please enter a valid 10-digit mobile number.'); end if;
  if not (v_utr ~ '^[A-Za-z0-9\-]{6,40}$') then return jsonb_build_object('ok', false, 'error', 'Please enter a valid UPI reference (UTR) number (6–40 characters).'); end if;

  select array_agg(id order by id), string_agg(title, ', ' order by id), coalesce(sum(price), 0)
    into v_ids, v_titles, v_sub from public.courses
   where id = any(coalesce(p_course_ids, '{}'::int[])) and published = true and price > 0;
  if v_ids is null or array_length(v_ids, 1) is null or v_sub <= 0 then
    return jsonb_build_object('ok', false, 'error', 'No valid paid courses found in your cart.');
  end if;

  select * into adm from public.gci_admissions where upper(application_no) = upper(trim(coalesce(p_application_no, ''))) and user_id = v_uid;
  if not found then return jsonb_build_object('ok', false, 'error', 'Please complete the admission form first. Your Application ID is created there.'); end if;
  if adm.status = 'rejected' then return jsonb_build_object('ok', false, 'error', 'This application was rejected. Please contact GCI India.'); end if;
  if adm.payment_status = 'verified' then return jsonb_build_object('ok', false, 'error', 'Payment for this application is already verified.'); end if;
  if adm.payment_status = 'submitted' then return jsonb_build_object('ok', false, 'error', 'Your payment is already submitted and waiting for verification.'); end if;
  if adm.course_id is not null and not (adm.course_id = any(v_ids)) then
    return jsonb_build_object('ok', false, 'error', 'Your Application ID is for a different course. Please add that course to the cart.');
  end if;

  v_cid := coalesce(adm.center_id, (select p.center_id from public.profiles p where p.id = v_uid));

  if v_code <> '' then
    select public.gci_validate_coupon(v_code, v_sub, v_ids::bigint[]) into v_cp;
    if coalesce((v_cp->>'ok')::boolean, false) then
      v_disc := coalesce((v_cp->>'discount')::int, 0); v_code := coalesce(v_cp->>'code', v_code); perform public.gci_redeem_coupon(v_code);
    else v_code := ''; v_disc := 0; end if;
  end if;

  select coalesce(email, '') into v_email from auth.users where id = v_uid;
  insert into public.gci_course_orders (user_id, center_id, course_ids, course_titles, name, mobile, email, subtotal, coupon_code, discount, amount, utr, status, admission_id, application_no)
  values (v_uid, v_cid, v_ids, coalesce(v_titles, ''), v_name, v_mob, v_email, v_sub, v_code, v_disc, greatest(v_sub - v_disc, 0), v_utr, 'pending', adm.id, adm.application_no)
  returning id into v_oid;

  update public.gci_admissions set order_id = v_oid, payment_status = 'submitted', amount_paid = greatest(v_sub - v_disc, 0), center_id = coalesce(center_id, v_cid) where id = adm.id;
  return jsonb_build_object('ok', true, 'id', v_oid, 'amount', greatest(v_sub - v_disc, 0), 'discount', v_disc, 'coupon_code', v_code, 'application_no', adm.application_no);
end $$;

-- Update payment verification RPC: allow HQ Super Admin OR the owning Branch Center Admin
create or replace function public.gci_set_course_order_status(p_order_id bigint, p_status text, p_note text default '')
returns text language plpgsql security definer set search_path = public as $$
declare
  o public.gci_course_orders; cid int; adm public.gci_admissions;
  v_is_adm boolean := public.is_admin();
  v_my_cid bigint := public.my_center_id();
  v_vby text := 'Payment verified';
begin
  if not v_is_adm and v_my_cid is null then raise exception 'GCI: Admins only.'; end if;
  if p_status not in ('pending', 'paid', 'rejected') then raise exception 'GCI: Invalid status.'; end if;
  select * into o from public.gci_course_orders where id = p_order_id;
  if not found then return 'Order not found'; end if;
  if not v_is_adm and (o.center_id is null or o.center_id <> v_my_cid) then
    raise exception 'GCI: You can only verify payments for your own branch students.';
  end if;
  if not v_is_adm then
    select coalesce(owner_name, name, 'Branch verified') into v_vby from public.gci_centers where id = v_my_cid;
  end if;

  update public.gci_course_orders set status = p_status,
         approved_at = case when p_status = 'paid' then now() else null end,
         admin_note = case when p_status = 'paid' then '' else left(trim(coalesce(p_note, '')), 480) end
   where id = p_order_id;

  select * into adm from public.gci_admissions where id = o.admission_id;

  if p_status = 'paid' then
    foreach cid in array o.course_ids loop
      insert into public.enrollments (user_id, course_id, source) values (o.user_id, cid, case when v_is_adm then 'upi' else 'center' end) on conflict (user_id, course_id) do nothing;
    end loop;
    if adm.id is not null then
      update public.gci_admissions set status = 'approved', payment_status = 'verified', amount_paid = o.amount, payment_verified_at = now(), order_id = o.id,
             verified_by = case when verified_by = '' then v_vby else verified_by end,
             valid_upto = coalesce(valid_upto, (date_trunc('month', (now() at time zone 'Asia/Kolkata')::date + interval '6 months') + interval '1 month - 1 day')::date)
       where id = adm.id;
    end if;
    return 'Unlocked';
  elsif p_status = 'rejected' then
    foreach cid in array o.course_ids loop
      if not exists (select 1 from public.gci_course_orders other where other.id <> o.id and other.user_id = o.user_id and other.status = 'paid' and cid = any(other.course_ids)) then
        delete from public.enrollments where user_id = o.user_id and course_id = cid and source in ('upi', 'admin', 'center');
      end if;
    end loop;
    if adm.id is not null then
      update public.gci_admissions set payment_status = 'rejected', payment_verified_at = null,
             status = case when certificate_id is null and status = 'approved' then 'pending' else status end
       where id = adm.id;
    end if;
    return 'Updated';
  else
    if adm.id is not null then update public.gci_admissions set payment_status = 'submitted', payment_verified_at = null where id = adm.id and payment_status <> 'verified'; end if;
  end if;
  return 'Updated';
end $$;

revoke all on function public.gci_create_course_order(int[], text, text, text, text, text) from public, anon;
grant execute on function public.gci_create_course_order(int[], text, text, text, text, text) to authenticated;
revoke all on function public.gci_set_course_order_status(bigint, text, text) from public, anon;
grant execute on function public.gci_set_course_order_status(bigint, text, text) to authenticated;

notify pgrst, 'reload schema';
