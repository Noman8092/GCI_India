-- 021: Branch-Wise UPI / QR Payment Settings + HQ Commission / Royalty Tracking (Razorpay/Cashfree-ready).
-- Run ONCE in Supabase -> SQL Editor, AFTER 020_centers_branches.sql. Safe to re-run.

-- ---------- 1. Add UPI, Payment Mode, Commission & Future Gateway fields to gci_centers ----------
alter table public.gci_centers
  add column if not exists upi_id text not null default '' check (char_length(upi_id) <= 100),
  add column if not exists upi_name text not null default '' check (char_length(upi_name) <= 100),
  add column if not exists upi_qr_url text not null default '' check (char_length(upi_qr_url) <= 500),
  add column if not exists payment_mode text not null default 'branch_upi' check (payment_mode in ('branch_upi', 'hq_upi')),
  add column if not exists hq_commission_pct numeric(5,2) not null default 20 check (hq_commission_pct >= 0 and hq_commission_pct <= 100),
  add column if not exists pg_provider text not null default 'upi' check (pg_provider in ('upi', 'razorpay', 'cashfree')),
  add column if not exists pg_account_id text not null default '' check (char_length(pg_account_id) <= 120);

-- ---------- 2. Add Commission & Settlement snapshot fields to gci_course_orders ----------
alter table public.gci_course_orders
  add column if not exists hq_commission_pct numeric(5,2) not null default 0,
  add column if not exists hq_commission_amount int not null default 0,
  add column if not exists branch_earning_amount int not null default 0,
  add column if not exists settlement_status text not null default 'na' check (settlement_status in ('na', 'unsettled', 'settled'));

-- Backfill commission numbers for existing branch course orders
update public.gci_course_orders o
   set hq_commission_pct = coalesce((select c.hq_commission_pct from public.gci_centers c where c.id = o.center_id), 0),
       hq_commission_amount = round(o.amount * coalesce((select c.hq_commission_pct from public.gci_centers c where c.id = o.center_id), 0) / 100.0)::int,
       branch_earning_amount = o.amount - round(o.amount * coalesce((select c.hq_commission_pct from public.gci_centers c where c.id = o.center_id), 0) / 100.0)::int,
       settlement_status = case when o.settlement_status = 'na' then 'unsettled' else o.settlement_status end
 where o.center_id is not null and o.hq_commission_amount = 0 and o.branch_earning_amount = 0;

-- ---------- 3. Storage policy: Approved Center Admins can upload their own UPI QR image under thumbnails/center_qr_<id>/ ----------
drop policy if exists "center upload own qr" on storage.objects;
create policy "center upload own qr" on storage.objects for insert to authenticated
  with check (
    bucket_id = 'thumbnails'
    and public.is_center_admin()
    and name like ('center_qr_' || public.my_center_id()::text || '/%')
  );

drop policy if exists "center update own qr" on storage.objects;
create policy "center update own qr" on storage.objects for update to authenticated
  using (
    bucket_id = 'thumbnails'
    and public.is_center_admin()
    and name like ('center_qr_' || public.my_center_id()::text || '/%')
  );

drop policy if exists "center delete own qr" on storage.objects;
create policy "center delete own qr" on storage.objects for delete to authenticated
  using (
    bucket_id = 'thumbnails'
    and public.is_center_admin()
    and name like ('center_qr_' || public.my_center_id()::text || '/%')
  );

-- ---------- 4. Student Checkout Payment Config RPC (returns Branch UPI/QR if student belongs to a branch with branch_upi, else HQ UPI/QR) ----------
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
    if found and c.payment_mode = 'branch_upi' and (coalesce(c.upi_id, '') <> '' or coalesce(c.upi_qr_url, '') <> '') then
      return jsonb_build_object(
        'source', 'branch',
        'center_id', c.id,
        'center_name', c.name,
        'center_code', c.center_code,
        'upi_id', c.upi_id,
        'upi_name', coalesce(nullif(c.upi_name, ''), c.name),
        'upi_qr_url', c.upi_qr_url,
        'pg_provider', c.pg_provider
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
    'pg_provider', 'upi'
  );
end $$;

-- ---------- 5. Center Admin updates their own Branch UPI ID, Payee Name & QR ----------
create or replace function public.gci_center_update_upi(
  p_upi_id text, p_upi_name text, p_upi_qr_url text
) returns jsonb language plpgsql security definer set search_path = public as $$
declare
  cid bigint := public.my_center_id();
  v_upi text := trim(coalesce(p_upi_id, ''));
  v_name text := trim(coalesce(p_upi_name, ''));
  v_qr text := trim(coalesce(p_upi_qr_url, ''));
  r public.gci_centers;
begin
  if cid is null then raise exception 'GCI: Only approved centers can update UPI settings.'; end if;
  if v_upi <> '' and v_upi !~ '^[A-Za-z0-9.\-_]{2,64}@[A-Za-z0-9.\-]{2,32}$' then
    raise exception 'GCI: Please enter a valid UPI ID (e.g. yourname@okaxis).';
  end if;
  if v_qr <> '' and v_qr !~ '^https://' then
    raise exception 'GCI: QR image URL must start with https://';
  end if;
  update public.gci_centers set
    upi_id = left(v_upi, 100),
    upi_name = left(coalesce(nullif(v_name, ''), name), 100),
    upi_qr_url = left(v_qr, 500)
  where id = cid returning * into r;
  return to_jsonb(r);
end $$;

