-- 013: Application ID -> payment checkout -> admin payment verification -> admission approved -> course unlocked.
-- Run ONCE in Supabase -> SQL Editor, AFTER 004, 010, 011 and 012. Safe to re-run.

-- ---------- 1. link admissions <-> course orders (payments) ----------
alter table public.gci_admissions add column if not exists user_id uuid references auth.users(id) on delete set null;
alter table public.gci_admissions add column if not exists order_id bigint;
alter table public.gci_admissions add column if not exists payment_status text not null default 'unpaid';
alter table public.gci_admissions add column if not exists amount_paid int;
alter table public.gci_admissions add column if not exists payment_verified_at timestamptz;
alter table public.gci_admissions drop constraint if exists gci_admissions_payment_status_check;
alter table public.gci_admissions add constraint gci_admissions_payment_status_check check (payment_status in ('unpaid', 'submitted', 'verified', 'rejected'));
create index if not exists gci_admissions_user_idx on public.gci_admissions (user_id);

alter table public.gci_course_orders add column if not exists admission_id bigint references public.gci_admissions(id) on delete set null;
alter table public.gci_course_orders add column if not exists application_no text not null default '';

-- ---------- 2. student submits the admission form (remembers the logged-in student) ----------
create or replace function public.gci_submit_admission(
  p_name text, p_father text, p_dob date, p_gender text, p_mobile text, p_email text, p_address text,
  p_course_title text, p_course_id int, p_duration text, p_mode text, p_batch text,
  p_photo text, p_signature text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare r public.gci_admissions; mob text := right(regexp_replace(coalesce(p_mobile, ''), '[^0-9]', '', 'g'), 10); uid uuid := auth.uid();
begin
  if char_length(trim(coalesce(p_name, ''))) < 2 then raise exception 'GCI: Please enter the student''s full name.'; end if;
  if mob !~ '^[6-9][0-9]{9}$' then raise exception 'GCI: Please enter a valid 10-digit mobile number.'; end if;
  if char_length(trim(coalesce(p_course_title, ''))) < 2 then raise exception 'GCI: Please choose a course.'; end if;
  if char_length(coalesce(p_photo, '')) > 200000 then raise exception 'GCI: Photo is too large. Please upload a smaller photo.'; end if;
  if coalesce(p_photo, '') <> '' and p_photo !~ '^data:image/(jpeg|png|webp);base64,' then raise exception 'GCI: Invalid photo.'; end if;
  if p_dob is not null and (p_dob > current_date or p_dob < date '1940-01-01') then raise exception 'GCI: Please check the date of birth.'; end if;
  -- the same logged-in student re-submitting for the same course gets his existing Application ID back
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
                              mode, batch, photo_data, student_signature, source, valid_upto, user_id)
  values (trim(p_name), trim(coalesce(p_father, '')), p_dob,
          case when p_gender in ('Male', 'Female', 'Other') then p_gender else 'Male' end, mob,
          trim(coalesce(p_email, '')), trim(coalesce(p_address, '')),
          (select id from courses where id = p_course_id), trim(p_course_title), trim(coalesce(p_duration, '')),
          case when p_mode = 'Offline' then 'Offline' else 'Online' end,
          case when p_batch in ('Morning', 'Afternoon', 'Evening') then p_batch else 'Morning' end,
          coalesce(p_photo, ''), trim(coalesce(p_signature, p_name)), 'online',
          (date_trunc('month', (now() at time zone 'Asia/Kolkata')::date + interval '6 months') + interval '1 month - 1 day')::date, uid)
  returning * into r;
  return jsonb_build_object('ok', true, 'application_no', r.application_no, 'application_date', r.application_date, 'status', r.status, 'payment_status', r.payment_status);
end $$;
revoke all on function public.gci_submit_admission(text, text, date, text, text, text, text, text, int, text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.gci_submit_admission(text, text, date, text, text, text, text, text, int, text, text, text, text, text) to anon, authenticated;

-- ---------- 3. the logged-in student's own admissions (for My learning + checkout) ----------
create or replace function public.gci_my_admissions() returns jsonb
language sql security definer set search_path = public stable as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'application_no', a.application_no, 'full_name', a.full_name, 'course_id', a.course_id, 'course_title', a.course_title,
    'status', a.status, 'payment_status', a.payment_status, 'amount_paid', a.amount_paid, 'certificate_id',
    case when a.certificate_revoked then null else a.certificate_id end, 'application_date', a.application_date) order by a.id desc), '[]'::jsonb)
  from gci_admissions a where a.user_id = auth.uid() and auth.uid() is not null
