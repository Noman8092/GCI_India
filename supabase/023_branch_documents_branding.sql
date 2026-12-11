-- 023: Branch Name, Center Code & "Affiliated by GCI India" on Admission Form, Student ID Card, Certificate & Public Verification.
-- Run ONCE in Supabase -> SQL Editor, AFTER 020_centers_branches.sql. Safe to re-run.

-- ---------- 1. Student Document Lookup: include branch details when admission belongs to a center ----------
create or replace function public.gci_get_admission(p_no text, p_mobile text)
returns jsonb language plpgsql security definer set search_path = public stable as $$
declare
  r public.gci_admissions;
  c public.gci_centers;
  mob text := right(regexp_replace(coalesce(p_mobile, ''), '[^0-9]', '', 'g'), 10);
begin
  select * into r from gci_admissions where upper(application_no) = upper(trim(p_no))
     and ((mob <> '' and mobile = mob) or (auth.uid() is not null and user_id = auth.uid()));
  if not found then return null; end if;
  if r.center_id is not null then
    select * into c from public.gci_centers where id = r.center_id limit 1;
  end if;
  return jsonb_build_object(
    'application_no', r.application_no, 'full_name', r.full_name, 'father_name', r.father_name, 'dob', r.dob, 'gender', r.gender,
    'mobile', r.mobile, 'email', r.email, 'address', r.address, 'course_id', r.course_id, 'course_title', r.course_title, 'duration_text', r.duration_text,
    'mode', r.mode, 'batch', r.batch, 'photo_data', r.photo_data, 'student_signature', r.student_signature,
    'application_date', r.application_date, 'valid_upto', r.valid_upto, 'status', r.status, 'payment_status', r.payment_status, 'verified_by', r.verified_by,
    'certificate_id', case when r.certificate_revoked then null else r.certificate_id end,
    'completion_date', r.completion_date, 'certificate_issued_at', r.certificate_issued_at,
    'center_id', r.center_id,
    'center_name', coalesce(c.name, ''),
    'center_code', coalesce(c.center_code, ''),
    'center_city', coalesce(c.city, ''),
    'center_state', coalesce(c.state, ''),
    'center_address', coalesce(c.address, '')
  );
end $$;

-- ---------- 2. Public QR / Credential Verification: include Study Center Name & Code ----------
drop function if exists public.gci_verify_credential(text);
create or replace function public.gci_verify_credential(p_code text)
returns table (
  kind text, code text, student_name text, course_title text, batch text, mode text, duration_text text,
  status text, valid_upto date, completion_date date, issued_at timestamptz, revoked boolean,
  center_name text, center_code text
)
language sql security definer set search_path = public stable as $$
  select 'certificate'::text, a.certificate_id, a.full_name, a.course_title, a.batch, a.mode, a.duration_text,
         a.status, a.valid_upto, a.completion_date, a.certificate_issued_at, a.certificate_revoked,
         coalesce(c.name, ''), coalesce(c.center_code, '')
    from public.gci_admissions a
    left join public.gci_centers c on c.id = a.center_id
   where a.certificate_id is not null and upper(a.certificate_id) = upper(trim(p_code))
  union all
  select 'student'::text, a.application_no, a.full_name, a.course_title, a.batch, a.mode, a.duration_text,
         a.status, a.valid_upto, a.completion_date, null::timestamptz, false,
         coalesce(c.name, ''), coalesce(c.center_code, '')
    from public.gci_admissions a
    left join public.gci_centers c on c.id = a.center_id
   where upper(a.application_no) = upper(trim(p_code))
  limit 1
$$;

revoke all on function public.gci_get_admission(text, text) from public, anon, authenticated;
grant execute on function public.gci_get_admission(text, text) to anon, authenticated;

revoke all on function public.gci_verify_credential(text) from public, anon, authenticated;
grant execute on function public.gci_verify_credential(text) to anon, authenticated;

notify pgrst, 'reload schema';