-- ---------- 6. HQ Super Admin updates Branch Payment Mode, Commission % & UPI ----------
create or replace function public.gci_admin_update_center_finance(
  p_center_id bigint, p_payment_mode text, p_hq_commission_pct numeric,
  p_upi_id text default null, p_upi_name text default null, p_upi_qr_url text default null
) returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_mode text := case when p_payment_mode in ('branch_upi', 'hq_upi') then p_payment_mode else 'branch_upi' end;
  v_pct numeric(5,2) := greatest(0, least(100, coalesce(p_hq_commission_pct, 20)));
  r public.gci_centers;
begin
  if not public.is_admin() then raise exception 'GCI: Only Super Admins can update branch commission settings.'; end if;
  update public.gci_centers set
    payment_mode = v_mode,
    hq_commission_pct = v_pct,
    upi_id = case when p_upi_id is not null then left(trim(p_upi_id), 100) else upi_id end,
    upi_name = case when p_upi_name is not null then left(trim(p_upi_name), 100) else upi_name end,
    upi_qr_url = case when p_upi_qr_url is not null then left(trim(p_upi_qr_url), 500) else upi_qr_url end
  where id = p_center_id returning * into r;
  if not found then raise exception 'GCI: Center not found.'; end if;
  return to_jsonb(r);
end $$;

-- ---------- 7. HQ Super Admin marks paid branch orders as Settled ----------
create or replace function public.gci_admin_settle_center_orders(p_center_id bigint)
returns int language plpgsql security definer set search_path = public as $$
declare v_cnt int := 0;
begin
  if not public.is_admin() then raise exception 'GCI: Only Super Admins can settle branch royalty.'; end if;
  update public.gci_course_orders
     set settlement_status = 'settled'
   where center_id = p_center_id and status = 'paid' and settlement_status = 'unsettled';
  get diagnostics v_cnt = row_count;
  return v_cnt;
end $$;

-- ---------- 8. Update gci_create_course_order to snapshot HQ commission & branch earning ----------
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

  v_amt := greatest(v_sub - v_disc, 0);
  if v_cid is not null then
    select coalesce(hq_commission_pct, 20) into v_pct from public.gci_centers where id = v_cid;
    v_hq_amt := round(v_amt * v_pct / 100.0)::int;
    v_br_amt := v_amt - v_hq_amt;
    v_settle := 'unsettled';
  end if;

  select coalesce(email, '') into v_email from auth.users where id = v_uid;
  insert into public.gci_course_orders (
    user_id, center_id, course_ids, course_titles, name, mobile, email,
    subtotal, coupon_code, discount, amount, utr, status, admission_id, application_no,
    hq_commission_pct, hq_commission_amount, branch_earning_amount, settlement_status
  ) values (
    v_uid, v_cid, v_ids, coalesce(v_titles, ''), v_name, v_mob, v_email,
    v_sub, v_code, v_disc, v_amt, v_utr, 'pending', adm.id, adm.application_no,
    v_pct, v_hq_amt, v_br_amt, v_settle
  ) returning id into v_oid;

  update public.gci_admissions set order_id = v_oid, payment_status = 'submitted', amount_paid = v_amt, center_id = coalesce(center_id, v_cid) where id = adm.id;
  return jsonb_build_object('ok', true, 'id', v_oid, 'amount', v_amt, 'discount', v_disc, 'coupon_code', v_code, 'application_no', adm.application_no);
end $$;

-- ---------- 9. Update gci_admin_center_stats to include Course Sales & HQ Royalty totals ----------
create or replace function public.gci_admin_center_stats(p_center_id bigint)
returns jsonb language plpgsql security definer stable set search_path = public as $$
declare
  v_stu int; v_adm int; v_adm_p int; v_bat int; v_exa int; v_tkt int;
  v_fee_net bigint; v_fee_paid bigint;
  v_ord_paid bigint; v_hq_tot bigint; v_hq_unsettled bigint; v_br_tot bigint;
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
  select coalesce(sum(amount), 0),
         coalesce(sum(hq_commission_amount), 0),
         coalesce(sum(hq_commission_amount) filter (where settlement_status = 'unsettled'), 0),
         coalesce(sum(branch_earning_amount), 0)
    into v_ord_paid, v_hq_tot, v_hq_unsettled, v_br_tot
    from public.gci_course_orders
   where center_id = p_center_id and status = 'paid';

  return jsonb_build_object(
    'students', v_stu, 'admissions', v_adm, 'pending_admissions', v_adm_p,
    'batches', v_bat, 'exams', v_exa, 'open_tickets', v_tkt,
    'fee_net', v_fee_net, 'fee_paid', v_fee_paid, 'fee_pending', greatest(v_fee_net - v_fee_paid, 0),
    'course_sales', v_ord_paid, 'hq_royalty_total', v_hq_tot,
    'hq_royalty_unsettled', v_hq_unsettled, 'branch_earning', v_br_tot
  );
end $$;

-- ---------- 10. Permissions ----------
revoke all on function public.gci_my_payment_config() from public, anon;
grant execute on function public.gci_my_payment_config() to authenticated;

revoke all on function public.gci_center_update_upi(text, text, text) from public, anon;
grant execute on function public.gci_center_update_upi(text, text, text) to authenticated;

revoke all on function public.gci_admin_update_center_finance(bigint, text, numeric, text, text, text) from public, anon;
grant execute on function public.gci_admin_update_center_finance(bigint, text, numeric, text, text, text) to authenticated;

revoke all on function public.gci_admin_settle_center_orders(bigint) from public, anon;
grant execute on function public.gci_admin_settle_center_orders(bigint) to authenticated;

revoke all on function public.gci_create_course_order(int[], text, text, text, text, text) from public, anon;
grant execute on function public.gci_create_course_order(int[], text, text, text, text, text) to authenticated;

revoke all on function public.gci_admin_center_stats(bigint) from public, anon;
grant execute on function public.gci_admin_center_stats(bigint) to authenticated;

notify pgrst, 'reload schema';