$$;
revoke all on function public.gci_my_admissions() from public, anon, authenticated;
grant execute on function public.gci_my_admissions() to authenticated;

-- ---------- 4. documents: Student ID + mobile, or simply the logged-in owner ----------
create or replace function public.gci_get_admission(p_no text, p_mobile text)
returns jsonb language plpgsql security definer set search_path = public stable as $$
declare r public.gci_admissions; mob text := right(regexp_replace(coalesce(p_mobile, ''), '[^0-9]', '', 'g'), 10);
begin
  select * into r from gci_admissions where upper(application_no) = upper(trim(p_no))
     and ((mob <> '' and mobile = mob) or (auth.uid() is not null and user_id = auth.uid()));
  if not found then return null; end if;
  return jsonb_build_object(
    'application_no', r.application_no, 'full_name', r.full_name, 'father_name', r.father_name, 'dob', r.dob, 'gender', r.gender,
    'mobile', r.mobile, 'email', r.email, 'address', r.address, 'course_id', r.course_id, 'course_title', r.course_title, 'duration_text', r.duration_text,
    'mode', r.mode, 'batch', r.batch, 'photo_data', r.photo_data, 'student_signature', r.student_signature,
    'application_date', r.application_date, 'valid_upto', r.valid_upto, 'status', r.status, 'payment_status', r.payment_status, 'verified_by', r.verified_by,
    'certificate_id', case when r.certificate_revoked then null else r.certificate_id end,
    'completion_date', r.completion_date, 'certificate_issued_at', r.certificate_issued_at);
end $$;

-- ---------- 5. checkout: an order must belong to an Application ID of the same student ----------
drop function if exists public.gci_create_course_order(int[], text, text, text, text);
create or replace function public.gci_create_course_order(
  p_course_ids int[], p_coupon_code text default '', p_name text default '', p_mobile text default '', p_utr text default '',
  p_application_no text default ''
) returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid(); v_email text; v_ids int[]; v_titles text; v_sub int := 0; v_disc int := 0;
  v_code text := upper(regexp_replace(trim(coalesce(p_coupon_code, '')), '\s+', '', 'g')); v_cp jsonb;
  v_utr text := regexp_replace(trim(coalesce(p_utr, '')), '\s+', '', 'g');
  v_mob text := regexp_replace(coalesce(p_mobile, ''), '\D', '', 'g'); v_name text := left(trim(coalesce(p_name, '')), 100);
  v_oid bigint; adm public.gci_admissions;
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

  -- STEP 1 must be done: a valid Application ID that belongs to this student and this course
  select * into adm from public.gci_admissions where upper(application_no) = upper(trim(coalesce(p_application_no, ''))) and user_id = v_uid;
  if not found then return jsonb_build_object('ok', false, 'error', 'Please complete the admission form first. Your Application ID is created there.'); end if;
  if adm.status = 'rejected' then return jsonb_build_object('ok', false, 'error', 'This application was rejected. Please contact GCI India.'); end if;
  if adm.payment_status = 'verified' then return jsonb_build_object('ok', false, 'error', 'Payment for this application is already verified.'); end if;
  if adm.payment_status = 'submitted' then return jsonb_build_object('ok', false, 'error', 'Your payment is already submitted and waiting for verification.'); end if;
  if adm.course_id is not null and not (adm.course_id = any(v_ids)) then
    return jsonb_build_object('ok', false, 'error', 'Your Application ID is for a different course. Please add that course to the cart.');
  end if;

  if v_code <> '' then
    select public.gci_validate_coupon(v_code, v_sub, v_ids::bigint[]) into v_cp;
    if coalesce((v_cp->>'ok')::boolean, false) then
      v_disc := coalesce((v_cp->>'discount')::int, 0); v_code := coalesce(v_cp->>'code', v_code); perform public.gci_redeem_coupon(v_code);
    else v_code := ''; v_disc := 0; end if;
  end if;

  select coalesce(email, '') into v_email from auth.users where id = v_uid;
  insert into public.gci_course_orders (user_id, course_ids, course_titles, name, mobile, email, subtotal, coupon_code, discount, amount, utr, status, admission_id, application_no)
  values (v_uid, v_ids, coalesce(v_titles, ''), v_name, v_mob, v_email, v_sub, v_code, v_disc, greatest(v_sub - v_disc, 0), v_utr, 'pending', adm.id, adm.application_no)
  returning id into v_oid;

  update public.gci_admissions set order_id = v_oid, payment_status = 'submitted', amount_paid = greatest(v_sub - v_disc, 0) where id = adm.id;
  return jsonb_build_object('ok', true, 'id', v_oid, 'amount', greatest(v_sub - v_disc, 0), 'discount', v_disc, 'coupon_code', v_code, 'application_no', adm.application_no);
