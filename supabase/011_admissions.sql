-- GCI India: Admissions (Application Form + Student ID + Certificate)
-- Run this whole file once in Supabase -> SQL Editor. Safe to re-run.
-- Needs supabase/004_admin_and_courses.sql to have been run before (public.is_admin()).

create sequence if not exists public.gci_admission_seq start 1;
create sequence if not exists public.gci_admission_cert_seq start 1;

create table if not exists public.gci_admissions (
  id bigint generated always as identity primary key,
  -- One number per student: it is the Application No., the Student ID and the Registration No.
  application_no text not null unique default (
    'GCI-' || to_char(now() at time zone 'Asia/Kolkata', 'YYYY') || '-' || lpad(nextval('public.gci_admission_seq')::text, 5, '0')),
  full_name text not null check (char_length(full_name) between 2 and 100),
  father_name text not null default '' check (char_length(father_name) <= 100),
  dob date,
  gender text not null default 'Male' check (gender in ('Male', 'Female', 'Other')),
  mobile text not null check (mobile ~ '^[6-9][0-9]{9}$'),
  email text not null default '' check (char_length(email) <= 120),
  address text not null default '' check (char_length(address) <= 300),
  course_id int references public.courses(id) on delete set null,
  course_title text not null check (char_length(course_title) between 2 and 150),
  duration_text text not null default '' check (char_length(duration_text) <= 40),
  mode text not null default 'Online' check (mode in ('Online', 'Offline')),
  batch text not null default 'Morning' check (batch in ('Morning', 'Afternoon', 'Evening')),
  photo_data text not null default '' check (char_length(photo_data) <= 200000),   -- small JPEG data URL (resized in the browser)
  student_signature text not null default '' check (char_length(student_signature) <= 100),
  application_date date not null default ((now() at time zone 'Asia/Kolkata')::date),
  valid_upto date,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  verified_by text not null default '' check (char_length(verified_by) <= 100),
  certificate_id text unique,
  completion_date date,
  certificate_issued_at timestamptz,
  certificate_revoked boolean not null default false,
  source text not null default 'admin' check (source in ('admin', 'online')),
  admin_note text not null default '' check (char_length(admin_note) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists gci_admissions_status_idx on public.gci_admissions (status, created_at desc);
create index if not exists gci_admissions_mobile_idx on public.gci_admissions (mobile);

create or replace function public.gci_admissions_touch() returns trigger language plpgsql as $$
begin new.updated_at := now(); return new; end $$;
drop trigger if exists gci_admissions_touch on public.gci_admissions;
create trigger gci_admissions_touch before update on public.gci_admissions
  for each row execute function public.gci_admissions_touch();

-- ---------- Row Level Security: only administrators can read/write the table directly ----------
alter table public.gci_admissions enable row level security;
drop policy if exists "admin manage admissions" on public.gci_admissions;
create policy "admin manage admissions" on public.gci_admissions for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
revoke all on public.gci_admissions from anon, authenticated;
grant select, insert, update, delete on public.gci_admissions to authenticated;   -- still limited by the policy above
revoke all on sequence public.gci_admission_seq, public.gci_admission_cert_seq from anon, authenticated;
grant usage on sequence public.gci_admission_seq to authenticated;                -- admin inserts use the default number

-- ---------- Public: a student submits an online admission application ----------
create or replace function public.gci_submit_admission(
  p_name text, p_father text, p_dob date, p_gender text, p_mobile text, p_email text, p_address text,
  p_course_title text, p_course_id int, p_duration text, p_mode text, p_batch text,
  p_photo text, p_signature text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare r public.gci_admissions; mob text := regexp_replace(coalesce(p_mobile, ''), '[^0-9]', '', 'g');
begin
  mob := right(mob, 10);
  if char_length(trim(coalesce(p_name, ''))) < 2 then raise exception 'GCI: Please enter the student''s full name.'; end if;
  if mob !~ '^[6-9][0-9]{9}$' then raise exception 'GCI: Please enter a valid 10-digit mobile number.'; end if;
  if char_length(trim(coalesce(p_course_title, ''))) < 2 then raise exception 'GCI: Please choose a course.'; end if;
  if char_length(coalesce(p_photo, '')) > 200000 then raise exception 'GCI: Photo is too large. Please upload a smaller photo.'; end if;
  if coalesce(p_photo, '') <> '' and p_photo !~ '^data:image/(jpeg|png|webp);base64,' then raise exception 'GCI: Invalid photo.'; end if;
  if p_dob is not null and (p_dob > current_date or p_dob < date '1940-01-01') then raise exception 'GCI: Please check the date of birth.'; end if;
  if exists (select 1 from gci_admissions where mobile = mob and lower(course_title) = lower(trim(p_course_title)) and status in ('pending', 'approved')) then
    raise exception 'GCI: An application for this course with this mobile number already exists. Please contact GCI India on WhatsApp.';
  end if;
  if (select count(*) from gci_admissions where source = 'online' and created_at > now() - interval '1 hour') >= 60 then
    raise exception 'GCI: Too many applications right now. Please try again in a little while.';
  end if;
  insert into gci_admissions (full_name, father_name, dob, gender, mobile, email, address, course_id, course_title, duration_text,
                              mode, batch, photo_data, student_signature, source, valid_upto)
  values (trim(p_name), trim(coalesce(p_father, '')), p_dob,
          case when p_gender in ('Male', 'Female', 'Other') then p_gender else 'Male' end, mob,
          trim(coalesce(p_email, '')), trim(coalesce(p_address, '')),
          (select id from courses where id = p_course_id), trim(p_course_title), trim(coalesce(p_duration, '')),
          case when p_mode = 'Offline' then 'Offline' else 'Online' end,
          case when p_batch in ('Morning', 'Afternoon', 'Evening') then p_batch else 'Morning' end,
          coalesce(p_photo, ''), trim(coalesce(p_signature, p_name)), 'online',
          (date_trunc('month', (now() at time zone 'Asia/Kolkata')::date + interval '6 months') + interval '1 month - 1 day')::date)
  returning * into r;
  return jsonb_build_object('ok', true, 'application_no', r.application_no, 'application_date', r.application_date, 'status', r.status);
end $$;

-- ---------- Public: a student opens his own documents with Application/Student No. + mobile ----------
create or replace function public.gci_get_admission(p_no text, p_mobile text)
returns jsonb language plpgsql security definer set search_path = public stable as $$
declare r public.gci_admissions; mob text := right(regexp_replace(coalesce(p_mobile, ''), '[^0-9]', '', 'g'), 10);
begin
  select * into r from gci_admissions where upper(application_no) = upper(trim(p_no)) and mobile = mob;
  if not found then return null; end if;
  return jsonb_build_object(
    'application_no', r.application_no, 'full_name', r.full_name, 'father_name', r.father_name, 'dob', r.dob, 'gender', r.gender,
    'mobile', r.mobile, 'email', r.email, 'address', r.address, 'course_title', r.course_title, 'duration_text', r.duration_text,
    'mode', r.mode, 'batch', r.batch, 'photo_data', r.photo_data, 'student_signature', r.student_signature,
    'application_date', r.application_date, 'valid_upto', r.valid_upto, 'status', r.status, 'verified_by', r.verified_by,
    'certificate_id', case when r.certificate_revoked then null else r.certificate_id end,
    'completion_date', r.completion_date, 'certificate_issued_at', r.certificate_issued_at);
end $$;

-- ---------- Public: verify a Student ID (QR on ID card) or a Certificate ID (QR on certificate) ----------
create or replace function public.gci_verify_credential(p_code text)
returns table (kind text, code text, student_name text, course_title text, batch text, mode text, duration_text text,
               status text, valid_upto date, completion_date date, issued_at timestamptz, revoked boolean)
language sql security definer set search_path = public stable as $$
  select 'certificate'::text, a.certificate_id, a.full_name, a.course_title, a.batch, a.mode, a.duration_text,
         a.status, a.valid_upto, a.completion_date, a.certificate_issued_at, a.certificate_revoked
  from gci_admissions a where a.certificate_id is not null and upper(a.certificate_id) = upper(trim(p_code))
  union all
  select 'student'::text, a.application_no, a.full_name, a.course_title, a.batch, a.mode, a.duration_text,
         a.status, a.valid_upto, a.completion_date, null::timestamptz, false
  from gci_admissions a where upper(a.application_no) = upper(trim(p_code))
  limit 1
$$;

-- ---------- Admin: issue (or re-issue) the certificate ----------
create or replace function public.gci_adm_issue_certificate(p_id bigint, p_completion date)
returns public.gci_admissions language plpgsql security definer set search_path = public as $$
declare r public.gci_admissions;
begin
  if not public.is_admin() then raise exception 'GCI: Only administrators can issue certificates.'; end if;
  select * into r from gci_admissions where id = p_id for update;
  if not found then raise exception 'GCI: Admission not found.'; end if;
  if r.status <> 'approved' then raise exception 'GCI: Approve the admission before issuing a certificate.'; end if;
  update gci_admissions set
    certificate_id = coalesce(certificate_id, 'GCI-CERT-' || lpad(nextval('public.gci_admission_cert_seq')::text, 4, '0')),
    completion_date = coalesce(p_completion, (now() at time zone 'Asia/Kolkata')::date),
    certificate_issued_at = coalesce(certificate_issued_at, now()),
    certificate_revoked = false
  where id = p_id returning * into r;
  return r;
end $$;

revoke all on function public.gci_submit_admission(text, text, date, text, text, text, text, text, int, text, text, text, text, text) from public, anon, authenticated;
revoke all on function public.gci_get_admission(text, text) from public, anon, authenticated;
revoke all on function public.gci_verify_credential(text) from public, anon, authenticated;
revoke all on function public.gci_adm_issue_certificate(bigint, date) from public, anon, authenticated;
grant execute on function public.gci_submit_admission(text, text, date, text, text, text, text, text, int, text, text, text, text, text) to anon, authenticated;
grant execute on function public.gci_get_admission(text, text) to anon, authenticated;
grant execute on function public.gci_verify_credential(text) to anon, authenticated;
grant execute on function public.gci_adm_issue_certificate(bigint, date) to authenticated;
