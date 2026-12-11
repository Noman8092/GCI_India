-- ============================================================================
-- GCI INDIA — 026: FRANCHISE APPLICATION KYC FIELDS & PRIVATE DOCUMENT VAULT
-- Adds PIN code, Computer Lab Capacity, and 4 KYC document paths to gci_centers,
-- creates a private `center-kyc` storage bucket with strict applicant/HQ RLS,
-- and adds `gci_apply_center_kyc` RPC.
-- Safe to run multiple times (idempotent).
-- ============================================================================

-- 1. Add additional franchise & KYC columns to gci_centers
alter table public.gci_centers
  add column if not exists pincode             text not null default '',
  add column if not exists lab_capacity        text not null default '',
  add column if not exists director_photo_path text not null default '',
  add column if not exists director_cert_path  text not null default '',
  add column if not exists aadhaar_front_path  text not null default '',
  add column if not exists aadhaar_back_path   text not null default '';

-- 2. Private storage bucket for Franchise KYC documents (5 MB max per file)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'center-kyc',
  'center-kyc',
  false,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
)
on conflict (id) do update set
  public             = false,
  file_size_limit    = 5242880,
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];

-- 3. Strict Storage RLS for `center-kyc`
-- Applicants can upload/read/overwrite ONLY inside `<their-user-id>/...`
-- HQ Super Admins (`public.is_admin()`) can view & delete any KYC file.
drop policy if exists "center_kyc_owner_insert" on storage.objects;
create policy "center_kyc_owner_insert" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'center-kyc'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "center_kyc_owner_update" on storage.objects;
create policy "center_kyc_owner_update" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'center-kyc'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'center-kyc'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "center_kyc_owner_or_admin_select" on storage.objects;
create policy "center_kyc_owner_or_admin_select" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'center-kyc'
    and (
      public.is_admin()
      or (storage.foldername(name))[1] = auth.uid()::text
    )
  );

drop policy if exists "center_kyc_admin_delete" on storage.objects;
create policy "center_kyc_admin_delete" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'center-kyc'
    and public.is_admin()
  );

-- 4. RPC: Apply / Re-apply for a Franchise Center with KYC Documents
create or replace function public.gci_apply_center_kyc(
  p_name                text,
  p_owner_name          text,
  p_mobile              text,
  p_email               text,
  p_city                text,
  p_state               text,
  p_address             text,
  p_pincode             text default '',
  p_lab_capacity        text default '',
  p_director_photo_path text default '',
  p_director_cert_path  text default '',
  p_aadhaar_front_path  text default '',
  p_aadhaar_back_path   text default ''
) returns jsonb language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  mob text := right(regexp_replace(coalesce(p_mobile, ''), '[^0-9]', '', 'g'), 10);
  pin text := regexp_replace(coalesce(p_pincode, ''), '[^0-9]', '', 'g');
  ex  public.gci_centers;
  r   public.gci_centers;
begin
  if uid is null then raise exception 'GCI: Please log in first to apply as a Center.'; end if;
  if public.is_admin() then raise exception 'GCI: Super Admins cannot apply as a branch center.'; end if;
  if char_length(trim(coalesce(p_name, ''))) < 2 then raise exception 'GCI: Please enter the franchise / center name.'; end if;
  if char_length(trim(coalesce(p_owner_name, ''))) < 2 then raise exception 'GCI: Please enter the director full name.'; end if;
  if mob !~ '^[6-9][0-9]{9}$' then raise exception 'GCI: Please enter a valid 10-digit mobile number.'; end if;
  if pin <> '' and pin !~ '^[1-9][0-9]{5}$' then raise exception 'GCI: Please enter a valid 6-digit PIN code.'; end if;

  select * into ex from public.gci_centers where owner_user_id = uid limit 1;
  if found then
    if ex.status = 'approved' then raise exception 'GCI: Your center is already approved.'; end if;
    if ex.status = 'pending' then raise exception 'GCI: Your center application is already pending HQ approval.'; end if;
    if ex.status = 'suspended' then raise exception 'GCI: Your center is currently suspended. Please contact GCI India HQ.'; end if;
    -- Rejected: allow re-application with updated details & KYC docs
    update public.gci_centers set
      name                = left(trim(p_name), 120),
      owner_name          = left(trim(p_owner_name), 100),
      mobile              = mob,
      email               = left(trim(coalesce(p_email, '')), 120),
      city                = left(trim(coalesce(p_city, '')), 80),
      state               = left(trim(coalesce(p_state, '')), 60),
      address             = left(trim(coalesce(p_address, '')), 300),
      pincode             = left(pin, 6),
      lab_capacity        = left(trim(coalesce(p_lab_capacity, '')), 60),
      director_photo_path = case when trim(coalesce(p_director_photo_path, '')) <> '' then left(trim(p_director_photo_path), 240) else director_photo_path end,
      director_cert_path  = case when trim(coalesce(p_director_cert_path, '')) <> '' then left(trim(p_director_cert_path), 240) else director_cert_path end,
      aadhaar_front_path  = case when trim(coalesce(p_aadhaar_front_path, '')) <> '' then left(trim(p_aadhaar_front_path), 240) else aadhaar_front_path end,
      aadhaar_back_path   = case when trim(coalesce(p_aadhaar_back_path, '')) <> '' then left(trim(p_aadhaar_back_path), 240) else aadhaar_back_path end,
      status              = 'pending',
      admin_note          = ''
    where id = ex.id returning * into r;
    return to_jsonb(r);
  end if;

  insert into public.gci_centers (
    name, owner_user_id, owner_name, mobile, email, city, state, address,
    pincode, lab_capacity, director_photo_path, director_cert_path,
    aadhaar_front_path, aadhaar_back_path, status
  )
  values (
    left(trim(p_name), 120),
    uid,
    left(trim(p_owner_name), 100),
    mob,
    left(trim(coalesce(nullif(p_email, ''), (select email from auth.users where id = uid), '')), 120),
    left(trim(coalesce(p_city, '')), 80),
    left(trim(coalesce(p_state, '')), 60),
    left(trim(coalesce(p_address, '')), 300),
    left(pin, 6),
    left(trim(coalesce(p_lab_capacity, '')), 60),
    left(trim(coalesce(p_director_photo_path, '')), 240),
    left(trim(coalesce(p_director_cert_path, '')), 240),
    left(trim(coalesce(p_aadhaar_front_path, '')), 240),
    left(trim(coalesce(p_aadhaar_back_path, '')), 240),
    'pending'
  ) returning * into r;
  return to_jsonb(r);
end $$;

grant execute on function public.gci_apply_center_kyc(text,text,text,text,text,text,text,text,text,text,text,text,text) to authenticated;
