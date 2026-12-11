-- ============================================================================
-- GCI INDIA — 027: AUTHORIZED FRANCHISE CERTIFICATE & DIRECTOR ID VERIFICATION
-- 1. Extends gci_verify_credential(p_code) to verify Authorized Franchise
--    Center Codes (from Franchise Certificate & Director ID Card QR codes).
-- 2. Adds gci_center_update_director_photo(p_photo_path) so approved centers
--    can upload or update their passport-size Director Photo for their
--    Franchise Certificate & Director ID Card.
-- Safe to run multiple times (idempotent).
-- ============================================================================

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
  union all
  select 'franchise'::text, c.center_code, c.owner_name, c.name, coalesce(c.city, ''), coalesce(c.state, ''),
         coalesce(c.pincode, ''), c.status, null::date, null::date, c.created_at, (c.status <> 'approved'),
         c.name, c.center_code
    from public.gci_centers c
   where c.center_code is not null and upper(c.center_code) = upper(trim(p_code))
  limit 1
$$;

revoke all on function public.gci_verify_credential(text) from public, anon, authenticated;
grant execute on function public.gci_verify_credential(text) to anon, authenticated;

-- Allow an approved center admin to upload/update their passport-size Director Photo
create or replace function public.gci_center_update_director_photo(p_photo_path text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  cid bigint := public.my_center_id();
  r   public.gci_centers;
begin
  if cid is null then raise exception 'GCI: Approved center access required.'; end if;
  if trim(coalesce(p_photo_path, '')) = '' then raise exception 'GCI: Invalid photo path.'; end if;
  update public.gci_centers
     set director_photo_path = left(trim(p_photo_path), 240)
   where id = cid
   returning * into r;
  return to_jsonb(r);
end $$;

grant execute on function public.gci_center_update_director_photo(text) to authenticated;

notify pgrst, 'reload schema';