end $$;
revoke all on function public.gci_create_course_order(int[], text, text, text, text, text) from public, anon;
grant execute on function public.gci_create_course_order(int[], text, text, text, text, text) to authenticated;

-- ---------- 6. admin verifies the payment: approves the admission AND unlocks the course(s) ----------
create or replace function public.gci_set_course_order_status(p_order_id bigint, p_status text, p_note text default '')
returns text language plpgsql security definer set search_path = public as $$
declare o public.gci_course_orders; cid int; adm public.gci_admissions;
begin
  if not public.is_admin() then raise exception 'admins only'; end if;
  if p_status not in ('pending', 'paid', 'rejected') then raise exception 'invalid status'; end if;
  select * into o from public.gci_course_orders where id = p_order_id;
  if not found then return 'Order not found'; end if;

  update public.gci_course_orders set status = p_status,
         approved_at = case when p_status = 'paid' then now() else null end,
         admin_note = case when p_status = 'paid' then '' else left(trim(coalesce(p_note, '')), 480) end
   where id = p_order_id;

  select * into adm from public.gci_admissions where id = o.admission_id;

  if p_status = 'paid' then
    foreach cid in array o.course_ids loop
      insert into public.enrollments (user_id, course_id, source) values (o.user_id, cid, 'upi') on conflict (user_id, course_id) do nothing;
    end loop;
    if adm.id is not null then
      update public.gci_admissions set status = 'approved', payment_status = 'verified', amount_paid = o.amount, payment_verified_at = now(), order_id = o.id,
             verified_by = case when verified_by = '' then 'Payment verified' else verified_by end,
             valid_upto = coalesce(valid_upto, (date_trunc('month', (now() at time zone 'Asia/Kolkata')::date + interval '6 months') + interval '1 month - 1 day')::date)
       where id = adm.id;
    end if;
    return 'Unlocked';
  elsif p_status = 'rejected' then
    foreach cid in array o.course_ids loop
      if not exists (select 1 from public.gci_course_orders other where other.id <> o.id and other.user_id = o.user_id and other.status = 'paid' and cid = any(other.course_ids)) then
        delete from public.enrollments where user_id = o.user_id and course_id = cid and source in ('upi', 'admin');
      end if;
    end loop;
    if adm.id is not null then
      update public.gci_admissions set payment_status = 'rejected', payment_verified_at = null,
             status = case when certificate_id is null and status = 'approved' then 'pending' else status end
       where id = adm.id;   -- stays open: the student can pay again with the same Application ID
    end if;
    return 'Updated';
  else
    if adm.id is not null then update public.gci_admissions set payment_status = 'submitted', payment_verified_at = null where id = adm.id and payment_status <> 'verified'; end if;
  end if;
  return 'Updated';
end $$;
revoke all on function public.gci_set_course_order_status(bigint, text, text) from public, anon;
grant execute on function public.gci_set_course_order_status(bigint, text, text) to authenticated;

-- ---------- 7. admin approves an admission directly (cash / offline payment): also unlocks the course if the student has an account ----------
create or replace function public.gci_adm_set_status(p_id bigint, p_status text)
returns text language plpgsql security definer set search_path = public as $$
declare a public.gci_admissions;
begin
  if not public.is_admin() then raise exception 'admins only'; end if;
  if p_status not in ('pending', 'approved', 'rejected') then raise exception 'invalid status'; end if;
  select * into a from public.gci_admissions where id = p_id;
  if not found then return 'Admission not found'; end if;
  update public.gci_admissions set status = p_status,
    verified_by = case when p_status = 'approved' and verified_by = '' then 'Admin' else verified_by end,
    payment_status = case when p_status = 'approved' and payment_status <> 'verified' then 'verified' else payment_status end,
    payment_verified_at = case when p_status = 'approved' and payment_verified_at is null then now() else payment_verified_at end
   where id = p_id;
  if p_status = 'approved' and a.user_id is not null and a.course_id is not null then
    insert into public.enrollments (user_id, course_id, source) values (a.user_id, a.course_id, 'admin') on conflict (user_id, course_id) do nothing;
    return 'Approved and course unlocked';
  end if;
  return 'Updated';
end $$;
revoke all on function public.gci_adm_set_status(bigint, text) from public, anon;
grant execute on function public.gci_adm_set_status(bigint, text) to authenticated;

notify pgrst, 'reload schema';
