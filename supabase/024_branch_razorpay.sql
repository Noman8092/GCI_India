-- 024: Per-Branch & HQ Razorpay Payment Link + Standard Checkout Support
-- Run ONCE in Supabase -> SQL Editor, AFTER 021/022/023. Safe to re-run (idempotent).

-- ---------- 1. Add Razorpay columns to gci_centers (per-branch) ----------
alter table public.gci_centers
  add column if not exists razorpay_enabled boolean not null default false,
  add column if not exists razorpay_link text not null default '' check (char_length(razorpay_link) <= 500),
  add column if not exists razorpay_key_id text not null default '' check (char_length(razorpay_key_id) <= 100);

-- ---------- 2. Add Razorpay columns to gci_site_settings (HQ direct students) ----------
alter table public.gci_site_settings
  add column if not exists razorpay_enabled boolean not null default false,
  add column if not exists razorpay_link text not null default '' check (char_length(razorpay_link) <= 500),
  add column if not exists razorpay_key_id text not null default '' check (char_length(razorpay_key_id) <= 100);

-- ---------- 3. Track payment_method on gci_course_orders ----------
alter table public.gci_course_orders
  add column if not exists payment_method text not null default 'upi'
  check (payment_method in ('upi', 'razorpay'));

-- ---------- 4. Update gci_my_payment_config() to return Branch or HQ UPI + Razorpay config ----------
create or replace function public.gci_my_payment_config()
returns jsonb language plpgsql security definer stable set search_path = public as $$
declare
  uid uuid := auth.uid();
  v_cid bigint := null;
  c public.gci_centers;
  s public.gci_site_settings;
begin
  if uid is not null then
    select center_id into v_cid from public.profiles where id = uid;
    if v_cid is null then
      select center_id into v_cid from public.gci_admissions
       where user_id = uid and center_id is not null and status <> 'rejected'
       order by id desc limit 1;
    end if;
  end if;

  if v_cid is not null then
    select * into c from public.gci_centers where id = v_cid and status = 'approved' limit 1;
    if found and c.payment_mode = 'branch_upi' and (
      coalesce(c.upi_id, '') <> '' or
      coalesce(c.upi_qr_url, '') <> '' or
      (coalesce(c.razorpay_enabled, false) and (coalesce(c.razorpay_link, '') <> '' or coalesce(c.razorpay_key_id, '') <> ''))
    ) then
      return jsonb_build_object(
        'source', 'branch',
        'center_id', c.id,
        'center_name', c.name,
        'center_code', c.center_code,
        'upi_id', coalesce(c.upi_id, ''),
        'upi_name', coalesce(nullif(c.upi_name, ''), c.name),
        'upi_qr_url', coalesce(c.upi_qr_url, ''),
        'razorpay_enabled', coalesce(c.razorpay_enabled, false),
        'razorpay_link', coalesce(c.razorpay_link, ''),
        'razorpay_key_id', coalesce(c.razorpay_key_id, ''),
        'pg_provider', case when coalesce(c.razorpay_enabled, false) and (coalesce(c.razorpay_link, '') <> '' or coalesce(c.razorpay_key_id, '') <> '') then 'razorpay' else 'upi' end
      );
    end if;
  end if;

  select * into s from public.gci_site_settings where id = 1 limit 1;
  return jsonb_build_object(
    'source', 'hq',
    'center_id', null,
    'center_name', 'GCI India',
    'center_code', 'HQ',
    'upi_id', coalesce(s.upi_id, ''),
    'upi_name', coalesce(nullif(s.upi_name, ''), 'GCI India'),
    'upi_qr_url', coalesce(s.upi_qr_url, ''),
    'razorpay_enabled', coalesce(s.razorpay_enabled, false),
    'razorpay_link', coalesce(s.razorpay_link, ''),
    'razorpay_key_id', coalesce(s.razorpay_key_id, ''),
    'pg_provider', case when coalesce(s.razorpay_enabled, false) and (coalesce(s.razorpay_link, '') <> '' or coalesce(s.razorpay_key_id, '') <> '') then 'razorpay' else 'upi' end
  );
end $$;

-- ---------- 5. Center Admin RPC: Update own Branch Razorpay Link & Key ID ----------
create or replace function public.gci_center_update_razorpay(
  p_razorpay_enabled boolean,
  p_razorpay_link text default '',
  p_razorpay_key_id text default ''
) returns jsonb language plpgsql security definer set search_path = public as $$
declare
  cid bigint := public.my_center_id();
  v_on boolean := coalesce(p_razorpay_enabled, false);
  v_link text := trim(coalesce(p_razorpay_link, ''));
  v_key text := trim(coalesce(p_razorpay_key_id, ''));
  r public.gci_centers;
begin
  if cid is null then
    raise exception 'GCI: Only approved centers can update Razorpay settings.';
  end if;

  if v_link <> '' and v_link !~* '^https://([a-z0-9\-]+\.)?(rzp\.io|razorpay\.me|razorpay\.com)(/.*)?$' then
    raise exception 'GCI: Please enter a valid Razorpay link starting with https://rzp.io/, https://razorpay.me/ or https://pages.razorpay.com/';
  end if;

  if v_key <> '' and v_key !~ '^rzp_(live|test)_[A-Za-z0-9]{8,40}$' then
    raise exception 'GCI: Razorpay Key ID must start with rzp_live_ or rzp_test_ (never enter your Key Secret).';
  end if;

  if v_on and v_link = '' and v_key = '' then
    raise exception 'GCI: Please paste your Razorpay Payment Link or Razorpay Key ID before enabling Razorpay.';
  end if;

  update public.gci_centers set
    razorpay_enabled = v_on,
    razorpay_link = left(v_link, 500),
    razorpay_key_id = left(v_key, 100),
    pg_provider = case when v_on and (v_link <> '' or v_key <> '') then 'razorpay' else 'upi' end
  where id = cid
  returning * into r;

  return to_jsonb(r);
end $$;

grant execute on function public.gci_center_update_razorpay(boolean, text, text) to authenticated;

-- ---------- 6. Update gci_create_course_order() to accept Razorpay pay_... IDs (underscores) & tag payment_method ----------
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
