-- 028: FIX "Something went wrong" on the cart's "I have paid, submit order" button.
-- Cause: the version of gci_create_course_order() from 024_branch_razorpay.sql used columns/arguments that do not exist
--   (gci_course_orders.full_name, gci_admissions.payment_order_id / payment_amount, gci_validate_coupon(code, ids)),
--   inserted NULL into the NOT NULL coupon_code column, and dropped the HQ-commission snapshot added in 021.
-- This restores the correct 021 logic and keeps the 024 Razorpay (pay_...) support.
-- (v2: also handles a student whose branch row is missing -> no more NULL hq_commission_pct error)
-- Run once in Supabase Dashboard -> SQL Editor. Safe to re-run.

create or replace function public.gci_create_course_order(
  p_course_ids int[], p_coupon_code text default '', p_name text default '', p_mobile text default '', p_utr text default '',
  p_application_no text default ''
) returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid(); v_email text; v_ids int[]; v_titles text; v_sub int := 0; v_disc int := 0; v_amt int := 0;
  v_code text := upper(regexp_replace(trim(coalesce(p_coupon_code, '')), '\s+', '', 'g')); v_cp jsonb;
  v_utr text := regexp_replace(trim(coalesce(p_utr, '')), '\s+', '', 'g');
  v_mob text := regexp_replace(coalesce(p_mobile, ''), '\D', '', 'g'); v_name text := left(trim(coalesce(p_name, '')), 100);
  v_oid bigint; adm public.gci_admissions; v_cid bigint := null;
  v_pct numeric(5,2) := 0; v_hq_amt int := 0; v_br_amt int := 0; v_settle text := 'na';
  v_pm text := 'upi';
begin
  if v_uid is null then return jsonb_build_object('ok', false, 'error', 'Please log in to place an order.'); end if;
  if char_length(v_name) < 2 then return jsonb_build_object('ok', false, 'error', 'Please enter your full name.'); end if;
  if not (v_mob ~ '^[6-9][0-9]{9}$') then return jsonb_build_object('ok', false, 'error', 'Please enter a valid 10-digit mobile number.'); end if;
  if not (v_utr ~ '^[A-Za-z0-9_\-]{6,40}$') then return jsonb_build_object('ok', false, 'error', 'Please enter a valid Razorpay Payment ID (pay_...) or UPI UTR number (6–40 characters).'); end if;
  if v_utr ~* '^pay_' then v_pm := 'razorpay'; end if;

  select array_agg(id order by id), string_agg(title, ', ' order by id), coalesce(sum(price), 0)
    into v_ids, v_titles, v_sub from public.courses
   where id = any(coalesce(p_course_ids, '{}'::int[])) and published = true and price > 0;
  if v_ids is null or array_length(v_ids, 1) is null or v_sub <= 0 then
    return jsonb_build_object('ok', false, 'error', 'No valid paid courses found in your cart.');
  end if;

  select * into adm from public.gci_admissions where upper(application_no) = upper(trim(coalesce(p_application_no, ''))) and user_id = v_uid;
  if not found then return jsonb_build_object('ok', false, 'error', 'Please complete the admission form first. Your Application ID is created there.'); end if;
  if adm.status = 'rejected' then return jsonb_build_object('ok', false, 'error', 'This application was rejected. Please contact GCI India.'); end if;
  if adm.payment_status = 'verified' then return jsonb_build_object('ok', false, 'error', 'Your admission for this course is already approved.'); end if;
  if adm.payment_status = 'submitted' then return jsonb_build_object('ok', false, 'error', 'A payment is already submitted for this Application ID. Please wait for verification.'); end if;
  if adm.course_id is not null and not (adm.course_id = any(v_ids)) then
    return jsonb_build_object('ok', false, 'error', 'This Application ID is for a different course. Please apply for the course in your cart.');
  end if;

  v_cid := coalesce(adm.center_id, (select p.center_id from public.profiles p where p.id = v_uid));

  if v_code <> '' then
    select public.gci_validate_coupon(v_code, v_sub, v_ids::bigint[]) into v_cp;
    if coalesce((v_cp->>'ok')::boolean, false) then
      v_disc := coalesce((v_cp->>'discount')::int, 0); v_code := coalesce(v_cp->>'code', v_code); perform public.gci_redeem_coupon(v_code);
    else v_code := ''; v_disc := 0; end if;
  end if;

  v_amt := greatest(v_sub - v_disc, 0);
  if v_cid is not null then
    select c.hq_commission_pct into v_pct from public.gci_centers c where c.id = v_cid;
    if not found then
      v_cid := null; v_pct := 0;            -- unknown / deleted branch: treat as an HQ (direct) order
    else
      v_pct := greatest(0, least(100, coalesce(v_pct, 20)));
      v_hq_amt := round(v_amt * v_pct / 100.0)::int;
      v_br_amt := v_amt - v_hq_amt;
      v_settle := 'unsettled';
    end if;
  end if;

  select coalesce(email, '') into v_email from auth.users where id = v_uid;
  insert into public.gci_course_orders (
    user_id, center_id, course_ids, course_titles, name, mobile, email,
    subtotal, coupon_code, discount, amount, utr, status, admission_id, application_no,
    hq_commission_pct, hq_commission_amount, branch_earning_amount, settlement_status, payment_method
  ) values (
    v_uid, v_cid, v_ids, coalesce(v_titles, ''), v_name, v_mob, v_email,
    v_sub, v_code, v_disc, v_amt, v_utr, 'pending', adm.id, adm.application_no,
    v_pct, v_hq_amt, v_br_amt, v_settle, v_pm
  ) returning id into v_oid;

  update public.gci_admissions set order_id = v_oid, payment_status = 'submitted', amount_paid = v_amt, center_id = coalesce(center_id, v_cid) where id = adm.id;
  return jsonb_build_object('ok', true, 'id', v_oid, 'amount', v_amt, 'discount', v_disc, 'coupon_code', v_code, 'application_no', adm.application_no, 'payment_method', v_pm);
end $$;
revoke all on function public.gci_create_course_order(int[], text, text, text, text, text) from public, anon;
grant execute on function public.gci_create_course_order(int[], text, text, text, text, text) to authenticated;
